#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <numbers>
#include <span>
#include <stdexcept>
#include <vector>
namespace chipdip::instruments {
using Frame=std::array<double,2>;
constexpr double pi=std::numbers::pi;
inline bool valid(double v,double lo,double hi)noexcept{return std::isfinite(v)&&v>=lo&&v<=hi;}
inline bool rateOK(double r)noexcept{return valid(r,44100,768000)&&std::floor(r)==r;}
inline double checkedRate(double r){if(!rateOK(r))throw std::invalid_argument("rate");return r;}
inline double wrap(double p)noexcept{return p-std::floor(p);}
inline double noteHz(double note)noexcept{return 440*std::exp2((note-69)/12);}
enum class Wave{ sine,saw,square,triangle };
inline bool waveOK(Wave w)noexcept{return w==Wave::sine||w==Wave::saw||w==Wave::square||w==Wave::triangle;}
class Oscillator {
 double sr,phase=0,hz=440,level=1;Wave wave=Wave::sine;
public:
 explicit Oscillator(double r):sr(checkedRate(r)){}
 bool set(double f,Wave w,double a)noexcept{if(!valid(f,20,std::min(20000.,.45*sr))||!waveOK(w)||!valid(a,0,1))return false;hz=f;wave=w;level=a;return true;}
 bool reset(double p=0)noexcept{if(!valid(p,0,1))return false;phase=wrap(p);return true;}
 double tick()noexcept{
  const double theta=2*pi*phase,s=std::sin(theta),c=std::cos(theta);phase=wrap(phase+hz/sr);
  if(wave==Wave::sine)return level*s;
  const int n=std::min(32,int(.45*sr/hz));double sn=s,cn=c,sum=0;
  for(int k=1;k<=n;++k){const double taper=k==1?1:std::clamp((.45*sr-k*hz)/(.05*sr),0.,1.);if(wave==Wave::saw)sum-=taper*sn/k;else if(k%2){if(wave==Wave::square)sum+=taper*sn/k;else sum+=((k%4==1)?1.:-1.)*taper*sn/(k*k);}const double t=sn*c+cn*s;cn=cn*c-sn*s;sn=t;}
  return level*sum*(wave==Wave::saw?2/pi:wave==Wave::square?4/pi:8/(pi*pi));
 }
};
// Immutable, control-thread-only preparation. No decoding or rights inference.
class Sample {
 double sr;size_t count;std::array<std::vector<double>,2> pcm;size_t channels_;
public:
 Sample(double r,std::span<const double> l,std::span<const double> right={}):sr(r),count(l.size()),channels_(right.empty()?1:2){
  if(!valid(r,8000,768000)||std::floor(r)!=r||count==0||count>1048576||count>10*r||(!right.empty()&&right.size()!=count))throw std::invalid_argument("sample dimensions");
  for(auto s:{l,right})for(double x:s)if(!valid(x,-1,1))throw std::invalid_argument("sample PCM");
  pcm[0].assign(l.begin(),l.end());if(channels_==2)pcm[1].assign(right.begin(),right.end());
 }
 Sample(const Sample&)=delete;Sample& operator=(const Sample&)=delete;
 double rate()const noexcept{return sr;}size_t frames()const noexcept{return count;}size_t channels()const noexcept{return channels_;}
 double at(size_t c,size_t i)const noexcept{return pcm[channels_==1?0:c][i];}
};
class Sampler {
 const Sample& asset;double sr,pos=0,step=1,level=1;size_t begin=0,end;bool looping=false,active=false;
public:
 Sampler(const Sample& a,double r):asset(a),sr(checkedRate(r)),end(a.frames()){if(!set(0,1,false,0,end))throw std::invalid_argument("sample rate ratio");}
 Sampler(const Sample&&,double)=delete;
 bool set(double semitones,double gain,bool loop,size_t start,size_t stop)noexcept{
  const double s=asset.rate()/sr*std::exp2(semitones/12);if(!valid(semitones,-24,24)||!valid(gain,0,1)||!valid(s,1./64,4)||start>=stop||stop>asset.frames()||(!loop&&(start!=0||stop!=asset.frames()))||(active&&(loop!=looping||start!=begin||stop!=end)))return false;
  step=s;level=gain;looping=loop;begin=start;end=stop;return true;
 }
 void trigger()noexcept{pos=looping?double(begin):0;active=true;}void reset()noexcept{pos=0;active=false;}bool playing()const noexcept{return active;}
 Frame tick()noexcept{if(!active)return {};const size_t i=static_cast<size_t>(pos),j=i+1<end?i+1:looping?begin:i;const double f=pos-i;Frame x{};for(size_t c=0;c<2;++c)x[c]=level*((1-f)*asset.at(c,i)+f*asset.at(c,j));pos+=step;if(pos>=end){if(looping){pos=begin+std::fmod(pos-begin,double(end-begin));if(pos>=end)pos=double(begin);}else active=false;}return x;}
};
struct ADSR{double attack=.01,decay=.1,sustain=.7,release=.2,shape=1;};
class Envelope {
 enum class Stage{idle,attack,decay,sustain,release};Stage stage=Stage::idle;double sr,value=0,from=0,to=0,shape=1;size_t n=0,total=0;ADSR settings;
 void start(Stage s,double t,double target)noexcept{stage=s;from=value;to=target;n=0;total=static_cast<size_t>(std::llround(sr*t));shape=settings.shape;}
public:
 explicit Envelope(double r):sr(checkedRate(r)){}
 bool set(ADSR a)noexcept{if(!valid(a.attack,0,10)||!valid(a.decay,0,10)||!valid(a.sustain,0,1)||!valid(a.release,0,10)||!valid(a.shape,.5,2))return false;settings=a;return true;}
 void gate(bool on)noexcept{if(on)start(Stage::attack,settings.attack,1);else if(stage!=Stage::idle&&stage!=Stage::release)start(Stage::release,settings.release,0);}
 void reset()noexcept{stage=Stage::idle;value=0;n=total=0;}bool idle()const noexcept{return stage==Stage::idle;}
 double tick()noexcept{for(;;){if(stage==Stage::idle)return 0;if(stage==Stage::sustain)return value;
  if(total){++n;value=from+(to-from)*std::pow(double(n)/total,shape);if(n<total)return value;}
  value=to;const bool timed=total!=0;if(stage==Stage::attack)start(Stage::decay,settings.decay,settings.sustain);else if(stage==Stage::decay)stage=Stage::sustain;else stage=Stage::idle;if(timed)return value;
 }}
};
class SampleVoice {
 Sampler sample;Envelope env;
public:
 SampleVoice(const Sample& a,double r):sample(a,r),env(r){}SampleVoice(const Sample&&,double)=delete;
 bool setPlayback(double st,double gain,bool loop,size_t begin,size_t end)noexcept{return sample.set(st,gain,loop,begin,end);}
 bool setEnvelope(ADSR a)noexcept{return env.set(a);}
 void trigger()noexcept{sample.trigger();env.gate(true);}void release()noexcept{env.gate(false);}
 void reset()noexcept{sample.reset();env.reset();}bool playing()const noexcept{return sample.playing()&&!env.idle();}
 Frame tick()noexcept{if(!playing()){reset();return {};}auto f=sample.tick();const double e=env.tick();if(!sample.playing()||env.idle())reset();return {e*f[0],e*f[1]};}
};
class LFO {
 double sr,phase=0,hz=1,depth=1;Wave wave=Wave::sine;
public:
 explicit LFO(double r):sr(checkedRate(r)){}
 bool set(double rate,double d,Wave w,bool sync=false,double bpm=120)noexcept{if(!valid(d,0,1)||!waveOK(w)||!valid(rate,sync?.125:.01,sync?4:20)||!valid(bpm,20,300))return false;hz=sync?rate*bpm/60:rate;depth=d;wave=w;return true;}
 bool reset(double p=0)noexcept{if(!valid(p,0,1))return false;phase=wrap(p);return true;}
 double tick()noexcept{const double p=phase;phase=wrap(phase+hz/sr);return depth*(wave==Wave::sine?std::sin(2*pi*p):wave==Wave::saw?2*p-1:wave==Wave::square?(p<.5?1.:-1.):1-4*std::abs(p-.5));}
};
class Noise {
 uint32_t initial,state;double level=1;
public:
 explicit Noise(uint32_t seed=1):initial(seed),state(seed){if(!seed)throw std::invalid_argument("zero seed");}
 bool setLevel(double a)noexcept{if(!valid(a,0,1))return false;level=a;return true;}
 void reset()noexcept{state=initial;}
 double tick()noexcept{state^=state<<13;state^=state>>17;state^=state<<5;return level*(double(state)/2147483648.-1);}
};
// Single periodic cycle, 256 PCM samples. Seven immutable bandlimited tables.
class Table {
public:
 static constexpr size_t inputSize=256,size=2048,levels=7;
private:
 std::array<std::array<double,size>,levels> data{};
public:
 explicit Table(std::span<const double> x){if(x.size()!=inputSize)throw std::invalid_argument("table dimensions");for(double v:x)if(!valid(v,-1,1))throw std::invalid_argument("table PCM");
  std::array<double,65>a{},b{};for(size_t k=1;k<=64;++k)for(size_t i=0;i<inputSize;++i){const double t=2*pi*k*i/inputSize;a[k]+=2*x[i]*std::cos(t)/inputSize;b[k]+=2*x[i]*std::sin(t)/inputSize;}
  for(size_t i=0;i<size;++i){double sum=0;for(size_t k=1,l=0;k<=64;++k){const double t=2*pi*k*i/size;sum+=a[k]*std::cos(t)+b[k]*std::sin(t);if(k==(size_t(1)<<l))data[l++][i]=sum;}}
 }
 Table(const Table&)=delete;Table& operator=(const Table&)=delete;
 double read(size_t l,double phase)const noexcept{const double p=phase*size;const size_t i=static_cast<size_t>(p);const double f=p-i;return (1-f)*data[l][i%size]+f*data[l][(i+1)%size];}
};
class Wavetable {
 const Table& table;double sr,hz=440,level=1,phase=0,blend=1;size_t band=0;
public:
 Wavetable(const Table& t,double r):table(t),sr(checkedRate(r)){set(440,1);}Wavetable(const Table&&,double)=delete;
 bool set(double f,double gain)noexcept{if(!valid(f,20,std::min(20000.,.45*sr))||!valid(gain,0,1))return false;hz=f;level=gain;band=0;while(band+1<Table::levels&&double(size_t(1)<<(band+1))*hz<=.45*sr)++band;blend=band?std::clamp((.45*sr-double(size_t(1)<<band)*hz)/(.05*sr),0.,1.):1;return true;}
 bool reset(double p=0)noexcept{if(!valid(p,0,1))return false;phase=wrap(p);return true;}
 double tick()noexcept{const double high=table.read(band,phase),low=band?table.read(band-1,phase):high,x=low+blend*(high-low);phase=wrap(phase+hz/sr);return level*x;}
};
}
