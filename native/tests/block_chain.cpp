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
  const double v=spec.value.initial;ModuleConfig cfg{std::string(spec.kind),v,1};
  BlockChain chain(std::span(&cfg,1),2,sr);Stage a(cfg.kind,v,sr),b(cfg.kind,v,sr);
  std::array<double,257> l{},r{},el{},er{};
  for(size_t i=0;i<l.size();++i){l[i]=.2*std::sin(i*.13);r[i]=.15*std::cos(i*.17);el[i]=a.process(l[i]);er[i]=b.process(r[i]);}
  std::array<double*,2> p{l.data(),r.data()};ok&=check(chain.process(p,l.size()),"process");
  for(size_t i=0;i<l.size();++i)ok&=check(std::bit_cast<uint64_t>(l[i])==std::bit_cast<uint64_t>(el[i])&&std::bit_cast<uint64_t>(r[i])==std::bit_cast<uint64_t>(er[i]),"legacy exact samples");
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
 return ok?0:1;
}
