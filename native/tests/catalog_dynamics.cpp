// A9 independent native BlockChain oracle and real sample-offset automation.
#include "block_chain.hpp"
#include <array>
#include <bit>
#include <chrono>
#include <cmath>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>
using namespace chipdip::v2;
namespace{
std::string kind;struct Mismatch{};double maxError=0;
void req(bool ok,const char* s){if(!ok)throw std::runtime_error(s);}
void near(double a,double b,const char* s){if(!std::isfinite(a)||std::abs(a-b)>2e-10){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<kind<<" "<<s<<" "<<a<<" vs "<<b<<"\n";throw Mismatch{};}maxError=std::max(maxError,std::abs(a-b));}
double amp(double db){return std::exp(db*std::log(10.)/20.);}
ModuleConfig cfg(){ModuleConfig c{kind,kind=="transient_shaper"?12.:-30.,.65};c.gain=kind=="transient_shaper"?-9.:0.;c.range=12;c.ratio=4;c.attack=2;c.release=25;return c;}
struct Oracle{
 double fast=0,slow=0,lift=0,rate;size_t channels;bool transient;
 Oracle(double sr,size_t ch):rate(sr),channels(ch),transient(kind=="transient_shaper"){}
 std::array<double,2> frame(std::array<double,2> x,const ModuleConfig& s){
  const double p=channels==1?std::abs(x[0]):std::max(std::abs(x[0]),std::abs(x[1]));double d=0;
  if(transient){
   fast+=(p-fast)*(-std::expm1(-1000/rate));slow+=(p-slow)*(-std::expm1(-1000/(30*rate)));
   if(fast>slow)d=s.value*(fast-slow)/std::max(fast,1e-12);else d=s.gain*(slow-fast)/std::max(slow,1e-12);
  }else if(p<=1e-5||p>=amp(s.value)||s.ratio==1||s.range==0)lift=0;
  else{const double level=20*std::log10(p),target=std::min(s.range,(s.value-level)*(s.ratio-1)/s.ratio)*std::clamp((level+100)/20,0.,1.);
   const double tau=target>lift?s.attack:s.release;lift=std::min(s.range,lift+(target-lift)*(-std::expm1(-1000/(rate*tau))));}
  if(!transient)d=lift;const double g=1+s.mix*(amp(d)-1);return {x[0]*g,channels==2?x[1]*g:0.};
 }
};
std::array<double,2> stimulus(size_t i,size_t r){
 const size_t n=i%(r/5),seg=n*1000/r;
 double p=seg==0?.5:seg<20?.08:seg<75?.012:seg<120?.2:seg<160?1e-6:0.;
 if(n%(r/100)==0&&seg<75)p=.6;
 return {i%2?-p:p, i%3?-p*.3:p*.3};
}
void run(double rate,size_t ch){
 auto c=cfg();BlockChain a(std::span(&c,1),ch,rate),b(std::span(&c,1),ch,rate);Oracle oracle(rate,ch);req(a.latencyFrames()==0,"zero latency");
 const size_t n=static_cast<size_t>(rate*.2)+19,offset=17,ramp=static_cast<size_t>(std::round(rate*.005));
 std::vector<double> l(n),r(n),x(n),y(n),el(n),er(n);
 const double target=kind=="transient_shaper"?-6.:-24.,extraTarget=kind=="transient_shaper"?6.:2.;
 const auto key=kind=="transient_shaper"?Parameter::gain:Parameter::ratio;
 for(size_t i=0;i<n;++i){auto in=stimulus(i,static_cast<size_t>(rate));l[i]=x[i]=in[0];r[i]=y[i]=in[1];auto s=c;
  const double t=i<offset?0:std::min(1.,double(i-offset+1)/ramp);s.value=c.value+(target-c.value)*t;s.mix=c.mix+(.4-c.mix)*t;
  if(kind=="transient_shaper")s.gain=c.gain+(extraTarget-c.gain)*t;else s.ratio=c.ratio+(extraTarget-c.ratio)*t;
  const auto e=oracle.frame(in,s);el[i]=e[0];er[i]=e[1];}
 for(size_t at=0;at<n;){const size_t count=std::min<size_t>(257,n-at);std::array<double*,2> p{l.data()+at,r.data()+at};std::array<Event,3> ev{{{offset,0,Parameter::value,target},{offset,0,Parameter::mix,.4},{offset,0,key,extraTarget}}};req(a.process(std::span(p.data(),ch),count,at==0?std::span<const Event>(ev):std::span<const Event>{}),"automated full block");at+=count;}
 for(size_t at=0;at<n;){const size_t count=std::min<size_t>(at%2?113:73,n-at);std::array<double*,2> p{x.data()+at,y.data()+at};std::array<Event,3> ev{{{offset,0,Parameter::value,target},{offset,0,Parameter::mix,.4},{offset,0,key,extraTarget}}};req(b.process(std::span(p.data(),ch),count,at==0?std::span<const Event>(ev):std::span<const Event>{}),"partition");at+=count;}
 for(size_t i=0;i<n;++i){near(l[i],el[i],"oracle left");if(ch==2)near(r[i],er[i],"oracle right");req(l[i]==x[i]&&(ch==1||r[i]==y[i]),"partition exact");}
 std::array<double,3> u{.01,.02,.03},v{-.03,-.02,-.01},uu=u,vv=v;std::array<double*,2> p{u.data(),v.data()},q{uu.data(),vv.data()};
 const std::array<Event,2> invalid{{{0,0,Parameter::mix,.9},{1,0,Parameter::mix,2.}}};req(!a.process(std::span(p.data(),ch),3,invalid)&&u==uu&&v==vv,"atomic invalid automation");
 u[2]=std::numeric_limits<double>::quiet_NaN();req(!a.process(std::span(p.data(),ch),3)&&u[0]==uu[0]&&u[1]==uu[1]&&v==vv,"atomic nonfinite");
 u[2]=uu[2];req(a.process(std::span(p.data(),ch),3)&&b.process(std::span(q.data(),ch),3)&&u==uu&&v==vv,"rejection did not mutate history");
 a.reset();c.value=target;c.mix=.4;if(kind=="transient_shaper")c.gain=extraTarget;else c.ratio=extraTarget;BlockChain fresh(std::span(&c,1),ch,rate);
 u=uu={.01,.02,.03};v=vv={-.03,-.02,-.01};req(a.process(std::span(p.data(),ch),3)&&fresh.process(std::span(q.data(),ch),3)&&u==uu&&v==vv,"reset parity");
 u.fill(0);v.fill(0);req(a.process(std::span(p.data(),ch),3)&&u[0]==0&&u[2]==0&&v[0]==0&&v[2]==0,"silence");
 const std::array<bool,3> bypass{true,true,true};u={.05,-.06,.07};v={-.09,.1,.02};uu=u;vv=v;
 req(a.process(std::span(p.data(),ch),3,{},bypass)&&u==uu&&v==vv,"zero-latency bypass");
}
void quality(double rate,size_t ch){
 auto c=cfg();c.mix=1;BlockChain a(std::span(&c,1),ch,rate);std::array<double,1> l{},r{};std::array<double*,2> p{l.data(),r.data()};
 auto tick=[&](double v){l[0]=v;r[0]=-v*.3;req(a.process(std::span(p.data(),ch),1),"quality frame");return l[0];};
 if(kind=="transient_shaper"){
  const double onset=tick(.5)/.5;if(!(onset>1.5)){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<kind<<" onset\n";throw Mismatch{};}
  for(size_t i=0;i<static_cast<size_t>(rate*.1);++i)tick(.2);
  const double steady=tick(.2)/.2;double tail=1;for(size_t i=0;i<static_cast<size_t>(rate*.01);++i)tail=std::min(tail,tick(.02)/.02);
  if(!(steady>.95&&steady<1.1&&tail<.8)){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<kind<<" steady/tail "<<steady<<" "<<tail<<"\n";throw Mismatch{};}
  std::cout<<"A9_TRANSIENT "<<rate<<" ch="<<ch<<" onset="<<onset<<" steady="<<steady<<" tail="<<tail<<"\n";
  c.value=c.gain=0;
 }else{
  double low=0;for(size_t i=0;i<static_cast<size_t>(rate*.1);++i)low=tick(.01);
  const double measured=20*std::log10(low/.01);near(measured,7.5,"below-threshold lift");req(tick(.3)==.3,"upper unity after lift");req(tick(1e-6)==1e-6,"noise-floor unity");req(tick(0)==0,"silence");
  std::cout<<"A9_UPWARD "<<rate<<" ch="<<ch<<" lift_dB="<<measured<<"\n";c.ratio=1;
 }
 BlockChain neutral(std::span(&c,1),ch,rate);l[0]=-.13;r[0]=.27;req(neutral.process(std::span(p.data(),ch),1)&&std::bit_cast<uint64_t>(l[0])==std::bit_cast<uint64_t>(-.13)&&(ch==1||r[0]==.27),"neutral bit-exact identity");
 c=cfg();c.mix=0;BlockChain dry(std::span(&c,1),ch,rate);l[0]=-.13;r[0]=.27;req(dry.process(std::span(p.data(),ch),1)&&l[0]==-.13&&(ch==1||r[0]==.27),"dry identity");
}
void benchmark(){auto c=cfg();constexpr size_t n=257,blocks=1024;constexpr double rate=192000,budget=2000;BlockChain a(std::span(&c,1),2,rate);std::array<double,n> l{},r{};std::array<double*,2> p{l.data(),r.data()};std::array<double,5> t{};
 for(auto& v:t){const auto start=std::chrono::steady_clock::now();for(size_t i=0;i<blocks;++i){l.fill(i%2?.01:.2);r.fill(-.003);req(a.process(p,n)&&std::isfinite(l.back()),"benchmark process");}v=std::chrono::duration<double,std::nano>(std::chrono::steady_clock::now()-start).count()/double(n*blocks);}
 std::sort(t.begin(),t.end());std::cout<<"A9_BENCHMARK "<<kind<<" ns/stereo-frame="<<t[2]<<" budget="<<budget<<"\n";req(t[2]>0&&t[2]<=budget,"benchmark budget");}
}
int main(int argc,char** argv){try{req(argc==2,"kind required");kind=argv[1];req(kind=="transient_shaper"||kind=="upward_compressor","unknown kind");for(double sr:{44100.,48000.,88200.,96000.,192000.,384000.,768000.})for(size_t ch:{1u,2u}){run(sr,ch);quality(sr,ch);}benchmark();std::cout<<"PASS A9 "<<kind<<" max_oracle_error="<<maxError<<"\n";return 0;}catch(const Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
