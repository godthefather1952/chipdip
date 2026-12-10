#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <functional>
#include <numbers>
#include <span>
#include <stdexcept>
#include <vector>
namespace chipdip::pitch {
using Frame=std::array<double,2>;
inline uint32_t checkedRate(uint32_t r){if(r<44100||r>768000)throw std::invalid_argument("pitch rate");return r;}
inline size_t latency(uint32_t r){return std::lround(checkedRate(r)*.060);}
inline bool bounded(double x,double a,double b)noexcept{return std::isfinite(x)&&x>=a&&x<=b;}
struct Estimate{double hz=0,confidence=0;bool voiced=false;};
// Linked monophonic detector. Box-average decimation, normalized mean-removed correlation.
class Detector {
 uint32_t rate;size_t decimation,window,minLag,maxLag,hop,offset,at=0,filled=0,group=0,until=0,nextLag=0,lagsPerStep;double sum=0,analysisRate,sx=0,vx=0;
 std::vector<double> history,score,snapshot;Estimate result{};
 double past(size_t d)const noexcept{return history[(at+history.size()-1-d)%history.size()];}
 void begin()noexcept{
  nextLag=0;if(filled<history.size()){result={};return;}
  for(size_t i=0;i<snapshot.size();++i)snapshot[i]=past(offset+i);
  sx=0;double xx=0;for(size_t i=0;i<window;++i){const double x=snapshot[i];sx+=x;xx+=x*x;}vx=xx-sx*sx/window;if(vx/window<1e-8){result={};return;}nextLag=minLag-1;
 }
 void finish()noexcept{
  result={};double best=-1;
  auto peak=[&](size_t k){const double a=score[k-1],b=score[k],c=score[k+1],den=a-2*b+c;const double frac=std::abs(den)>1e-12?std::clamp(.5*(a-c)/den,-.5,.5):0;return std::array<double,2>{frac,b+.25*(c-a)*frac};};
  for(size_t k=minLag;k<=maxLag;++k)if(score[k]>=score[k-1]&&score[k]>score[k+1])best=std::max(best,peak(k)[1]);
  if(best<.85)return;
  for(size_t k=minLag;k<=maxLag;++k){if(score[k]<score[k-1]||score[k]<=score[k+1])continue;const auto p=peak(k);if(p[1]<std::max(.85,.985*best))continue;
   const double hz=analysisRate/(k+p[0]);if(hz<65||hz>1000)continue;result={hz,std::clamp(p[1],0.,1.),true};return;
  }
 }
 void advance()noexcept{
  if(!nextLag)return;
  for(size_t count=0;count<lagsPerStep&&nextLag<=maxLag+1;++count,++nextLag){const size_t lag=nextLag;double sy=0,yy=0,xy=0;for(size_t i=0;i<window;++i){const double x=snapshot[i],y=snapshot[i+lag];sy+=y;yy+=y*y;xy+=x*y;}const double vy=yy-sy*sy/window;score[lag]=vy/window<1e-8?0:(xy-sx*sy/window)/std::sqrt(vx*vy);}
  if(nextLag>maxLag+1){nextLag=0;finish();}
 }
public:
 explicit Detector(uint32_t r):rate(checkedRate(r)),decimation((r+23999)/24000),window(std::lround(double(r)/decimation*.025)),minLag(std::max<size_t>(2,std::floor(double(r)/decimation/1000))),maxLag(std::ceil(double(r)/decimation/65)),hop(std::max<size_t>(1,std::lround(double(r)/decimation*.010))),offset(std::lround(double(r)/decimation*.0375)),lagsPerStep((maxLag-minLag+3+hop-1)/hop),analysisRate(double(r)/decimation),history(offset+window+maxLag+2),score(maxLag+2),snapshot(window+maxLag+2){}
 Estimate push(double x)noexcept{sum+=x;if(++group==decimation){history[at]=sum/decimation;at=(at+1)%history.size();filled=std::min(filled+1,history.size());group=0;sum=0;if(until==0){begin();until=hop-1;}else --until;advance();}return result;}
 void reset()noexcept{std::fill(history.begin(),history.end(),0.);std::fill(score.begin(),score.end(),0.);std::fill(snapshot.begin(),snapshot.end(),0.);at=filled=group=until=nextLag=0;sum=sx=vx=0;result={};}
};
// Prepared reusable pitch-synchronous voice; external detector/ratio can be shared by D12.
class Voice {
 uint32_t rate;size_t delay,at=0;std::vector<Frame> ring;double phase=0,activity=0;
 Frame read(double lag)const noexcept{double f=std::floor(lag),a=lag-f;size_t d=static_cast<size_t>(f),i=(at+ring.size()-d)%ring.size(),j=(i+ring.size()-1)%ring.size();return {ring[i][0]*(1-a)+ring[j][0]*a,ring[i][1]*(1-a)+ring[j][1]*a};}
public:
 explicit Voice(uint32_t r):rate(checkedRate(r)),delay(latency(r)),ring(delay+static_cast<size_t>(std::ceil(double(r)/65))+4){}
 size_t latencyFrames()const noexcept{return delay;}
 size_t tailFrames()const noexcept{return static_cast<size_t>(std::ceil(double(rate)/65))+2;}
 void reset()noexcept{std::fill(ring.begin(),ring.end(),Frame{});at=0;phase=activity=0;}
 // Trusted internal frame boundary: caller validates x and ratio; invalid estimate passes dry.
 Frame tick(Frame x,Estimate e,double ratio,double mix,bool bypass=false)noexcept{
  ring[at]=x;const Frame dry=read(double(delay));Frame wet=dry;
  const bool voiced=e.voiced&&bounded(e.hz,65,1000)&&bounded(ratio,.5,2);
  const bool active=voiced&&std::abs(ratio-1)>1e-8;
  activity=std::clamp(activity+(active?1.:-1.)/(rate*.005),0.,1.);
  if(voiced){const double period=rate/e.hz;const auto a=read(delay-phase*period),b=read(delay+(1-phase)*period);const double w=.5-.5*std::cos(std::numbers::pi*phase);for(size_t c=0;c<2;++c)wet[c]=a[c]+w*(b[c]-a[c]);phase+=(ratio-1)/period;phase-=std::floor(phase);}
  else{phase=0;activity=0;}
  at=(at+1)%ring.size();if(bypass||mix==0||activity==0)return dry;
  for(size_t c=0;c<2;++c)wet[c]=dry[c]+mix*activity*(wet[c]-dry[c]);return wet;
 }
};
enum class Mode{shift,correct};
struct Settings{double semitones=0,retuneMs=40,strength=1,mix=1;uint16_t scale=0xfff;uint8_t root=0;bool operator==(const Settings&)const=default;};
inline bool valid(Settings s)noexcept{return bounded(s.semitones,-12,12)&&bounded(s.retuneMs,5,400)&&bounded(s.strength,0,1)&&bounded(s.mix,0,1)&&s.scale>0&&s.scale<=0xfff&&s.root<12;}
inline double nearestNote(double midi,uint16_t scale,uint8_t root)noexcept{int center=static_cast<int>(std::floor(midi));double best=1e9;int note=center;for(int k=center-12;k<=center+12;++k){int pc=((k-int(root))%12+12)%12;if(!(scale&(1u<<pc)))continue;double d=std::abs(k-midi);if(d<best){best=d;note=k;}}return note;}
struct Event{size_t offset;Settings target;};
class Processor {
 uint32_t rate;size_t channels,steps,left=0;Mode mode;Settings current,target,start;Detector detector;Voice voice;Estimate estimate{};double correction=0;
 void ramp()noexcept{if(!left)return;const double t=double(steps-left+1)/steps;auto lerp=[&](double a,double b){return a+(b-a)*t;};current={lerp(start.semitones,target.semitones),lerp(start.retuneMs,target.retuneMs),lerp(start.strength,target.strength),lerp(start.mix,target.mix),target.scale,target.root};if(!--left)current=target;}
public:
 Processor(uint32_t r,size_t c,Mode m,Settings s={}):rate(checkedRate(r)),channels(c),steps(std::lround(r*.005)),mode(m),current(s),target(s),start(s),detector(r),voice(r){if(c<1||c>2||!valid(s)||(m!=Mode::shift&&m!=Mode::correct))throw std::invalid_argument("pitch settings");}
 size_t latencyFrames()const noexcept{return voice.latencyFrames();}size_t tailFrames()const noexcept{return voice.tailFrames();}
 Settings settings()const noexcept{return target;}Estimate latest()const noexcept{return estimate;}
 void reset()noexcept{current=start=target;left=0;correction=0;estimate={};detector.reset();voice.reset();}
 bool process(std::span<Frame> audio,std::span<const Event> events={},std::span<const bool> bypass={})noexcept{
  if(audio.size()>8192||events.size()>4096||(!bypass.empty()&&bypass.size()!=audio.size()))return false;
  const std::less<const void*> less;auto overlap=[&](auto x,auto y){return !x.empty()&&!y.empty()&&less(x.data(),y.data()+y.size())&&less(y.data(),x.data()+x.size());};if(overlap(audio,events)||overlap(audio,bypass))return false;
  size_t prior=0;for(auto e:events){if(e.offset>=audio.size()||e.offset<prior||!valid(e.target))return false;prior=e.offset;}for(auto f:audio)for(size_t c=0;c<channels;++c)if(!bounded(f[c],-16,16))return false;
  size_t j=0;for(size_t i=0;i<audio.size();++i){while(j<events.size()&&events[j].offset==i){start=current;target=events[j++].target;left=steps;}ramp();auto x=audio[i];if(channels==1)x[1]=0;
   estimate=detector.push(channels==1?x[0]:.5*(x[0]+x[1]));double semitones=current.semitones;
   if(mode==Mode::correct){if(estimate.voiced){const double midi=69+12*std::log2(estimate.hz/440);const double desired=current.strength*std::clamp(nearestNote(midi,current.scale,current.root)-midi,-12.,12.);correction+=-std::expm1(-1000/(rate*current.retuneMs))*(desired-correction);}else correction=0;semitones=correction;}
   const auto y=voice.tick(x,estimate,std::exp2(semitones/12),current.mix,!bypass.empty()&&bypass[i]);for(size_t c=0;c<channels;++c)audio[i][c]=y[c];
  }return true;
 }
};
}
