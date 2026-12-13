#pragma once
// D06 proposed shared DSP-SYS-008 kernel; fixed prepare-time mode, no public ABI.
#include <array>
#include <algorithm>
#include <cmath>
#include <cstddef>
#include <functional>
#include <numbers>
#include <span>
#include <stdexcept>
#include <type_traits>
namespace chipdip::d06 {
using Frame=std::array<double,2>;
using Subframes=std::array<Frame,4>;
constexpr size_t halfBase=16,maxTaps=129,maxFrames=8192;
constexpr double maxSample=16.;
enum class Mode:unsigned { x1=1,x2=2,x4=4 };
inline bool bounded(double v,double lo,double hi)noexcept{return std::isfinite(v)&&v>=lo&&v<=hi;}
struct Format {
 double rate;size_t channels;unsigned factor;
 Format(double sr,size_t ch,Mode mode):rate(sr),channels(ch),factor(static_cast<unsigned>(mode)){
  if(!bounded(sr,44100,768000)||(ch!=1&&ch!=2)||(factor!=1&&factor!=2&&factor!=4))throw std::invalid_argument("D06 format");
 }
 bool valid(const Frame& x)const noexcept{for(size_t c=0;c<channels;++c)if(!bounded(x[c],-maxSample,maxSample))return false;return true;}
 size_t taps()const noexcept{return factor==1?1:2*halfBase*factor+1;}
};
struct Fir {
 std::array<double,maxTaps> h{};
 explicit Fir(const Format& f){
  if(f.factor==1){h[0]=1;return;}
  const size_t m=halfBase*f.factor;const double fc=.45/f.factor;double sum=0;
  for(size_t k=0;k<f.taps();++k){
   const double d=double(k)-double(m),p=std::numbers::pi*d/double(m);
   const double sinc=d==0?2*fc:std::sin(2*std::numbers::pi*fc*d)/(std::numbers::pi*d);
   h[k]=sinc*(.42+.5*std::cos(p)+.08*std::cos(2*p));sum+=h[k];
  }
  for(size_t k=0;k<f.taps();++k)h[k]/=sum;
 }
};
class Interpolator {
 Format f;Fir fir;
 std::array<Frame,2*halfBase+1> history{};
 std::array<double,4> phaseNorm{};std::array<std::array<double,2*halfBase+1>,4> weights{};std::array<size_t,4> counts{};size_t cursor=0;
public:
 Interpolator(double rate,size_t channels,Mode mode):f(rate,channels,mode),fir(f){
  for(unsigned p=0;p<f.factor;++p){double sum=0;for(size_t k=p;k<f.taps();k+=f.factor)sum+=fir.h[k];phaseNorm[p]=1/sum;for(size_t k=p;k<f.taps();k+=f.factor)weights[p][counts[p]++]=fir.h[k]*phaseNorm[p];}
 }
 unsigned factor()const noexcept{return f.factor;}
 double highRate()const noexcept{return f.rate*f.factor;}
 size_t latencyFrames()const noexcept{return f.factor==1?0:halfBase;}
 void reset()noexcept{history={};cursor=0;}
 // Caller supplies finite bounded input; only first factor() returned frames are valid.
 Subframes push(const Frame& x)noexcept{
  Subframes out{};
  if(f.factor==1){for(size_t c=0;c<f.channels;++c)out[0][c]=x[c];return out;}
  history[cursor]=x;
  for(unsigned p=0;p<f.factor;++p){
   // Prepared polyphase coefficients, same accumulation order. Mirror-free two
   // contiguous ring spans remove the wrap branch and channel loop per tap.
   size_t j=cursor,k=0;double l=0,r=0;
   const size_t first=std::min(counts[p],cursor+1);
   if(f.channels==2){
    for(;k<first;++k,--j){const double w=weights[p][k];l+=w*history[j][0];r+=w*history[j][1];}
    j=history.size()-1;for(;k<counts[p];++k,--j){const double w=weights[p][k];l+=w*history[j][0];r+=w*history[j][1];}
   }else{
    for(;k<first;++k,--j)l+=weights[p][k]*history[j][0];
    j=history.size()-1;for(;k<counts[p];++k,--j)l+=weights[p][k]*history[j][0];
   }
   out[p]={l,r};
  }
  if(++cursor==history.size())cursor=0;return out;
 }
};
class Oversampler {
 Format f;Interpolator up;Fir down;
 std::array<Frame,maxTaps> history{};
 std::array<Frame,2*halfBase> dryHistory{};
 size_t cursor=0,dryCursor=0;
public:
 Oversampler(double rate,size_t channels,Mode mode):f(rate,channels,mode),up(rate,channels,mode),down(f){}
 unsigned factor()const noexcept{return f.factor;}
 double highRate()const noexcept{return up.highRate();}
 size_t latencyFrames()const noexcept{return f.factor==1?0:2*halfBase;}
 size_t firTailFrames()const noexcept{return f.factor==1?0:4*halfBase;}
 void reset()noexcept{up.reset();history={};dryHistory={};cursor=dryCursor=0;}
 // Fn is a trusted prepared high-rate processor; input/output finite, output bounded
 // by the consumer's contract, noexcept and no allocation. Never accepts runtime code.
 // phase is 0..factor-1; parameter snapshots held or interpolated by consumer.
 template<class Fn>Frame processFrame(const Frame& x,double mix,Fn& fn)noexcept{
  static_assert(std::is_nothrow_invocable_r_v<Frame,Fn&,const Frame&,unsigned>);
  Frame dry{},wet{},out{};
  const auto phases=up.push(x);
  if(f.factor==1){wet=fn(phases[0],0);dry=x;}
  else{
   dry=dryHistory[dryCursor];dryHistory[dryCursor]=x;if(++dryCursor==dryHistory.size())dryCursor=0;
   for(unsigned p=0;p<f.factor;++p){
    history[cursor]=fn(phases[p],p);
    if(p==0){
     const size_t count=f.taps(),first=cursor+1;size_t j=cursor,k=0;double l=0,r=0;
     if(f.channels==2){
      for(;k<first;++k,--j){const double w=down.h[k];l+=w*history[j][0];r+=w*history[j][1];}
      j=count-1;for(;k<count;++k,--j){const double w=down.h[k];l+=w*history[j][0];r+=w*history[j][1];}
     }else{
      for(;k<first;++k,--j)l+=down.h[k]*history[j][0];
      j=count-1;for(;k<count;++k,--j)l+=down.h[k]*history[j][0];
     }
     wet={l,r};
    }
    if(++cursor==f.taps())cursor=0;
   }
  }
  for(size_t c=0;c<f.channels;++c)out[c]=mix==0?dry[c]:mix==1?wet[c]:dry[c]+mix*(wet[c]-dry[c]);
  return out;
 }
 // Bounded in-place block. Whole input and per-frame mix timeline validated
 // before any state or output changes. Empty mix means wet. No partial overlaps.
 template<class Fn>bool process(std::span<Frame> audio,std::span<const double> mix,Fn& fn)noexcept{
  if(audio.size()>maxFrames||(!mix.empty()&&mix.size()!=audio.size()))return false;
  if(!mix.empty()){const std::less<const void*> less;
   if(less(audio.data(),mix.data()+mix.size())&&less(mix.data(),audio.data()+audio.size()))return false;}
  for(const auto& x:audio)if(!f.valid(x))return false;
  for(double m:mix)if(!bounded(m,0,1))return false;
  for(size_t i=0;i<audio.size();++i)audio[i]=processFrame(audio[i],mix.empty()?1:mix[i],fn);
  return true;
 }
};
}
