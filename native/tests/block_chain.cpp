#include "../src/block_chain.hpp"
#include <iostream>
#include <limits>
#include <bit>
using namespace chipdip;
using namespace chipdip::v2;
bool check(bool v,const char* s){if(!v)std::cerr<<s<<"\n";return v;}
int main(){
 bool ok=true;
 for(double sr:{44100.,48000.,96000.,192000.})for(const auto& spec:registry){
  if(spec.kind=="stereo_width"||spec.kind=="stereo_balance"||spec.kind=="auto_pan"||spec.kind=="stereo_tremolo"||spec.kind=="pan"||spec.kind=="mono"||spec.kind=="polarity_invert"||spec.kind=="mid_side"||dynamicsKind(spec.kind)||chipdip::reverb::kindFor(spec.kind)||spec.kind=="rotary_speaker"||spec.kind=="ping_pong_delay")continue; // independent linked-channel suites cover these (BC09-04: bc09_batch4_modulation)
  const double v=spec.value.initial;ModuleConfig cfg{std::string(spec.kind),v,1};
  // Graphic EQ is an eight-biquad BlockChain module, not a scalar Stage.
  // All eight default gains are zero: the independent reference is unity.
  // Keep this registry-wide check meaningful without constructing an unsupported Stage.
  if(spec.kind=="graphic_eq"){
   BlockChain chain(std::span(&cfg,1),2,sr);
   std::array<double,257> l{},r{};
   for(size_t i=0;i<l.size();++i){l[i]=.2*std::sin(i*.13);r[i]=.15*std::cos(i*.17);}
   const auto el=l,er=r;std::array<double*,2> p{l.data(),r.data()};
   ok&=check(chain.process(p,l.size()),"default graphic EQ process");
   for(size_t i=0;i<l.size();++i)ok&=check(l[i]==el[i]&&r[i]==er[i],"default graphic EQ unity");
   continue;
  }
  BlockChain chain(std::span(&cfg,1),2,sr);Stage a(cfg.kind,v,sr),b(cfg.kind,v,sr);
  std::array<double,257> l{},r{},el{},er{};
  for(size_t i=0;i<l.size();++i){l[i]=.2*std::sin(i*.13);r[i]=.15*std::cos(i*.17);el[i]=a.process(l[i]);er[i]=b.process(r[i]);}
  std::array<double*,2> p{l.data(),r.data()};ok&=check(chain.process(p,l.size()),"process");
  for(size_t i=0;i<l.size();++i)ok&=check(std::bit_cast<uint64_t>(l[i])==std::bit_cast<uint64_t>(el[i])&&std::bit_cast<uint64_t>(r[i])==std::bit_cast<uint64_t>(er[i]),"legacy exact samples");
 }
 // Linked graph integration: all four prepared algorithms, independently known gain/latency.
 for(const auto& kind:{"studio_compressor","lookahead_limiter","studio_gate","downward_expander"}){
  ModuleConfig c{kind,-20,1};c.ratio=1;c.range=0;c.makeup=kind==std::string_view("studio_compressor")?6:0;
  BlockChain graph(std::span(&c,1),2,48000);const size_t L=kind==std::string_view("lookahead_limiter")?48:0;
  ok&=check(graph.latencyFrames()==L,"linked graph latency");
  std::array<double,128> l{},r{};l[0]=.05;r[0]=-.025;std::array<double*,2> p{l.data(),r.data()};
  ok&=check(graph.process(p,l.size()),"linked graph process");
  const double factor=kind==std::string_view("studio_compressor")?std::pow(10.,6./20):1;
  for(size_t i=0;i<l.size();++i)ok&=check(std::abs(l[i]-(i==L?.05*factor:0))<1e-12&&std::abs(r[i]-(i==L?-.025*factor:0))<1e-12,"linked graph impulse");
 }
 ModuleConfig cfg{"gain",0,1};BlockChain a(std::span(&cfg,1),2,48000),b(std::span(&cfg,1),2,48000);
 std::array<double,512> l,r,x,y;l.fill(.25);r.fill(-.5);x=l;y=r;
 std::array<double*,2> p{l.data(),r.data()},q{x.data(),y.data()};
 std::array<Event,2> e{{{17,0,Parameter::value,-6},{17,0,Parameter::mix,.5}}};
 ok&=check(a.process(p,512,e),"automation");
 ok&=check(b.process(q,17),"first partition");q={x.data()+17,y.data()+17};
 std::array<Event,2> e2{{{0,0,Parameter::value,-6},{0,0,Parameter::mix,.5}}};
 ok&=check(b.process(q,495,e2),"second partition");
 for(size_t i=0;i<512;++i){
  double t=i<17?0:std::min(1.,(i-16)/240.);double expected=.25*(1+(std::pow(10.,-6*t/20)-1)*(1-.5*t));
  ok&=check(std::abs(l[i]-expected)<1e-12&&std::abs(r[i]+2*expected)<1e-12,"independent gain/mix ramp");
  ok&=check(l[i]==x[i]&&r[i]==y[i],"partition parity");
 }
 auto saved=l;std::array<Event,2> bad{{{0,0,Parameter::value,0},{1,0,Parameter::mix,2}}};
 ok&=check(!a.process(p,512,bad)&&l==saved,"invalid event batch atomic");
 l[0]=std::numeric_limits<double>::quiet_NaN();ok&=check(!a.process(p,512),"reject NaN input");
 ModuleConfig dry{"delay",10,0};BlockChain d(std::span(&dry,1),1,48000);std::array<double,512> z{};z[0]=1;std::array<double*,1> dz{z.data()};
 ok&=check(d.process(dz,512)&&z[0]==1&&z[480]==0,"dry mix");d.reset();
 // Opposite-phase taps on a continuous tone; compare a sudden legacy switch.
 for(double sr:{44100.,48000.,96000.,192000.}){
  ModuleConfig dc{"delay",10,1};BlockChain smooth(std::span(&dc,1),1,sr);Stage abrupt("delay",10,sr);
  std::array<double,1> one{};std::array<double*,1> ptr{one.data()};
  const size_t start=static_cast<size_t>(sr*.2025),end=start+static_cast<size_t>(sr*.06);
  double prev=0,prevAbrupt=0,maxJump=0,maxAbrupt=0;
  for(size_t i=0;i<end;++i){
   const double x=.2*std::sin(2*std::numbers::pi*100*i/sr);one[0]=x;
   Event change{0,0,Parameter::value,35};
   if(i==start)abrupt.setRealtimeValue(35);
   const auto ev=i==start?std::span<const Event>(&change,1):std::span<const Event>{};
   ok&=check(smooth.process(ptr,1,ev),"delay crossfade processing");const double ref=abrupt.process(x);
   if(i>=start&&i<start+static_cast<size_t>(sr*.01)){maxJump=std::max(maxJump,std::abs(one[0]-prev));maxAbrupt=std::max(maxAbrupt,std::abs(ref-prevAbrupt));}
   prev=one[0];prevAbrupt=ref;
  }
  std::cout<<"delay "<<sr<<" Hz peak adjacent delta "<<maxJump<<" abrupt "<<maxAbrupt<<"\n";
  ok&=check(maxJump<.008&&maxAbrupt>.025&&maxJump<maxAbrupt*.25,"delay discontinuity bound and abrupt-defect detection");
 }
 // High-rate delay impulse: 75 ms at 384 kHz is exactly 28800 samples.
 {ModuleConfig cfg{"delay",75,1};BlockChain c(std::span(&cfg,1),1,384000);
  std::array<double,256> buf{};std::array<double*,1> ptr{buf.data()};
  for(size_t at=0;at<30000;at+=256){buf.fill(0);if(at==0)buf[0]=1;
   ok&=check(c.process(ptr,256),"384k delay process");
   for(size_t j=0;j<256;++j){const auto n=at+j;const double expected=n==0?.75:n==28800?.25:0.;ok&=check(buf[j]==expected,"384k delay impulse");}
  }
  std::cout<<"PASS 384 kHz delay impulse at sample 28800\n";
 }
 for(double sr:{1.,352800.,384000.,768000.,1e100,std::numeric_limits<double>::max()}){
  ModuleConfig cfg{"gain",-6,1};BlockChain c(std::span(&cfg,1),1,sr);
  std::array<double,1> x{.25};std::array<double*,1> p{x.data()};
  ok&=check(c.process(p,1)&&x[0]==.25*std::pow(10.,-6./20),"gain finite positive rate");
  Event e{0,0,Parameter::value,-3};ok&=check(c.process(p,1,std::span(&e,1))&&std::isfinite(x[0]),"gain ramp high rate");
 }
 try{ModuleConfig cfg{"delay",75,1};BlockChain c(std::span(&cfg,1),2,1e100);ok&=check(false,"oversized history accepted");}catch(const std::invalid_argument&){}
 return ok?0:1;
}
