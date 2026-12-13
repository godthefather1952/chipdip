// D02 independent closed-form envelope, scheduled gate state and direct-form HP oracle.
#include "dynamics.hpp"
#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
using namespace chipdip::dynamics;
namespace {
constexpr double pi=3.14159265358979323846,tol=2e-10;
std::string name;double peakError=0;
struct Mismatch{};
void require(bool ok,const char* what){if(!ok)throw std::runtime_error(what);}
void near(double a,double b,const char* what){
 if(!std::isfinite(a)||std::abs(a-b)>tol){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<name<<" "<<what<<" actual="<<a<<" expected="<<b<<"\n";throw Mismatch{};}
 peakError=std::max(peakError,std::abs(a-b));
}
double amp(double db){return std::exp(db*std::log(10.)/20.);}
void frameCheck(const std::array<double,2>& y,double x,double r,double gain,size_t ch,const char* what){near(y[0],x*gain,what);near(y[1],ch==2?r*gain:0,what);}
void knee(double sr,size_t ch){
 Settings s;s.threshold=-20;s.ratio=4;s.kneeDb=12;s.attackMs=2;s.releaseMs=5;s.mix=.65;
 Processor p(Kind::compressor,sr,ch,s);require(p.latencyFrames()==0,"compressor latency");
 double previous=0;const size_t n=static_cast<size_t>(std::ceil(sr*.01));
 for(double level:{-40.,-26.,-23.,-20.,-17.,-14.,-5.,-40.}){
  // Integral of slope ramp between -26 and -14 dB; beyond it output slope is 1/4.
  const double u=std::clamp((level+26)/12.,0.,1.);
  const double target=-.75*(6*u*u+std::max(0.,level+14));
  const double tau=target<previous?2.:5.,x=amp(level),right=-x*.25;
  for(size_t i=0;i<n;++i){
   const double db=target+(previous-target)*std::exp(-1000.*(i+1)/(sr*tau));
   frameCheck(p.processFrame({x,right}),x,right,.35+.65*amp(db),ch,"soft knee slope and time constant");
  }
  previous=target+(previous-target)*std::exp(-1000.*n/(sr*tau));
 }
 auto bad=s;bad.kneeDb=24.01;require(!p.set(bad),"invalid knee accepted");
}
void gate(double sr,size_t ch){
 Settings s;s.threshold=-20;s.hysteresisDb=6;s.holdMs=3.7;s.attackMs=.5;s.releaseMs=5;s.rangeDb=40;
 Processor p(Kind::gate,sr,ch,s);const size_t hold=static_cast<size_t>(std::ceil(sr*(3.7*.001)));double prev=0;
 auto segment=[&](double level,size_t n,bool open){
  const double x=amp(level),r=-x*.2,target=open?0.:-40.,tau=target>prev?.5:5.;
  for(size_t i=0;i<n;++i){const double db=target+(prev-target)*std::exp(-1000.*(i+1)/(sr*tau));frameCheck(p.processFrame({x,r}),x,r,amp(db),ch,"gate hysteresis and hold schedule");}
  prev=target+(prev-target)*std::exp(-1000.*n/(sr*tau));
 };
 segment(-40,hold+7,false);segment(-12,hold,true);
 segment(-24,hold+7,true);segment(-40,hold/2,true);segment(-24,7,true);
 segment(-40,hold,true);segment(-40,1,false);segment(-40,hold,false);
 segment(-24,hold,false);segment(-12,hold,true);segment(-40,hold,true);segment(-40,1,false);
 auto bad=s;bad.holdMs=-1;require(!p.set(bad),"invalid hold accepted");bad=s;bad.hysteresisDb=25;require(!p.set(bad),"invalid hysteresis accepted");
}
void deesser(double sr,size_t ch){
 for(bool split:{false,true})for(double mix:{0.,.65,1.}){
  Settings s;s.threshold=-32;s.frequency=6000;s.rangeDb=12;s.attackMs=2;s.releaseMs=25;s.mix=mix;s.splitBand=split;
  Processor p(Kind::deesser,sr,ch,s);
  const double pole=std::exp(-2*pi*6000/sr),at=std::exp(-1000./(sr*2)),rel=std::exp(-1000./(sr*25));
  std::array<double,2> oldX{},oldHp{};double db=0;const size_t n=static_cast<size_t>(sr*.14);
  for(size_t i=0;i<n;++i){
   const double t=double(i)/sr,low=.08*std::sin(2*pi*250*t),high=.19*std::cos(2*pi*9000*t);
   const auto seg=static_cast<size_t>(i/(sr*.035));
   const std::array<double,2> x{low+(seg==1||seg==3?high:0.),-.7*low+(seg==2||seg==3?high:0.)};
   std::array<double,2> hp{};double detector=0;
   for(size_t c=0;c<ch;++c){hp[c]=pole*(oldHp[c]+x[c]-oldX[c]);oldHp[c]=hp[c];oldX[c]=x[c];detector=std::max(detector,std::abs(hp[c]));}
   const double level=20*std::log10(std::max(detector,1e-30)),goal=-std::min(12.,std::max(0.,level+32)*.75);
   db+=(goal-db)*(1-(goal<db?at:rel));const double gain=amp(db);const auto y=p.processFrame(x);
   for(size_t c=0;c<ch;++c){const double wet=split?x[c]-hp[c]*(1-gain):x[c]*gain;near(y[c],x[c]*(1-mix)+wet*mix,"de-esser complementary split or legacy broadband");if(mix==0)require(y[c]==x[c],"dry identity");}
   if(ch==1)near(y[1],0,"mono unused channel");
  }
 }
 auto measure=[&](double hz){Settings s;s.threshold=-32;s.frequency=6000;s.rangeDb=12;s.attackMs=2;s.releaseMs=25;s.splitBand=true;
  Processor p(Kind::deesser,sr,ch,s);double xx=0,yy=0;size_t n=static_cast<size_t>(sr*.25);
  for(size_t i=0;i<n;++i){const double x=.2*std::sin(2*pi*hz*i/sr);auto y=p.processFrame({x,-x*.5});if(i>=n/2){xx+=x*x;yy+=y[0]*y[0];}}
  return 10*std::log10(yy/xx);
 };
 const double low=measure(250),high=measure(9000);
 if(std::abs(low)>.1||high> -2||high>=low-2){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<name<<" tone discrimination low="<<low<<" high="<<high<<"\n";throw Mismatch{};}
 std::cout<<"D02_DEESSER rate="<<sr<<" channels="<<ch<<" low_dB="<<low<<" high_dB="<<high<<"\n";
}
Settings fixture(Kind k){Settings s;s.threshold=-20;s.kneeDb=12;s.hysteresisDb=6;s.holdMs=3.7;s.splitBand=true;if(k==Kind::deesser)s.threshold=-32;return s;}
void partitionAndReset(Kind k,double rate,size_t ch){
 auto s=fixture(k);Processor a(k,rate,ch,s),b(k,rate,ch,s);
 std::array<double,1024> l{},r{},x{},y{};
 for(size_t i=0;i<l.size();++i){l[i]=.2*std::sin(i*.11);r[i]=-.4*std::cos(i*.17);}x=l;y=r;
 std::array<double*,2> p{l.data(),r.data()};
 require(a.process(std::span(p.data(),ch),l.size()),"whole block");
 for(size_t i=0;i<x.size();){const size_t n=std::min<size_t>(i%2?61:113,x.size()-i);std::array<double*,2> q{x.data()+i,y.data()+i};require(b.process(std::span(q.data(),ch),n),"partition block");i+=n;}
 require(l==x&&(ch==1||r==y),"partition parity");
 l.fill(.08);r.fill(-.02);x=l;y=r;l.back()=std::numeric_limits<double>::quiet_NaN();
 require(!a.process(std::span(p.data(),ch),l.size()),"invalid input accepted");
 require(std::equal(l.begin(),l.end()-1,x.begin())&&r==y,"invalid input mutated samples");
 l.back()=x.back();std::array<double*,2> q{x.data(),y.data()};
 require(a.process(std::span(p.data(),ch),l.size())&&b.process(std::span(q.data(),ch),x.size()),"post rejection");
 require(l==x&&(ch==1||r==y),"invalid input mutated history");
 auto bad=s;bad.kneeDb=std::numeric_limits<double>::quiet_NaN();require(!a.set(bad),"invalid settings accepted");
 for(int i=0;i<257;++i)require(a.processFrame({.03,-.12})==b.processFrame({.03,-.12}),"rejected settings mutated state");
 a.reset();Processor fresh(k,rate,ch,s);
 for(int i=0;i<257;++i)require(a.processFrame({.03,-.12})==fresh.processFrame({.03,-.12}),"reset parity");
 a.reset();for(int i=0;i<257;++i){const auto o=a.processFrame({0,0});require(o[0]==0&&o[1]==0,"silence from reset");}
}
void benchmark(Kind k){
 constexpr size_t n=257,blocks=1024;constexpr double rate=192000,budget=2000;
 auto s=fixture(k);Processor p(k,rate,2,s);std::array<double,n> l{},r{};std::array<double*,2> q{l.data(),r.data()};
 auto run=[&](size_t count){for(size_t i=0;i<count;++i){l.fill(i%2?.08:.3);r.fill(-.13);require(p.process(q,n),"benchmark process");require(std::isfinite(l.back())&&std::isfinite(r.back()),"benchmark finite");}};
 run(32);std::array<double,5> times{};for(auto& t:times){const auto start=std::chrono::steady_clock::now();run(blocks);t=std::chrono::duration<double,std::nano>(std::chrono::steady_clock::now()-start).count()/double(n*blocks);}
 std::sort(times.begin(),times.end());std::cout<<"D02_BENCHMARK "<<name<<" ns/stereo-frame="<<times[2]<<" budget="<<budget<<"\n";
 require(std::isfinite(times[2])&&times[2]>0&&times[2]<=budget,"native dynamics benchmark budget exceeded");
}
}
int main(int argc,char** argv){
 try{
  require(argc==2,"module required");name=argv[1];Kind k;
  if(name=="studio_compressor")k=Kind::compressor;else if(name=="studio_gate")k=Kind::gate;else if(name=="de_esser")k=Kind::deesser;else throw std::runtime_error("unknown module");
  for(double sr:{44100.,48000.,88200.,96000.,192000.,384000.,768000.})for(size_t ch:{1u,2u}){
   if(k==Kind::compressor)knee(sr,ch);else if(k==Kind::gate)gate(sr,ch);else deesser(sr,ch);
   partitionAndReset(k,sr,ch);
  }
  benchmark(k);std::cout<<"PASS D02 "<<name<<" peak oracle error="<<peakError<<"\n";return 0;
 }catch(const Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
