// Test-only independent reference: closed-form dB steps and brute-force limiter windows.
#include "dynamics.hpp"
#include <iostream>
#include <array>
#include <string_view>
#include <vector>
#include <limits>
using namespace chipdip::dynamics;
namespace {
struct Mismatch:std::runtime_error{using std::runtime_error::runtime_error;};
std::string_view fixtureName;
void equal(double actual,double expected,const char* where){
 if(!std::isfinite(actual)||std::abs(actual-expected)>2e-10){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<fixtureName<<" "<<where<<" actual="<<actual<<" expected="<<expected<<"\n";throw Mismatch(where);}
}
double amp(double d){return std::pow(10.,d/20.);}
void require(bool ok,const char* where){if(!ok)throw std::runtime_error(where);}
void step(Kind k,double sr,size_t channels){
 Settings s;s.threshold=-20;s.ratio=4;s.attackMs=2;s.releaseMs=5;s.rangeDb=60;s.makeupDb=3;s.mix=.65;
 if(k==Kind::gate)s.makeupDb=0;
 Processor p(k,sr,channels,s);
 require(p.latencyFrames()==0,"unexpected latency");
 double prev=0;bool gateOpen=false;
 for(double level:{-10.,-21.,-24.,-40.,-10.}){
  const double x=amp(level),right=-.25*x;double target=0;
  if(k==Kind::compressor)target=level>-20?(-20-level)*.75:0;
  else if(k==Kind::expander)target=level<-20?std::max(-60.,3*(level+20)):0;
  else{if(level>=-20)gateOpen=true;if(level<-23)gateOpen=false;target=gateOpen?0:-60;}
  const auto count=static_cast<size_t>(sr*.02);
  const bool useAttack=k==Kind::compressor?target<prev:target>prev;const double tau=useAttack?2:5;
  for(size_t i=0;i<count;++i){
   const double d=target+(prev-target)*std::exp(-1000.*(i+1)/(sr*tau));
   const double wet=amp(d+(k==Kind::compressor?3:0));
   const double gain=.35+.65*wet;const auto out=p.processFrame({x,right});equal(out[0],x*gain,"dynamics attack/release/curve");
   equal(out[1],channels==2?right*gain:0,"linked stereo/mono");
  }
  prev=target+(prev-target)*std::exp(-1000.*count/(sr*tau));
 }
 p.reset();Processor fresh(k,sr,channels,s);
 for(int i=0;i<513;++i){auto x=std::array<double,2>{.02,-.1};require(p.processFrame(x)==fresh.processFrame(x),"reset parity");}
 auto invalid=s;invalid.releaseMs=std::numeric_limits<double>::quiet_NaN();require(!p.set(invalid),"invalid parameter accepted");
 for(int i=0;i<513;++i){auto x=std::array<double,2>{.02,-.1};require(p.processFrame(x)==fresh.processFrame(x),"invalid settings mutated state");}
}
void partition(Kind k,double sr,size_t channels){
 Settings s;s.threshold=-18;s.ratio=4;s.attackMs=3;s.releaseMs=17;s.mix=.5;
 Processor a(k,sr,channels,s),b(k,sr,channels,s);
 std::array<double,1024> l{},r{},x{},y{};
 for(size_t i=0;i<l.size();++i){l[i]=.3*std::sin(i*.13);r[i]=.7*std::cos(i*.17);}x=l;y=r;
 std::array<double*,2> p{l.data(),r.data()},q{x.data(),y.data()};
 require(a.process(std::span(p.data(),channels),l.size()),"full block");
 for(size_t at=0;at<x.size();){const auto n=std::min<size_t>(at%2?113:73,x.size()-at);q={x.data()+at,y.data()+at};require(b.process(std::span(q.data(),channels),n),"partition");at+=n;}
 require(l==x&&(channels==1||r==y),"partition parity");
 l.fill(.08);r.fill(-.25);x=l;y=r;
 // A nonfinite sample late in a block must not modify earlier samples or history.
 l.back()=std::numeric_limits<double>::quiet_NaN();p={l.data(),r.data()};q={x.data(),y.data()};
 require(!a.process(std::span(p.data(),channels),l.size()),"invalid block accepted");
 for(size_t i=0;i+1<l.size();++i)require(l[i]==x[i],"invalid input mutated samples");require(r==y,"invalid input mutated right channel");
 l.back()=x.back();require(a.process(std::span(p.data(),channels),l.size())&&b.process(std::span(q.data(),channels),x.size()),"post rejection processing");
 require(l==x&&(channels==1||r==y),"invalid block mutated history");
}
void limit(double sr,size_t channels,double mix){
 Settings s;s.threshold=-6;s.releaseMs=5;s.mix=mix;
 Processor p(Kind::limiter,sr,channels,s);const size_t L=static_cast<size_t>(std::ceil(sr/1000));
 require(p.latencyFrames()==L,"limiter latency metadata");const double ceiling=amp(-6);
 const size_t N=5*L+513;std::vector<std::array<double,2>> x(N);
 for(size_t i=0;i<N;++i){x[i]={i%97==0?1.2:.04,i%137==0?-1.6:-.025};}
 double gain=1;
 for(size_t i=0;i<N;++i){
  const size_t first=i>L?i-L:0;double peak=0;
  for(size_t j=first;j<=i;++j){peak=std::max(peak,std::abs(x[j][0]));if(channels==2)peak=std::max(peak,std::abs(x[j][1]));}
  const double wanted=peak>ceiling?ceiling/peak:1;
  if(wanted<gain)gain=wanted;else gain+=(wanted-gain)*(-std::expm1(-1000./(sr*5)));
  const auto out=p.processFrame(x[i]);
  for(size_t c=0;c<channels;++c){const double dry=i<L?0:x[i-L][c];equal(out[c],dry*(1-mix+mix*gain),"limiter future-window gain and latency");if(mix==1)require(std::abs(out[c])<=ceiling+1e-12,"wet ceiling exceeded");}
 }
 p.reset();Processor fresh(Kind::limiter,sr,channels,s);
 for(size_t i=0;i<N;++i)require(p.processFrame(x[i])==fresh.processFrame(x[i]),"limiter reset parity");
 // Single impulse: first audible output must coincide with declared latency.
 p.reset();for(size_t i=0;i<L+2;++i){const auto y=p.processFrame({i==0?.25:0,0});equal(y[0],i==L?.25:0,"impulse latency");}
}
}
int main(int argc,char** argv){try{
 require(argc==2,"module required");const std::string_view name=argv[1];fixtureName=name;Kind k;
 if(name=="studio_compressor")k=Kind::compressor;else if(name=="lookahead_limiter")k=Kind::limiter;else if(name=="studio_gate")k=Kind::gate;else if(name=="downward_expander")k=Kind::expander;else throw std::runtime_error("unknown fixture");
 for(double sr:{44100.,48000.,96000.,192000.,384000.})for(size_t channels:{1u,2u}){
  if(k==Kind::limiter)for(double mix:{0.,.5,1.})limit(sr,channels,mix);else step(k,sr,channels);
  partition(k,sr,channels);
 }
 std::cout<<"PASS BC09-02 native "<<name<<" independent curves, dynamics and latency\n";return 0;
 }catch(const Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
