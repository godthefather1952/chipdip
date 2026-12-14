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

namespace chipdip::convolution {
using Frame=std::array<double,2>;
constexpr size_t partition=512,fftSize=2*partition,maxTaps=131072;
constexpr uint32_t minRate=8000,maxRate=768000;
inline bool rateValid(uint32_t r)noexcept{return r>=minRate&&r<=maxRate;}
inline bool bounded(double x,double limit)noexcept{return std::isfinite(x)&&std::abs(x)<=limit;}
// This boundary receives decoded, authorized PCM from the future asset owner.
// It performs no filesystem access and makes no claim to establish rights.
class PreparedIR {
 uint32_t rate_;size_t channels_;std::array<std::vector<double>,2> taps_;
 static double sinc(double x)noexcept{return std::abs(x)<1e-14?1:std::sin(std::numbers::pi*x)/(std::numbers::pi*x);}
public:
 PreparedIR(uint32_t source,uint32_t target,std::span<const double> left,std::span<const double> right={}):rate_(target),channels_(right.empty()?1:2){
  if(!rateValid(source)||!rateValid(target)||left.empty()||left.size()>maxTaps||left.size()>2ull*source||(!right.empty()&&right.size()!=left.size()))throw std::invalid_argument("IR dimensions");
  const size_t count=static_cast<size_t>((uint64_t(left.size())*target+source-1)/source);
  if(count==0||count>maxTaps||count>2ull*target)throw std::invalid_argument("resampled IR cap");
  for(auto s:{left,right})for(double x:s)if(!bounded(x,1))throw std::invalid_argument("invalid IR sample");
  const double ratio=double(source)/target,cutoff=std::min(1.,1/ratio),radius=32/cutoff;
  for(size_t c=0;c<channels_;++c){auto src=c?right:left;auto& dst=taps_[c];dst.resize(count);
   if(source==target)std::copy(src.begin(),src.end(),dst.begin());
   else for(size_t n=0;n<count;++n){const double center=n*ratio;const auto lo=std::max<int64_t>(0,static_cast<int64_t>(std::ceil(center-radius))),hi=std::min<int64_t>(src.size()-1,static_cast<int64_t>(std::floor(center+radius)));double v=0;
    for(auto j=lo;j<=hi;++j){const double d=center-j;v+=src[static_cast<size_t>(j)]*cutoff*sinc(cutoff*d)*(.5+.5*std::cos(std::numbers::pi*d/radius));}dst[n]=v*ratio;
   }
   double l1=0;for(double v:dst){if(!bounded(v,128))throw std::invalid_argument("resampled IR sample");l1+=std::abs(v);}if(l1>1024)throw std::invalid_argument("IR gain cap");
  }
 }
 uint32_t rate()const noexcept{return rate_;}size_t channels()const noexcept{return channels_;}size_t frames()const noexcept{return taps_[0].size();}
 std::span<const double> taps(size_t c)const{if(c>=channels_)throw std::out_of_range("IR channel");return taps_[c];}
};
using Complex=std::complex<double>;
using Spectrum=std::array<Complex,fftSize>;
// PCM and prepared IR are finite and bounded before reaching the FFT.
// Avoid generic complex multiplication's nonfinite recovery path in hot loops.
inline Complex finiteProduct(const Complex& a,const Complex& b)noexcept{
 const double ar=a.real(),ai=a.imag(),br=b.real(),bi=b.imag();
 return {ar*br-ai*bi,ar*bi+ai*br};
}
class FFT {
 std::array<size_t,fftSize> reverse{};std::array<Complex,fftSize/2> roots{};
public:
 FFT(){for(size_t i=0;i<fftSize;++i){size_t v=i,b=0;for(size_t n=fftSize;n>1;n>>=1){b=(b<<1)|(v&1);v>>=1;}reverse[i]=b;}for(size_t i=0;i<roots.size();++i){double angle=-2*std::numbers::pi*i/fftSize;roots[i]={std::cos(angle),std::sin(angle)};}}
 // Pack two consecutive real samples into a half-length complex transform.
 // Only the unique real-signal bins are stored/used; original storage accounting,
 // partition latency and accumulation order remain unchanged.
 using Packed=std::array<Complex,partition>;
 template<bool Inverse>void halfTransform(Packed& a)const noexcept{
  for(size_t i=0;i<partition;++i){const auto j=reverse[i]>>1;if(i<j)std::swap(a[i],a[j]);}
  for(size_t len=2;len<=partition;len*=2)for(size_t i=0;i<partition;i+=len)for(size_t j=0;j<len/2;++j){
   const auto w=roots[j*(fftSize/len)],u=a[i+j],v=finiteProduct(a[i+j+len/2],Inverse?std::conj(w):w);
   a[i+j]=u+v;a[i+j+len/2]=u-v;
  }
  if constexpr(Inverse)for(auto& v:a)v*=1./double(partition);
 }
 void forwardReal(Spectrum& a)const noexcept{
  Packed z{};for(size_t i=0;i<partition;++i)z[i]={a[2*i].real(),a[2*i+1].real()};
  halfTransform<false>(z);
  for(size_t k=0;k<=partition;++k){
   const auto p=z[k%partition],q=std::conj(z[(partition-k)%partition]);
   const auto w=k==partition?Complex{-1,0}:roots[k];
   const auto d=finiteProduct(w,p-q);
   a[k]=.5*(p+q)+Complex{.5*d.imag(),-.5*d.real()};
  }
  a[0]={a[0].real(),0};a[partition]={a[partition].real(),0};
 }
 void inverseReal(Spectrum& a)const noexcept{
  Packed z{};
  for(size_t k=0;k<partition;++k){
   const auto p=a[k],q=std::conj(a[partition-k]),d=finiteProduct(std::conj(roots[k]),p-q);
   z[k]=.5*(p+q)+Complex{-.5*d.imag(),.5*d.real()};
  }
  halfTransform<true>(z);
  for(size_t i=0;i<partition;++i){a[2*i]={z[i].real(),0};a[2*i+1]={z[i].imag(),0};}
 }
};
struct Event{size_t offset;double mix;bool immediate=false;};
class Processor {
 struct Channel{std::vector<Spectrum> filters,history;Spectrum work{},sum{};std::array<double,partition> input{},output{},overlap{};};
 size_t channels_,taps_,parts,pos=0,head=0,steps,left=0;double current,target,delta=0;FFT fft;std::array<Channel,2> ch;
 void block(Channel& c)noexcept{
  c.work.fill({});for(size_t i=0;i<partition;++i)c.work[i]=c.input[i];fft.forwardReal(c.work);c.history[head]=c.work;c.sum.fill({});
  // Real PCM has conjugate-symmetric spectra: accumulate only unique bins.
  // Retain the original FFT, per-bin accumulation order, storage cap and delay.
  for(size_t k=0;k<parts;++k){const auto& x=c.history[(head+parts-k)%parts];const auto& h=c.filters[k];for(size_t j=0;j<=partition;++j)c.sum[j]+=finiteProduct(x[j],h[j]);}
  c.sum[0]={c.sum[0].real(),0};c.sum[partition]={c.sum[partition].real(),0};
  fft.inverseReal(c.sum);for(size_t i=0;i<partition;++i){c.output[i]=c.sum[i].real()+c.overlap[i];c.overlap[i]=c.sum[i+partition].real();}
 }
public:
 static constexpr size_t maxBlock=8192,maxEvents=4096;
 Processor(const PreparedIR& ir,size_t channels,double mix=1):channels_(channels),taps_(ir.frames()),parts((taps_+partition-1)/partition),steps(std::max<size_t>(1,std::lround(ir.rate()*.005))),current(mix),target(mix){
  if(channels<1||channels>2||(channels==1&&ir.channels()!=1)||!std::isfinite(mix)||mix<0||mix>1)throw std::invalid_argument("convolution configuration");
  for(size_t c=0;c<channels_;++c){auto& q=ch[c];q.filters.resize(parts);q.history.resize(parts);auto t=ir.taps(ir.channels()==1?0:c);for(size_t k=0;k<parts;++k){auto& h=q.filters[k];h.fill({});for(size_t i=0;i<partition&&k*partition+i<t.size();++i)h[i]=t[k*partition+i];fft.forwardReal(h);}}
 }
 size_t latencyFrames()const noexcept{return partition;}size_t tailFrames()const noexcept{return taps_-1;}size_t spectrumBytes()const noexcept{return 2*channels_*parts*sizeof(Spectrum);}
 double targetMix()const noexcept{return target;}
 void reset()noexcept{pos=head=left=0;current=target;delta=0;for(size_t c=0;c<channels_;++c){auto& q=ch[c];for(auto& x:q.history)x.fill({});q.input.fill(0);q.output.fill(0);q.overlap.fill(0);}}
 bool process(std::span<Frame> audio,std::span<const Event> events={},std::span<const bool> bypass={})noexcept{
  if(audio.size()>maxBlock||events.size()>maxEvents||(!bypass.empty()&&bypass.size()!=audio.size()))return false;
  const std::less<const void*> less;auto overlaps=[&](auto a,auto b){return !a.empty()&&!b.empty()&&less(a.data(),b.data()+b.size())&&less(b.data(),a.data()+a.size());};
  if(overlaps(audio,events)||overlaps(audio,bypass))return false;
  size_t prior=0;for(const auto& e:events){if(e.offset>=audio.size()||e.offset<prior||!std::isfinite(e.mix)||e.mix<0||e.mix>1)return false;prior=e.offset;}
  for(const auto& f:audio)for(size_t c=0;c<channels_;++c)if(!bounded(f[c],16))return false;
  size_t at=0;for(size_t i=0;i<audio.size();++i){while(at<events.size()&&events[at].offset==i){const auto& e=events[at++];target=e.mix;left=e.immediate||target==current?0:steps;delta=left?(target-current)/left:0;if(!left)current=target;}
   if(left){if(--left)current+=delta;else current=target;}
   for(size_t c=0;c<channels_;++c){auto& q=ch[c];const double dry=q.input[pos],wet=q.output[pos];q.input[pos]=audio[i][c];audio[i][c]=(!bypass.empty()&&bypass[i])||current==0?dry:current==1?wet:dry+(wet-dry)*current;}
   if(++pos==partition){for(size_t c=0;c<channels_;++c)block(ch[c]);head=(head+1)%parts;pos=0;}
  }return true;
 }
};
}
