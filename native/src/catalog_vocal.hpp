#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <complex>
#include <cstdint>
#include <functional>
#include <numbers>
#include <span>
#include <stdexcept>
#include <vector>
namespace chipdip::vocal {
using Frame=std::array<double,2>;
inline uint32_t rateCheck(uint32_t r){if(r<44100||r>768000)throw std::invalid_argument("vocal rate");return r;}
inline bool bound(double x,double lo,double hi)noexcept{return std::isfinite(x)&&x>=lo&&x<=hi;}
struct Settings{double intervalA=7,intervalB=-5,levelA=.5,levelB=.5,delayA=15,delayB=25,detune=8,width=1,formant=1,mix=.5;bool operator==(const Settings&)const=default;};
inline bool valid(Settings s)noexcept{return bound(s.intervalA,-12,12)&&bound(s.intervalB,-12,12)&&bound(s.levelA,0,1)&&bound(s.levelB,0,1)&&bound(s.delayA,0,40)&&bound(s.delayB,0,40)&&bound(s.detune,0,25)&&bound(s.width,0,1)&&bound(s.formant,.75,1.5)&&bound(s.mix,0,1);}
inline Settings interpolate(Settings a,Settings b,double t)noexcept{auto f=[&](double x,double y){return x+(y-x)*t;};return {f(a.intervalA,b.intervalA),f(a.intervalB,b.intervalB),f(a.levelA,b.levelA),f(a.levelB,b.levelB),f(a.delayA,b.delayA),f(a.delayB,b.delayB),f(a.detune,b.detune),f(a.width,b.width),f(a.formant,b.formant),f(a.mix,b.mix)};}
struct Event{size_t offset;Settings target;};
// Fixed capacity, prepared on control thread. Reads may include current input.
class History{std::vector<Frame> data;size_t at=0;public:explicit History(size_t n):data(n+2){}void reset()noexcept{std::fill(data.begin(),data.end(),Frame{});at=0;}
 void write(Frame x)noexcept{data[at]=x;}Frame read(double delay)const noexcept{const auto d=static_cast<size_t>(std::floor(delay)),i=(at+data.size()-d)%data.size(),j=(i+data.size()-1)%data.size();const double f=delay-d;return {data[i][0]+f*(data[j][0]-data[i][0]),data[i][1]+f*(data[j][1]-data[i][1])};}void advance()noexcept{if(++at==data.size())at=0;}};
// Only a composition adapter: instantiate with D11 Detector and Voice after ABI approval.
// No pitch detection or pitch-shifting implementation here.
template<class Detector,class Voice>class Ensemble{
 uint32_t rate;size_t channels;bool doubler;Detector detector;Voice a,b;History dry,ha,hb;
public:
 Ensemble(uint32_t r,size_t c,bool d):rate(rateCheck(r)),channels(c),doubler(d),detector(r),a(r),b(r),dry(a.latencyFrames()),ha(static_cast<size_t>(std::ceil(r*.040))),hb(static_cast<size_t>(std::ceil(r*.040))){if(c<1||c>2)throw std::invalid_argument("vocal channels");}
 size_t latencyFrames()const noexcept{return a.latencyFrames();}size_t tailFrames()const noexcept{return a.tailFrames()+(doubler?static_cast<size_t>(std::ceil(rate*.040))+2:0);}
 void reset()noexcept{detector.reset();a.reset();b.reset();dry.reset();ha.reset();hb.reset();}
 Frame tick(Frame x,Settings s,bool bypass)noexcept{
  const double mono=channels==1?x[0]:.5*(x[0]+x[1]);const auto e=detector.push(mono);dry.write(x);const auto d=dry.read(double(latencyFrames()));dry.advance();
  const Frame in=doubler?Frame{mono,mono}:x;const double ia=doubler?-s.detune/100:s.intervalA,ib=doubler?s.detune/100:s.intervalB;
  const auto va=a.tick(in,e,std::exp2(ia/12),1),vb=b.tick(in,e,std::exp2(ib/12),1);Frame wet{};
  if(doubler){ha.write(va);hb.write(vb);const double u=ha.read(rate*s.delayA*.001)[0],v=hb.read(rate*s.delayB*.001)[0];ha.advance();hb.advance();const double m=.5*(u+v),side=.5*s.width*(u-v);wet={m+side,m-side};if(channels==1)wet={m,m};}
  else{const double norm=std::max(1.,s.levelA+s.levelB);for(size_t c=0;c<2;++c)wet[c]=(s.levelA*va[c]+s.levelB*vb[c])/norm;}
  if(bypass||s.mix==0)return d;for(size_t c=0;c<2;++c)wet[c]=s.mix==1?wet[c]:d[c]+s.mix*(wet[c]-d[c]);return wet;
 }
};
// Local spectral analysis transform; variable length required to keep physical
// window duration stable. Not a replacement for D10's convolution FFT API.
class Formant{
 using C=std::complex<double>;uint32_t rate;size_t n,hop,at=0,until=0,half,bw;
 std::vector<size_t> reverse;std::vector<C> roots,work;std::vector<double> window,power,envelope,prefix;
 std::array<std::vector<double>,2> history,ola;size_t channels;
 static size_t length(uint32_t r){size_t v=1;while(v<rateCheck(r)*.040)v*=2;return v;}
 void fft(bool inverse)noexcept{for(size_t i=0;i<n;++i)if(i<reverse[i])std::swap(work[i],work[reverse[i]]);for(size_t len=2;len<=n;len*=2)for(size_t i=0;i<n;i+=len)for(size_t j=0;j<len/2;++j){const auto w=roots[j*(n/len)],u=work[i+j],v=work[i+j+len/2]*(inverse?std::conj(w):w);work[i+j]=u+v;work[i+j+len/2]=u-v;}if(inverse)for(auto& v:work)v/=double(n);}
 void frame(size_t c,double ratio)noexcept{
  for(size_t i=0;i<n;++i)work[i]=history[c][(at+i)%n]*window[i];fft(false);
  prefix[0]=0;for(size_t k=0;k<=half;++k){power[k]=std::norm(work[k]);prefix[k+1]=prefix[k]+power[k];}
  double peak=0;for(size_t k=0;k<=half;++k){const auto lo=k>bw?k-bw:0,hi=std::min(half,k+bw);envelope[k]=(prefix[hi+1]-prefix[lo])/double(hi-lo+1);peak=std::max(peak,envelope[k]);}
  const double floor=std::max(1e-30,peak*1e-6);
  for(size_t k=0;k<=half;++k){const double f=double(k)/ratio;const auto i=static_cast<size_t>(std::min(double(half),f));const double target=i==half?envelope[half]:envelope[i]+(f-i)*(envelope[i+1]-envelope[i]);const double gain=std::clamp(std::sqrt((target+floor)/(envelope[k]+floor)),.25,4.);work[k]*=gain;if(k&&k<half)work[n-k]*=gain;}
  fft(true);for(size_t i=0;i<n;++i)ola[c][(at+i)%n]+=work[i].real()*window[i]*(2./3.);
 }
public:
 Formant(uint32_t r,size_t c):rate(rateCheck(r)),n(length(r)),hop(n/4),half(n/2),bw(std::max<size_t>(1,std::lround(180.*n/r))),reverse(n),roots(half),work(n),window(n),power(half+1),envelope(half+1),prefix(half+2),channels(c){if(c<1||c>2)throw std::invalid_argument("formant channels");for(size_t i=0;i<n;++i){size_t v=i,b=0;for(size_t j=n;j>1;j>>=1){b=(b<<1)|(v&1);v>>=1;}reverse[i]=b;window[i]=.5-.5*std::cos(2*std::numbers::pi*i/n);}for(size_t i=0;i<half;++i){const double p=-2*std::numbers::pi*i/n;roots[i]={std::cos(p),std::sin(p)};}for(size_t j=0;j<c;++j){history[j].resize(n);ola[j].resize(n);}}
 size_t latencyFrames()const noexcept{return n;}size_t tailFrames()const noexcept{return n-1;}
 void reset()noexcept{at=until=0;for(auto& x:history)std::fill(x.begin(),x.end(),0.);for(auto& x:ola)std::fill(x.begin(),x.end(),0.);}
 Frame tick(Frame x,Settings s,bool bypass)noexcept{Frame y=x;for(size_t c=0;c<channels;++c){const double d=history[c][at],w=ola[c][at];history[c][at]=x[c];ola[c][at]=0;y[c]=bypass||s.mix==0?d:s.mix==1?w:d+s.mix*(w-d);}if(++at==n)at=0;if(++until==hop){until=0;for(size_t c=0;c<channels;++c)frame(c,s.formant);}return y;}
};
// Validated local block adapter. No registry or host ABI allocation.
template<class Kernel>class Processor{uint32_t rate;size_t channels,steps,left=0;Settings current,start,target;Kernel kernel;
public:
 template<class... Args>Processor(uint32_t r,size_t c,Settings s,Args... args):rate(rateCheck(r)),channels(c),steps(std::lround(r*.005)),current(s),start(s),target(s),kernel(r,c,args...){if(c<1||c>2||!valid(s))throw std::invalid_argument("vocal settings");}
 size_t latencyFrames()const noexcept{return kernel.latencyFrames();}size_t tailFrames()const noexcept{return kernel.tailFrames();}Settings settings()const noexcept{return target;}
 void reset()noexcept{current=start=target;left=0;kernel.reset();}
 bool process(std::span<Frame> audio,std::span<const Event> events={},std::span<const bool> bypass={})noexcept{
  if(audio.size()>8192||events.size()>4096||(!bypass.empty()&&bypass.size()!=audio.size()))return false;const std::less<const void*> less;auto overlaps=[&](auto a,auto b){return !a.empty()&&!b.empty()&&less(a.data(),b.data()+b.size())&&less(b.data(),a.data()+a.size());};if(overlaps(audio,events)||overlaps(audio,bypass))return false;
  size_t prior=0;for(auto e:events){if(e.offset>=audio.size()||e.offset<prior||!valid(e.target))return false;prior=e.offset;}for(auto f:audio)for(size_t c=0;c<channels;++c)if(!bound(f[c],-16,16))return false;
  size_t j=0;for(size_t i=0;i<audio.size();++i){while(j<events.size()&&events[j].offset==i){start=current;target=events[j++].target;left=steps;}if(left){current=interpolate(start,target,double(steps-left+1)/steps);if(!--left)current=target;}auto x=audio[i];if(channels==1)x[1]=0;auto y=kernel.tick(x,current,!bypass.empty()&&bypass[i]);for(size_t c=0;c<channels;++c)audio[i][c]=y[c];}return true;
 }
};
}
