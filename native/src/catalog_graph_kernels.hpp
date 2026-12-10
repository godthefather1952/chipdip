#pragma once
// D04 independent audio kernels. NOT a graph compiler or a public port/state ABI.
#include "dynamics.hpp"
#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <functional>
#include <span>
#include <stdexcept>
#include <utility>
namespace chipdip::d04 {
using Frame=std::array<double,2>;
using Bands=std::array<Frame,3>;
constexpr size_t maxPorts=8,maxFrames=8192,maxEvents=128,maxArrival=8u*1024u*1024u;
constexpr double maxInput=16.;
using Ports=std::array<Frame,maxPorts>;
inline bool bounded(double x,double a,double b)noexcept{return std::isfinite(x)&&x>=a&&x<=b;}
inline bool finiteFrame(const Frame& x,size_t ch)noexcept{for(size_t c=0;c<ch;++c)if(!bounded(x[c],-maxInput,maxInput))return false;return true;}
inline double dbGain(double d)noexcept{return std::pow(10.,d/20.);}
struct Format {
 double rate;size_t channels;
 Format(double r,size_t c):rate(r),channels(c){if(!bounded(r,8000,768000)||(c!=1&&c!=2))throw std::invalid_argument("D04 format");}
};
inline bool cutsValid(double lo,double hi,double rate)noexcept{return bounded(lo,40,2000)&&bounded(hi,400,12000)&&hi>=2*lo&&hi<=.45*rate;}
struct SplitState {
 Frame low{},upperLow{};double lastLo=0,lastHi=0,a=0,b=0;
 void reset()noexcept{low={};upperLow={};}
 Bands split(const Frame& x,double lo,double hi,const Format& f)noexcept{
  if(lo!=lastLo){a=-std::expm1(-6.28318530717958647692*lo/f.rate);lastLo=lo;}
  if(hi!=lastHi){b=-std::expm1(-6.28318530717958647692*hi/f.rate);lastHi=hi;}
  Bands y{};
  for(size_t c=0;c<f.channels;++c){
   low[c]+=a*(x[c]-low[c]);const double residual=x[c]-low[c];
   upperLow[c]+=b*(residual-upperLow[c]);
   y[0][c]=low[c];y[1][c]=upperLow[c];y[2][c]=residual-upperLow[c];
  }return y;
 }
};
struct Crossover:Format {
 using Input=Frame;using Output=Bands;using Params=std::array<double,2>;
 SplitState state;
 using Format::Format;
 Params defaults()const noexcept{return {250,2500};}
 bool valid(const Params& p)const noexcept{return cutsValid(p[0],p[1],rate);}
 bool inputValid(const Input& x)const noexcept{return finiteFrame(x,channels);}
 Output frame(const Input& x,const Params& p)noexcept{return state.split(x,p[0],p[1],*this);}
 void reset()noexcept{state.reset();}
};
struct Multiband:Format {
 using Input=Frame;using Output=Frame;using Params=std::array<double,15>;
 SplitState state;
 std::array<dynamics::Processor,3> comp;
 static dynamics::Settings settings(const Params& p,size_t band)noexcept{
  const size_t k=3+4*band;return {p[k],p[k+1],p[k+2],p[k+3],0,80,1,6000};
 }
 Multiband(double r,size_t c):Format(r,c),comp{
  dynamics::Processor(dynamics::Kind::compressor,r,c,settings(defaults(),0)),
  dynamics::Processor(dynamics::Kind::compressor,r,c,settings(defaults(),1)),
  dynamics::Processor(dynamics::Kind::compressor,r,c,settings(defaults(),2))}{}
 static Params defaults()noexcept{return {250,2500,1,-18,1,10,100,-18,1,10,100,-18,1,10,100};}
 bool valid(const Params& p)const noexcept{
  if(!cutsValid(p[0],p[1],rate)||!bounded(p[2],0,1))return false;
  for(size_t i=0;i<3;++i)if(!dynamics::valid(dynamics::Kind::compressor,settings(p,i)))return false;return true;
 }
 bool inputValid(const Input& x)const noexcept{return finiteFrame(x,channels);}
 Output frame(const Input& x,const Params& p)noexcept{
  const Bands bands=state.split(x,p[0],p[1],*this);Frame delta{};
  for(size_t k=0;k<3;++k){comp[k].set(settings(p,k));const auto y=comp[k].processFrame(bands[k]);
   for(size_t c=0;c<channels;++c)delta[c]+=y[c]-bands[k][c];
  }
  Frame out{};for(size_t c=0;c<channels;++c)out[c]=p[2]==0||delta[c]==0?x[c]:x[c]+p[2]*delta[c];
  return out;
 }
 void reset()noexcept{state.reset();for(auto& p:comp)p.reset();}
};
struct DuckerInput {Frame main{},sidechain{};};
struct Ducker:Format {
 using Input=DuckerInput;using Output=Frame;using Params=std::array<double,5>;
 double reduction=0;
 using Format::Format;
 Params defaults()const noexcept{return {-24,12,10,100,1};}
 bool valid(const Params& p)const noexcept{return bounded(p[0],-80,0)&&bounded(p[1],0,36)&&bounded(p[2],.1,100)&&bounded(p[3],5,1000)&&bounded(p[4],0,1);}
 bool inputValid(const Input& x)const noexcept{return finiteFrame(x.main,channels)&&finiteFrame(x.sidechain,channels);}
 Output frame(const Input& x,const Params& p)noexcept{
  double peak=0;for(size_t c=0;c<channels;++c)peak=std::max(peak,std::abs(x.sidechain[c]));
  const double target=peak>=dbGain(p[0])?p[1]:0.;
  const double tau=target>reduction?p[2]:p[3];reduction=target+(reduction-target)*std::exp(-1000./(rate*tau));
  if(std::abs(reduction)<1e-15)reduction=0;
  const double g=1+p[4]*(dbGain(-reduction)-1);
  Frame out{};for(size_t c=0;c<channels;++c)out[c]=g==1?x.main[c]:x.main[c]*g;return out;
 }
 void reset()noexcept{reduction=0;}
};
struct Mixer:Format {
 using Input=Ports;using Output=Frame;using Params=std::array<double,maxPorts+1>;
 size_t ports,arrival;
 Mixer(double r,size_t c,size_t n,const std::array<size_t,maxPorts>& arrivals):Format(r,c),ports(n),arrival(arrivals[0]){
  if(n<2||n>maxPorts||arrival>maxArrival)throw std::invalid_argument("D04 mixer ports/arrival");
  for(size_t k=0;k<n;++k)if(arrivals[k]!=arrival)throw std::invalid_argument("D04 mixer requires graph-aligned arrivals");
 }
 Params defaults()const noexcept{Params p{};for(size_t k=0;k<ports;++k)p[k]=1;p[maxPorts]=1./ports;return p;}
 bool valid(const Params& p)const noexcept{for(size_t k=0;k<maxPorts;++k)if(!bounded(p[k],0,k<ports?2:0))return false;return bounded(p[maxPorts],0,1);}
 bool inputValid(const Input& x)const noexcept{for(size_t k=0;k<ports;++k)if(!finiteFrame(x[k],channels))return false;return true;}
 Output frame(const Input& x,const Params& p)noexcept{
  Frame out{};for(size_t c=0;c<channels;++c){double sum=0;for(size_t k=0;k<ports;++k)sum+=p[k]*x[k][c];out[c]=sum*p[maxPorts];}return out;
 }
 void reset()noexcept{}
};
struct Splitter:Format {
 using Input=Frame;using Output=Ports;using Params=std::array<double,0>;
 size_t ports;
 Splitter(double r,size_t c,size_t n):Format(r,c),ports(n){if(n<2||n>maxPorts)throw std::invalid_argument("D04 splitter ports");}
 Params defaults()const noexcept{return {};}
 bool valid(const Params&)const noexcept{return true;}
 bool inputValid(const Input& x)const noexcept{return finiteFrame(x,channels);}
 Output frame(const Input& x,const Params&)noexcept{
  Ports out{};for(size_t k=0;k<ports;++k)for(size_t c=0;c<channels;++c)out[k][c]=x[c];return out;
 }
 void reset()noexcept{}
};
// Temporary kernel-only block boundary. Graph owner will adapt typed planar ports,
// validated settings and events; no global parameter IDs or serialized format here.
template<class K>class Node {
public:
 using Input=typename K::Input;using Output=typename K::Output;using Params=typename K::Params;
 struct Event{size_t offset;Params target;};
private:
 K kernel;Params current,start,target;size_t elapsed=0,steps;
 void next()noexcept{
  if(elapsed==steps)return;
  ++elapsed;
  for(size_t k=0;k<current.size();++k)current[k]=elapsed==steps?target[k]:start[k]+(target[k]-start[k])*(double(elapsed)/double(steps));
 }
public:
 explicit Node(K k):Node(std::move(k),k.defaults()){}
 Node(K k,Params p):kernel(std::move(k)),current(p),start(p),target(p),steps(static_cast<size_t>(std::round(kernel.rate*.005))){
  if(!kernel.valid(p))throw std::invalid_argument("D04 parameters");elapsed=steps;
 }
 const Params& parameters()const noexcept{return target;}
 size_t latencyFrames()const noexcept{return 0;}
 void reset()noexcept{current=start=target;elapsed=steps;kernel.reset();}
 bool process(std::span<const Input> in,std::span<Output> out,std::span<const Event> events={})noexcept{
  if(in.size()!=out.size()||in.size()>maxFrames||events.size()>maxEvents||(current.empty()&&!events.empty()))return false;
  if(!in.empty()){
   const std::less<const void*> less;
   if(less(in.data(),out.data()+out.size())&&less(out.data(),in.data()+in.size()))return false;
   if(!events.empty()&&less(events.data(),out.data()+out.size())&&less(out.data(),events.data()+events.size()))return false;
  }
  size_t prev=0;for(const auto& e:events){if(e.offset>=in.size()||e.offset<prev||!kernel.valid(e.target))return false;prev=e.offset;}
  for(const auto& x:in)if(!kernel.inputValid(x))return false;
  size_t j=0;for(size_t i=0;i<in.size();++i){
   while(j<events.size()&&events[j].offset==i){start=current;target=events[j++].target;elapsed=0;}
   next();out[i]=kernel.frame(in[i],current);
  }return true;
 }
};
}
