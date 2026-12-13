#pragma once
// Test-only transfer matrices produced by an independent analytical oracle.
#include <array>
#include <algorithm>
#include <cmath>
#include <complex>
#include <cstdint>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>
namespace batch1 {
constexpr double pi=3.14159265358979323846;
struct Mismatch:std::runtime_error{using std::runtime_error::runtime_error;};
struct Parameter{uint32_t id;double min,max;std::string key;};
// Independent absolute-index difference equations, dense matrix multiply,
// no production ring buffer, fast butterfly, or layout helpers.
struct ReverbReference {
 using Frame=std::array<double,2>;
 inline static constexpr int H[8][8]={{1,1,1,1,1,1,1,1},{1,-1,1,-1,1,-1,1,-1},{1,1,-1,-1,1,1,-1,-1},{1,-1,-1,1,1,-1,-1,1},{1,1,1,1,-1,-1,-1,-1},{1,-1,1,-1,-1,1,-1,1},{1,1,-1,-1,-1,-1,1,1},{1,-1,-1,1,-1,1,1,-1}};
 std::string kind;double sr;size_t channels,stages=0,pre=0;std::array<size_t,8> D{};std::array<size_t,3>A{};std::array<size_t,4>E{};
 std::array<std::vector<double>,8> history;std::array<std::array<std::vector<double>,4>,2> diffusion;std::vector<Frame> raw;
 std::array<double,8> low{},gains{};double decayCache=0,alpha;
 static size_t samples(double r,double ms){return std::max<size_t>(1,static_cast<size_t>(std::floor(r*ms/1000+.5)));}
 ReverbReference(std::string name,double r,size_t c):kind(std::move(name)),sr(r),channels(c),alpha(std::exp(-2*3.14159265358979323846*3000/r)){
  std::array<double,8> ms{};
  if(kind=="plate_reverb"){ms={11,13,17,19,23,29,31,37};stages=3;A={samples(r,2.1),samples(r,3.7),samples(r,5.3)};}
  else if(kind=="room_reverb"){ms={13,17,21,25,29,31,37,41};stages=1;A={samples(r,2.9),0,0};E={samples(r,3.1),samples(r,5.9),samples(r,11.3),samples(r,17.7)};}
  else{ms={37,43,53,61,71,79,89,101};stages=2;A={samples(r,4.3),samples(r,7.1),0};pre=samples(r,23);}
  size_t prior=1;for(size_t i=0;i<8;++i){size_t d=std::max(prior+1,samples(r,ms[i]));for(;;++d){bool prime=true;for(size_t f=2;f*f<=d;++f)if(d%f==0){prime=false;break;}if(prime)break;}D[i]=prior=d;}
 }
 static double past(const std::vector<double>& v,size_t n,size_t d){return n<d?0:v[n-d];}
 double inputPast(size_t n,size_t d,size_t c)const{return n<d?0:raw[n-d][c];}
 Frame process(Frame x,double decay,double damping){
  const size_t n=raw.size();Frame in{},wet{};const double scale=1/std::sqrt(8.);
  if(decayCache!=decay){decayCache=decay;for(size_t i=0;i<8;++i)gains[i]=std::exp(-std::log(1000.)*D[i]/(sr*decay));}
  for(size_t c=0;c<channels;++c){
   if(kind=="room_reverb"){const size_t other=channels==2?1-c:c;wet[c]=.32*inputPast(n,E[0],c)+.22*inputPast(n,E[1],other)-.15*inputPast(n,E[2],c)+.11*inputPast(n,E[3],other);}
   double u=pre?inputPast(n,pre,c):x[c];diffusion[c][0].push_back(u);
   for(size_t j=0;j<stages;++j){auto& a=diffusion[c][j];auto& b=diffusion[c][j+1];u=-.55*u+past(a,n,A[j])+.55*past(b,n,A[j]);b.push_back(u);}in[c]=u;
  }
  raw.push_back(x);std::array<double,8> loop{};
  for(size_t i=0;i<8;++i){const double z=past(history[i],n,D[i]);low[i]=alpha*low[i]+(1-alpha)*z;loop[i]=gains[i]*((1-damping)*z+damping*low[i]);wet[0]+=.6*scale*H[5][i]*z;wet[1]+=.6*scale*H[6][i]*z;}
  for(size_t i=0;i<8;++i){double v=0;for(size_t j=0;j<8;++j)v+=H[i][j]*loop[j];history[i].push_back(scale*(v+.35*(in[0]+H[3][i]*in[1])));}
  return wet;
 }
};

inline bool isReverb(const std::string& k){return k=="plate_reverb"||k=="room_reverb"||k=="hall_reverb";}
struct Row{
 double rate,value,mix,gain,q,hz;bool deesser=false,distortion=false;std::string kind;std::vector<std::array<double,2>> oracle;std::array<double,8> matrix{};
 // BC09-03 independent distortion oracle (exp-based tanh, atan2, floor rounding, index-based hold).
 bool modulation=false;bool utility=false; // utility: Master Plan V4 DSP-044/046/047 stereo matrices
 bool delayFamily()const{return kind=="feedback_delay"||kind=="ping_pong_delay"||kind=="rotary_speaker";}
 static bool isModulation(const std::string& k){return isReverb(k)||k=="feedback_delay"||k=="ping_pong_delay"||k=="rotary_speaker"||k=="vibrato"||k=="flanger"||k=="phaser"||k=="ring_modulator"||k=="auto_filter"||k=="harmonic_tremolo"||k=="auto_pan"||k=="stereo_tremolo";}
 // BC09-04 independent whole-array modulation oracle (closed-form LFO phase, absolute-index interpolation).
 // Segment boundaries use exact integer frame arithmetic: t/.03 in floating point is compiler-dependent exactly on
 // a boundary (MSVC and GCC disagreed at 48 kHz), which fed the plugin and the oracle different segments.
 uint64_t integralRate()const{const auto r=static_cast<uint64_t>(rate);if(rate<1||static_cast<double>(r)!=rate)throw std::runtime_error("integral stimulus rate required");return r;}
 double modulationStimulus(size_t i,size_t ch)const{const double t=double(i)/rate;double x;
  switch(static_cast<size_t>((uint64_t(i)*100/(3*integralRate()))%4)){case 0:x=.4*std::sin(2*pi*(ch?330.:220.)*t)+.2*std::sin(2*pi*1760*t+double(ch));break;case 1:x=ch?-.3:.45;break;case 2:x=0;break;default:x=(ch?-.6:.6)*std::sin(2*pi*97*t)*std::sin(2*pi*5*t);}
  return static_cast<double>(static_cast<float>(x));}
 std::vector<double> modulationWet(const std::vector<double>& x,size_t ch)const{
  const size_t n=x.size();std::vector<double> y(n);const double f=value,sr=rate;
  auto lfo=[&](size_t i){return std::sin(std::fmod(2*pi*f*double(i)/sr,2*pi));};
  auto at=[](const std::vector<double>& s,long long i){return i<0?0.:s[static_cast<size_t>(i)];};
  auto interp=[&](const std::vector<double>& s,double p){const double i0=std::floor(p),fr=p-i0;return at(s,static_cast<long long>(i0))*(1-fr)+at(s,static_cast<long long>(i0)+1)*fr;};
  if(kind=="vibrato"){for(size_t i=0;i<n;++i)y[i]=interp(x,double(i)-sr*(.005+.003*lfo(i)));}
  else if(kind=="flanger"){std::vector<double> w(n);for(size_t i=0;i<n;++i){const double d=interp(w,double(i)-sr*(.00275+.00225*lfo(i)));w[i]=x[i]+d/2;y[i]=(x[i]+d)/2;}}
  else if(kind=="phaser"){std::array<double,4> px{},py{};for(size_t i=0;i<n;++i){const double t=std::tan(pi*1000*std::pow(2.,1.5*lfo(i))/sr),a=(t-1)/(t+1);double u=x[i];for(size_t s=0;s<4;++s){const double v=a*(u-py[s])+px[s];px[s]=u;py[s]=v;u=v;}y[i]=(x[i]+u)/2;}}
  else if(kind=="ring_modulator"){for(size_t i=0;i<n;++i)y[i]=x[i]*lfo(i);}
  else if(kind=="auto_filter"){double lp=0;for(size_t i=0;i<n;++i){const double c=1-std::exp(-2*pi*1000*std::pow(2.,2*lfo(i))/sr);lp=(1-c)*lp+c*x[i];y[i]=lp;}}
  else if(kind=="harmonic_tremolo"){const double c=1-std::exp(-2*pi*800/sr);double lp=0;for(size_t i=0;i<n;++i){lp=(1-c)*lp+c*x[i];const double s=lfo(i);y[i]=lp*(3+s)/4+(x[i]-lp)*(3-s)/4;}}
  else if(kind=="auto_pan"){for(size_t i=0;i<n;++i){const double th=pi/4*(1+lfo(i));y[i]=x[i]*std::sqrt(2.)*(ch?std::sin(th):std::cos(th));}}
  else if(kind=="stereo_tremolo"){for(size_t i=0;i<n;++i){const double s=lfo(i);y[i]=x[i]*(ch?(3-s)/4:(3+s)/4);}}
  else throw std::runtime_error("unknown modulation fixture");
  return y;
 }
 static bool isDistortion(const std::string& k){return k=="soft_clipper"||k=="hard_clipper"||k=="overdrive"||k=="tube_saturation"||k=="tape_saturation"||k=="waveshaper"||k=="bitcrusher"||k=="sample_rate_reducer";}
 static double th(double y){if(y>20)return 1;if(y<-20)return -1;const double e=std::exp(2*y);return (e-1)/(e+1);}
 double transfer(double x)const{
  const double g=std::pow(10.,value/20),u=g*x;
  if(kind=="soft_clipper")return g*th(x/g);
  if(kind=="hard_clipper")return x>g?g:(x<-g?-g:x);
  if(kind=="overdrive")return u<0?th(1.5*u)*(2./3.):th(u);
  if(kind=="tube_saturation")return u<0?th(u*(1-u/4)):th(u);
  if(kind=="tape_saturation")return std::atan2(pi*u/2,1.)*2/pi;
  if(kind=="waveshaper"){const double k=2*value/(1-value);return x*(1+k)/(1+k*std::fabs(x));}
  if(kind=="bitcrusher"){const double step=std::pow(2.,1-value),m=std::floor(std::fabs(x)/step+.5)*step;return x<0?-m:m;}
  throw std::runtime_error("unknown distortion fixture");
 }
 double stimulus(size_t i,size_t ch)const{
  const double t=double(i)/rate;const uint64_t R=integralRate(),q=uint64_t(i)*40;const double local=double(q%R)/double(R);double x;
  switch(static_cast<size_t>((q/R)%5)){case 0:x=(ch?-1.:1.)*1.4*local*std::sin(2*pi*(ch?331.:220.)*t);break;case 1:x=ch?-.4:.7;break;case 2:x=0;break;case 3:x=.5*std::sin(2*pi*220*t+double(ch))+.4*std::sin(2*pi*1330*t);break;default:x=(ch?.03:-.02)*std::sin(2*pi*97*t);}
  return static_cast<double>(static_cast<float>(x));
 }
 bool graphic()const{return kind=="graphic_eq";}
 std::array<double,2> graphicH{1,0};
 bool a9()const{return kind=="transient_shaper"||kind=="upward_compressor";}
 double plain(const std::string& key)const{if(graphic()){const std::array<std::string,7> keys{"graphic_band_125","graphic_band_250","graphic_band_500","graphic_band_1000","graphic_band_2000","graphic_band_4000","graphic_band_8000"};for(size_t i=0;i<keys.size();++i)if(key==keys[i])return matrix[i];}if(kind=="upward_compressor"){if(key=="ratio")return matrix[0];if(key=="attack")return matrix[1];if(key=="release")return matrix[2];if(key=="range")return matrix[3];}if(key=="value")return value;if(key=="mix")return mix;if(key=="feedback"&&delayFamily())return matrix[0];if(key=="damping"&&isReverb(kind))return matrix[0];if(key=="gain")return gain;if(key=="q")return q;if(deesser){if(key=="frequency")return gain;if(key=="range")return q;if(key=="attack")return matrix[0];if(key=="release")return matrix[1];}throw std::runtime_error("unknown fixture parameter");}
 size_t settle()const{return static_cast<size_t>(rate*.4);}
 size_t frames()const{return settle()+2048;}
 double phase(size_t i)const{return 2*pi*hz*double(i)/rate;}
 double sample(size_t i,size_t ch)const{if(a9()){const auto R=integralRate(),n=uint64_t(i)%(R/5),seg=n*1000/R;double p=seg==0?.5:seg<20?.125:seg<75?.015625:seg<120?.25:seg<160?std::ldexp(1.,-20):0;if(n%(R/100)==0&&seg<75)p=.5;return i%2?(ch?-p:p/4):(ch?p/4:-p);}if(modulation)return modulationStimulus(i,ch);if(distortion)return stimulus(i,ch);if(deesser){const double phase=2*pi*i/rate,lo=.035*std::sin(phase*250),hi=.18*std::sin(phase*9000);const auto s=static_cast<size_t>(i/(rate*.1))%4;return s==0?(ch?hi:lo):s==1?(ch?lo:hi):s==2?(ch?-lo:lo):(ch?-hi*.7:hi);}return ch?.055*std::cos(phase(i)+.8):.08*std::cos(phase(i));}
 void prepare(){
  if(graphic()){
   using C=std::complex<double>;C H=1;const std::array<double,8> centers{62.5,125,250,500,1000,2000,4000,8000};
   for(size_t k=0;k<centers.size();++k){const C p(0,std::tan(pi*hz/rate)/std::tan(pi*centers[k]/rate));const double A=std::pow(10.,(k?matrix[k-1]:value)/40),Q=std::sqrt(2.);H*=(p*p+A*p/Q+1.)/(p*p+p/(A*Q)+1.);}
   H=1.+mix*(H-1.);graphicH={H.real(),H.imag()};return;
  }
  if(delayFamily()){
   const size_t n=frames(),D=static_cast<size_t>(std::round(rate*value/1000));oracle.resize(n);
   std::array<std::vector<double>,2>w{std::vector<double>(n),std::vector<double>(n)},lo=w;std::array<double,2> low{};
   const double a=std::exp(-2*pi*800/rate);
   auto at=[](const std::vector<double>& s,long long i){return i<0?0.:s[static_cast<size_t>(i)];};
   auto read=[&](const std::vector<double>& s,double p){const double i=std::floor(p),f=p-i;return at(s,static_cast<long long>(i))*(1-f)+at(s,static_cast<long long>(i)+1)*f;};
   for(size_t i=0;i<n;++i){const std::array<double,2>x{sample(i,0),sample(i,1)};std::array<double,2> wet{};
    if(kind=="rotary_speaker"){for(size_t c=0;c<2;++c){const double sign=c?-1.:1.,h=sign*std::sin(2*pi*value*i/rate),d=sign*std::sin(pi*value*i/rate);
     low[c]=a*low[c]+(1-a)*x[c];w[c][i]=x[c]-low[c];lo[c][i]=low[c];wet[c]=read(w[c],double(i)-rate*(2.5+.75*h)/1000)*(.75+.25*h)+read(lo[c],double(i)-rate*(4+1.2*d)/1000)*(.85+.15*d);}}
    else{const std::array<double,2> tap{i<D?0.:w[0][i-D],i<D?0.:w[1][i-D]};for(size_t c=0;c<2;++c){w[c][i]=x[c]+matrix[0]*tap[kind=="ping_pong_delay"?1-c:c];wet[c]=kind=="feedback_delay"?.75*x[c]+.25*tap[c]:tap[c];}}
    for(size_t c=0;c<2;++c)oracle[i][c]=x[c]+mix*(wet[c]-x[c]);
   }return;
  }
  if(isReverb(kind)){oracle.resize(frames());ReverbReference ref(kind,rate,2);for(size_t i=0;i<frames();++i){const std::array<double,2>x{sample(i,0),sample(i,1)};const auto y=ref.process(x,value,matrix[0]);for(size_t c=0;c<2;++c)oracle[i][c]=x[c]+mix*(y[c]-x[c]);}return;}
  if(a9()){
   oracle.resize(frames());double fast=0,slow=0,lift=0;
   auto alpha=[&](double ms){return -std::expm1(-1000/(rate*ms));};
   const double af=alpha(1),as=alpha(30),at=alpha(matrix[1]),rel=alpha(matrix[2]);
   for(size_t i=0;i<frames();++i){const std::array<double,2> x{sample(i,0),sample(i,1)};const double p=std::max(std::abs(x[0]),std::abs(x[1]));double d=0;
    if(kind=="transient_shaper"){fast+=(p-fast)*af;slow+=(p-slow)*as;d=fast>slow?value*(fast-slow)/std::max(fast,1e-12):gain*(slow-fast)/std::max(slow,1e-12);}
    else{const double ratio=matrix[0],range=matrix[3];if(p<=1e-5||p>=std::pow(10.,value/20)||ratio==1||range==0)lift=0;else{const double level=20*std::log10(p),target=std::min(range,(value-level)*(ratio-1)/ratio)*std::clamp((level+100)/20,0.,1.);lift=std::min(range,lift+(target-lift)*(target>lift?at:rel));}d=lift;}
    const double g=1+mix*(std::pow(10.,d/20)-1);for(size_t c=0;c<2;++c)oracle[i][c]=x[c]*g;
   }return;
  }
  if(modulation){oracle.resize(frames());for(size_t c=0;c<2;++c){std::vector<double> x(frames());for(size_t i=0;i<frames();++i)x[i]=sample(i,c);const auto y=modulationWet(x,c);for(size_t i=0;i<frames();++i)oracle[i][c]=x[i]+(y[i]-x[i])*mix;}return;}
  if(distortion){oracle.resize(frames());for(size_t c=0;c<2;++c){double held=0;const bool hold=kind=="sample_rate_reducer";const uint64_t hz=hold?static_cast<uint64_t>(std::min(rate,std::nearbyint(value))):0,sr=hold?static_cast<uint64_t>(rate):1;
   for(size_t i=0;i<frames();++i){const double x=sample(i,c);double y;if(kind=="sample_rate_reducer"){if((i+1)*hz/sr>i*hz/sr)held=x;y=held;}else y=transfer(x);oracle[i][c]=x+(y-x)*mix;}}return;}
  if(!deesser)return;oracle.resize(frames());const double a=std::exp(-2*pi*gain/rate),at=std::exp(-1000/(rate*matrix[0])),rel=std::exp(-1000/(rate*matrix[1]));std::array<double,2> prior{},hp{};double g=0;for(size_t i=0;i<frames();++i){std::array<double,2>x{sample(i,0),sample(i,1)};for(size_t c=0;c<2;++c){hp[c]=a*(hp[c]+x[c]-prior[c]);prior[c]=x[c];}const double peak=std::max(std::abs(hp[0]),std::abs(hp[1])),target=-std::min(q,std::max(0.,20*std::log10(std::max(peak,1e-30))-value)*.75),coef=target<g?at:rel;g=coef*g+(1-coef)*target;const double wet=1-mix+mix*std::pow(10.,g/20);for(size_t c=0;c<2;++c)oracle[i][c]=x[c]*wet;}}
 double expected(size_t i,size_t ch)const{if(deesser||distortion||modulation||a9())return oracle.at(i)[ch];const auto w=phase(i);if(graphic()){const double p=w+(ch?.8:0.);return (ch?.055:.08)*(graphicH[0]*std::cos(p)-graphicH[1]*std::sin(p));}const auto k=ch*4;return .08*(matrix[k]*std::cos(w)-matrix[k+1]*std::sin(w))+.055*(matrix[k+2]*std::cos(w+.8)-matrix[k+3]*std::sin(w+.8));}
 void verify(size_t i,size_t ch,double actual,double tolerance)const{
  if(i<settle()&&!deesser&&!distortion&&!modulation&&!a9())return;const auto e=expected(i,ch);
  if(!std::isfinite(actual)||std::abs(actual-e)>tolerance){std::cerr<<"GOLDEN_AUDIO_MISMATCH batch rate="<<rate<<" value="<<value<<" gain="<<gain<<" Q="<<q<<" mix="<<mix<<" Hz="<<hz<<" frame="<<i<<" channel="<<ch<<" actual="<<actual<<" expected="<<e<<"\n";throw Mismatch("batch audio mismatch");}
 }
};
struct Fixture{
 std::string kind;std::vector<Parameter> params;std::vector<Row> rows;
 explicit Fixture(const std::filesystem::path& path){std::ifstream in(path);size_t n=0,m=0;if(!(in>>kind>>n>>m)||(kind=="graphic_eq"?n!=9:(n<2||n>6))||m<1||m>256)throw std::runtime_error("invalid vector header");
  params.resize(n);rows.resize(m);for(auto& p:params)if(!(in>>p.id>>p.min>>p.max>>p.key)||!(p.min<p.max))throw std::runtime_error("invalid vector metadata");
  for(auto& r:rows){if(!(in>>r.rate>>r.value>>r.mix>>r.gain>>r.q>>r.hz))throw std::runtime_error("invalid vector row");for(auto& x:r.matrix)if(!(in>>x)||!std::isfinite(x))throw std::runtime_error("invalid matrix");r.deesser=kind=="de_esser";r.kind=kind;r.distortion=Row::isDistortion(kind);r.modulation=Row::isModulation(kind);r.utility=kind=="pan"||kind=="mono"||kind=="polarity_invert";r.prepare();}
  std::string trailing;if(in>>trailing)throw std::runtime_error("trailing fixture data");
 }
 // BC09-03 state fixture: non-default value (rows[0] carries the default) and partial wet mix.
 const Row& stateRow()const{for(const auto& r:rows)if(r.value!=rows.front().value&&r.mix>0&&r.mix<1)return r;throw std::runtime_error("no non-default state row");}
 void passed()const{std::cout<<"PASS batch1 "<<kind<<" "<<rows.size()<<" independent audio cases\n";}
};
}
