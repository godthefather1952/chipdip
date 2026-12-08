// Master Plan V4 catalog utilities: DSP-044 Pan, DSP-046 Mono conversion, DSP-047 Polarity inversion, DSP-051 Mid-side.
// Independent closed-form oracles (written from packages/project-engine/CATALOG-UTILITIES.md, never from
// production code) across 44.1/48/88.2/96/192 kHz, mono and stereo, uneven blocks, sample-offset automation,
// reset, invalid-input atomicity and bit-exact identities. Exit 42 + "GOLDEN_AUDIO_MISMATCH <kind> " on mismatch.
#include "block_chain.hpp"
#include <array>
#include <cmath>
#include <iostream>
#include <limits>
#include <string>
#include <string_view>
#include <vector>
using namespace chipdip::v2;
namespace{
constexpr double pi=3.1415926535897932384626433832795;
struct Mismatch{};
std::string kindName;
void fail(const std::string& what,size_t frame,double actual,double expected){
 std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<kindName<<" "<<what<<" frame="<<frame<<" actual="<<actual<<" expected="<<expected<<"\n";throw Mismatch{};
}
void require(bool ok,const std::string& what){if(!ok)throw std::runtime_error(kindName+": "+what);}
// 2x2 matrix [L<-L, L<-R, R<-L, R<-R] for a value, per the documented schema.
std::array<double,4> oracle(std::string_view kind,double value,double gain=0){
 if(kind=="mid_side"){const double a=std::pow(10.,value/20),b=std::pow(10.,gain/20);return {(a+b)/2,(a-b)/2,(a-b)/2,(a+b)/2};}
 if(kind=="pan"){const double s=std::sqrt(2.);if(value<=-1)return {s,0,0,0};if(value>=1)return {0,0,0,s};const double t=pi/4*(value+1);return {s*std::cos(t),0,0,s*std::sin(t)};}
 const long mode=std::lround(value);
 if(kind=="mono")return mode==1?std::array<double,4>{1,0,1,0}:mode==2?std::array<double,4>{0,1,0,1}:std::array<double,4>{.5,.5,.5,.5};
 return {(mode==1||mode==3)?-1.:1.,0,0,(mode==2||mode==3)?-1.:1.};
}
double stim(size_t i,size_t ch,double sr){const double t=double(i)/sr;return ch?.45*std::sin(2*pi*331*t+.3)-.2*std::cos(2*pi*1900*t):.6*std::sin(2*pi*220*t)+.25*std::sin(2*pi*3100*t);}
// Render with uneven blocks; values given per frame by `at` (immediate events only, so the oracle is exact).
struct Change{size_t frame;Parameter p;double target;};
double render(std::string_view kind,double sr,size_t channels,double v0,double mix,const std::vector<Change>& changes,double tolerance,double g0=0){
 const ModuleConfig cfg{std::string(kind),v0,mix,g0};BlockChain chain(std::span(&cfg,1),channels,sr);
 const size_t n=static_cast<size_t>(sr*.05);std::vector<std::vector<double>> a(channels,std::vector<double>(n));
 for(size_t c=0;c<channels;++c)for(size_t i=0;i<n;++i)a[c][i]=stim(i,c,sr);
 size_t next=0;double peak=0;
 for(size_t at=0;at<n;){const size_t m=std::min<size_t>(at%2?61:257,n-at);std::vector<Event> ev;
  while(next<changes.size()&&changes[next].frame<at+m){ev.push_back({changes[next].frame-at,0,changes[next].p,changes[next].target,true});++next;}
  std::array<double*,2> p{a[0].data()+at,channels==2?a[1].data()+at:nullptr};
  require(chain.process(std::span(p.data(),channels),m,ev),"process rejected");at+=m;}
 double v=v0,g=g0;size_t ci=0;
 for(size_t i=0;i<n;++i){while(ci<changes.size()&&changes[ci].frame==i){(changes[ci].p==Parameter::gain?g:v)=changes[ci].target;++ci;}
  const double l=stim(i,0,sr),r=stim(i,1,sr);
  if(channels==1){ // mono instance: pan/mono are identity; polarity inverts the single channel when any inverting mode is set
   const double w=kind=="polarity_invert"&&std::lround(v)!=0?-l:kind=="mid_side"?l*std::pow(10.,v/20):l,e=l+(w-l)*mix;
   if(!std::isfinite(a[0][i])||std::abs(a[0][i]-e)>tolerance)fail("mono-instance",i,a[0][i],e);peak=std::max(peak,std::abs(a[0][i]-e));continue;}
  const auto M=oracle(kind,v,g);const double wl=M[0]*l+M[1]*r,wr=M[2]*l+M[3]*r,el=l+(wl-l)*mix,er=r+(wr-r)*mix;
  if(!std::isfinite(a[0][i])||std::abs(a[0][i]-el)>tolerance)fail("left",i,a[0][i],el);
  if(!std::isfinite(a[1][i])||std::abs(a[1][i]-er)>tolerance)fail("right",i,a[1][i],er);
  peak=std::max({peak,std::abs(a[0][i]-el),std::abs(a[1][i]-er)});
 }
 return peak;
}
// Documented 5 ms linear ramps (DSP-SYS-005): a non-immediate event at frame f toward T over N=round(rate*0.005)
// frames yields v(f+k) = v0 + (k+1)(T-v0)/N for k<N-1 and exactly T from f+N-1 on (closed form, not the accumulator).
// Selectors (mono/polarity) have no value smoothing: their non-immediate value events apply at the event frame.
struct Track{double v0,t0=0,T=0;size_t f=std::numeric_limits<size_t>::max(),N=0;double at(size_t i)const{if(i<f)return v0;const size_t k=i-f;if(N==0||k+1>=N)return T;return v0+double(k+1)*(T-v0)/double(N);}};
std::vector<std::array<double,2>> rampRender(std::string_view kind,double sr,const std::vector<size_t>& blocks,size_t n,const std::vector<Change>& ev,size_t resetAt){
 const double v0=kind=="pan"?-.8:kind=="mid_side"?-6:kind=="mono"?0:1;const ModuleConfig cfg{std::string(kind),v0,.9,kind=="mid_side"?3.:0.};BlockChain chain(std::span(&cfg,1),2,sr);
 std::vector<double> L(n),R(n);for(size_t i=0;i<n;++i){L[i]=stim(i,0,sr);R[i]=stim(i,1,sr);}
 size_t at=0,b=0,next=0;
 while(at<n){size_t m=std::min(blocks[b++%blocks.size()],n-at);if(resetAt>at&&resetAt<at+m)m=resetAt-at;if(at==resetAt)chain.reset();
  std::vector<Event> e;while(next<ev.size()&&ev[next].frame<at+m){e.push_back({ev[next].frame-at,0,ev[next].p,ev[next].target,false});++next;}
  std::array<double*,2> p{L.data()+at,R.data()+at};require(chain.process(std::span(p),m,e),"ramp process");at+=m;}
 std::vector<std::array<double,2>> y(n);for(size_t i=0;i<n;++i)y[i]={L[i],R[i]};return y;
}
void rampTest(std::string_view kind,double sr,double& peak){
 using P=Parameter;const size_t n=static_cast<size_t>(sr*.03),N=static_cast<size_t>(std::round(sr*.005));const bool selector=kind=="mono"||kind=="polarity_invert";
 const double vT=kind=="pan"?.7:kind=="mid_side"?9:kind=="mono"?2:3;
 std::vector<Change> ev{{300,P::value,vT},{300,P::mix,.4}};if(kind=="mid_side")ev.push_back({700,P::gain,-12});
 const auto ref=rampRender(kind,sr,{61,257},n,ev,size_t(-1));
 // Partition invariance: single-sample, odd and maximal blocks must be bit-identical.
 for(const auto& blocks:std::vector<std::vector<size_t>>{{1},{7,300,13},{8192}}){const auto y=rampRender(kind,sr,blocks,n,ev,size_t(-1));for(size_t i=0;i<n;++i)if(y[i]!=ref[i])fail("ramp partition variance",i,y[i][0],ref[i][0]);}
 Track value{kind=="pan"?-.8:kind=="mid_side"?-6:kind=="mono"?0.:1.},mix{.9},side{kind=="mid_side"?3.:0.};
 value.f=300;value.T=vT;value.N=selector?0:N;mix.f=300;mix.T=.4;mix.N=N;if(kind=="mid_side"){side.f=700;side.T=-12;side.N=N;}
 for(size_t i=0;i<n;++i){const double l=stim(i,0,sr),r=stim(i,1,sr),mx=mix.at(i);const auto M=oracle(kind,value.at(i),side.at(i));
  const double el=l+(M[0]*l+M[1]*r-l)*mx,er=r+(M[2]*l+M[3]*r-r)*mx;
  if(std::abs(ref[i][0]-el)>1e-12)fail("ramp left",i,ref[i][0],el);if(std::abs(ref[i][1]-er)>1e-12)fail("ramp right",i,ref[i][1],er);peak=std::max({peak,std::abs(ref[i][0]-el),std::abs(ref[i][1]-er)});}
 // Reset during an unfinished ramp completes it to the target (state cleared; parameters keep their targets).
 const size_t mid=300+N/2;const auto y=rampRender(kind,sr,{61,257},n,ev,mid);
 for(size_t i=mid;i<n;++i){const double l=stim(i,0,sr),r=stim(i,1,sr);const double sideNow=kind!="mid_side"?0.:mid>=700?-12.:side.at(i); // a side ramp already running at the reset completes to its target
  const auto M=oracle(kind,vT,sideNow);
  const double el=l+(M[0]*l+M[1]*r-l)*.4,er=r+(M[2]*l+M[3]*r-r)*.4;if(std::abs(y[i][0]-el)>1e-12||std::abs(y[i][1]-er)>1e-12)fail("reset during unfinished ramp",i,y[i][0],el);}
}
}
int main(int argc,char** argv){
 try{
  if(argc!=2)throw std::runtime_error("usage: kind");kindName=argv[1];const std::string_view k=kindName;
  if(k!="pan"&&k!="mono"&&k!="polarity_invert"&&k!="mid_side")throw std::runtime_error("unknown utility");
  const std::vector<double> values=k=="mid_side"?std::vector<double>{-18,-6,0,6,18}:k=="pan"?std::vector<double>{-1,-.6,0,.35,1}:k=="mono"?std::vector<double>{0,1,2}:std::vector<double>{0,1,2,3};
  double peak=0;
  for(double sr:{44100.,48000.,88200.,96000.,192000.})for(size_t ch:{1u,2u})for(double v:values)for(double mix:{1.,.65,0.})
   for(double g:k=="mid_side"?std::vector<double>{-18,-6,0,6,18}:std::vector<double>{0})peak=std::max(peak,render(k,sr,ch,v,mix,{},1e-12,g));
  // Sample-offset automation across block boundaries (immediate events: exact oracle).
  using P=Parameter;const std::vector<Change> moves=k=="mid_side"?std::vector<Change>{{100,P::value,-12},{257,P::gain,9},{1000,P::value,4},{1500,P::gain,-18}}:k=="pan"?std::vector<Change>{{100,P::value,-1},{257,P::value,.5},{1000,P::value,1}}:k=="mono"?std::vector<Change>{{100,P::value,1},{257,P::value,2},{1000,P::value,0}}:std::vector<Change>{{100,P::value,1},{257,P::value,2},{1000,P::value,0},{1500,P::value,3}};
  for(double sr:{44100.,96000.})for(size_t ch:{1u,2u})peak=std::max(peak,render(k,sr,ch,values.front(),1,moves,1e-12));
  for(double sr:{44100.,48000.,96000.,192000.})rampTest(k,sr,peak);
  // Bit-exact identities documented in the schema.
  {const double sr=48000;const size_t n=512;std::vector<double> l(n),r(n);for(size_t i=0;i<n;++i){l[i]=stim(i,0,sr);r[i]=stim(i,1,sr);}
   auto run=[&](double v){const ModuleConfig cfg{std::string(k),v,1};BlockChain chain(std::span(&cfg,1),2,sr);auto L=l,R=r;std::array<double*,2> p{L.data(),R.data()};require(chain.process(std::span(p),n),"identity process");return std::pair{L,R};};
   if(k=="pan"||k=="mid_side"){auto [L,R]=run(0);for(size_t i=0;i<n;++i)if(L[i]!=l[i]||R[i]!=r[i])fail("centre identity not bit-exact",i,L[i],l[i]);}
   if(k=="pan"){auto [Lr,Rr]=run(1);auto [Ll,Rl]=run(-1);for(size_t i=0;i<n;++i){if(Lr[i]!=0)fail("right endpoint: left not exactly zero",i,Lr[i],0);if(Rl[i]!=0)fail("left endpoint: right not exactly zero",i,Rl[i],0);if(Rr[i]!=r[i]*std::sqrt(2.))fail("right endpoint gain",i,Rr[i],r[i]*std::sqrt(2.));if(Ll[i]!=l[i]*std::sqrt(2.))fail("left endpoint gain",i,Ll[i],l[i]*std::sqrt(2.));}}
   if(k=="polarity_invert"){auto [L,R]=run(3);for(size_t i=0;i<n;++i)if(L[i]!=-l[i]||R[i]!=-r[i])fail("sign inversion not bit-exact",i,L[i],-l[i]);
    auto [L0,R0]=run(0);for(size_t i=0;i<n;++i)if(L0[i]!=l[i]||R0[i]!=r[i])fail("mode 0 identity not bit-exact",i,L0[i],l[i]);}
   if(k=="mono"){auto [L,R]=run(0);for(size_t i=0;i<n;++i)if(L[i]!=R[i])fail("mono channels differ",i,L[i],R[i]);}
  }
  // Reset keeps the current (automated) value and clears state; invalid input/events are rejected without touching samples.
  {const ModuleConfig cfg{std::string(k),values.back(),1};BlockChain chain(std::span(&cfg,1),2,48000);
   std::array<double,8> L{.1,.2,.3,.4,.5,.6,.7,.8},R{-.1,-.2,-.3,-.4,-.5,-.6,-.7,-.8};auto L0=L,R0=R;std::array<double*,2> p{L.data(),R.data()};
   Event bad{0,0,Parameter::value,k=="pan"?1.5:k=="mid_side"?18.5:4,true};require(!chain.process(std::span(p),8,std::span(&bad,1)),"out-of-range event accepted");require(L==L0&&R==R0,"rejected event changed samples");
   L[3]=std::numeric_limits<double>::quiet_NaN();auto Ln=L;require(!chain.process(std::span(p),8),"NaN input accepted");require(R==R0,"rejected NaN block changed samples");
   Event mv{0,0,Parameter::value,values.front(),true};L=L0;require(chain.process(std::span(p),8,std::span(&mv,1)),"valid event");chain.reset();L=L0;R=R0;require(chain.process(std::span(p),8),"post-reset");
   const auto M=oracle(k,values.front());for(size_t i=0;i<8;++i){const double el=M[0]*L0[i]+M[1]*R0[i],er=M[2]*L0[i]+M[3]*R0[i];if(std::abs(L[i]-el)>1e-12||std::abs(R[i]-er)>1e-12)fail("reset changed the automated value or left state",i,L[i],el);}
   if(k=="mid_side"){Event badSide{0,0,Parameter::gain,-18.5,true};require(!chain.process(std::span(p),8,std::span(&badSide,1)),"out-of-range side event accepted");}
   else{Event noSide{0,0,Parameter::gain,3,true};require(!chain.process(std::span(p),8,std::span(&noSide,1)),"gain event accepted by a module without a side control");}
   try{const ModuleConfig badCfg{std::string(k),k=="pan"?-1.01:k=="mid_side"?-18.5:-0.1,1};BlockChain x(std::span(&badCfg,1),2,48000);require(false,"invalid configuration accepted");}catch(const std::invalid_argument&){}
  }
  // Silence stays silent; full-scale input stays finite.
  {const ModuleConfig cfg{std::string(k),values.back(),.5};BlockChain chain(std::span(&cfg,1),2,44100);std::vector<double> L(256,0),R(256,0);std::array<double*,2> p{L.data(),R.data()};require(chain.process(std::span(p),256),"silence");for(size_t i=0;i<256;++i)if(L[i]!=0||R[i]!=0)fail("silence",i,L[i],0);
   std::fill(L.begin(),L.end(),1.);std::fill(R.begin(),R.end(),-1.);require(chain.process(std::span(p),256),"full scale");for(size_t i=0;i<256;++i)if(!std::isfinite(L[i])||!std::isfinite(R[i])||std::abs(L[i])>(k=="mid_side"?std::pow(10.,18./20):std::sqrt(2.))+1e-12)fail("full-scale bound",i,L[i],std::sqrt(2.));}
  std::cout<<"PASS catalog utility "<<k<<" independent matrix oracle, rates, mono/stereo, automation, identities, reset, rejection; peak error "<<peak<<"\n";return 0;
 }catch(const Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
