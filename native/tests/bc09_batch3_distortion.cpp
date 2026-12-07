// BC09-03 distortion golden tests. The oracle below is written from the documented
// transfer equations (packages/project-engine/BC09-03.md) using different
// formulations from production (exp-based tanh, atan2, floor-based rounding,
// index-based sample-and-hold); it never calls chipdip::Stage.
#include "block_chain.hpp"
#include <array>
#include <cmath>
#include <iostream>
#include <limits>
#include <string_view>
#include <vector>
using namespace chipdip::v2;
namespace{
constexpr double pi=3.1415926535897932384626433832795;
struct Fixture{const char* name;double value,other;bool odd;};
constexpr std::array<Fixture,8> fixtures{{
 {"soft_clipper",-6,-18,true},{"hard_clipper",-6,-1,true},{"overdrive",12,30,false},{"tube_saturation",6,20,false},
 {"tape_saturation",6,18,true},{"waveshaper",.5,.9,true},{"bitcrusher",8,3.5,true},{"sample_rate_reducer",8000,0,false}
}};
double tanhExp(double y){if(y>20)return 1;if(y<-20)return -1;const double e=std::exp(2*y);return (e-1)/(e+1);}
double dB(double v){return std::pow(10.,v/20.);}
// Memoryless transfer f(x) for every kind except the sample-and-hold reducer.
double transfer(std::string_view k,double v,double x){
 if(k=="soft_clipper"){const double c=dB(v);return c*tanhExp(x/c);}
 if(k=="hard_clipper"){const double c=dB(v);return x>c?c:(x<-c?-c:x);}
 const double u=dB(v)*x;
 if(k=="overdrive")return u<0?tanhExp(1.5*u)*(2./3.):tanhExp(u);
 if(k=="tube_saturation")return u<0?tanhExp(u*(1-u/4)):tanhExp(u);
 if(k=="tape_saturation")return std::atan2(pi*u/2,1.)*2/pi;
 if(k=="waveshaper"){const double s=2*v/(1-v);return x*(1+s)/(1+s*std::fabs(x));}
 if(k=="bitcrusher"){const double step=std::pow(2.,1-v),m=std::floor(std::fabs(x)/step+.5)*step;return x<0?-m:m;}
 throw std::runtime_error("unknown distortion fixture");
}
// Deterministic stimulus: amplitude sweep beyond full scale, DC, silence, multitone.
double stimulus(size_t i,size_t ch,double sr){
 const double t=double(i)/sr;const size_t seg=static_cast<size_t>(t/.025)%5;const double local=std::fmod(t,.025)/.025;
 switch(seg){
  case 0:return (ch?-1.:1.)*1.4*local*std::sin(2*pi*(ch?331.:220.)*t);
  case 1:return ch?-.4:.7;
  case 2:return 0;
  case 3:return .5*std::sin(2*pi*220*t+ch)+.4*std::sin(2*pi*1330*t);
  default:return (ch?.03:-.02)*std::sin(2*pi*97*t);
 }
}
std::vector<double> reference(const Fixture& f,double sr,double v,double mix,size_t ch,size_t n){
 std::vector<double> out(n);const std::string_view k=f.name;
 if(k=="sample_rate_reducer"){
  // Exact integer latch schedule: frame i latches when floor((i+1)*hz/sr) increments.
  const uint64_t hz=static_cast<uint64_t>(std::min(sr,std::nearbyint(v))),rate=static_cast<uint64_t>(sr);double held=0;
  for(size_t i=0;i<n;++i){if((i+1)*hz/rate>i*hz/rate)held=stimulus(i,ch,sr);const double x=stimulus(i,ch,sr);out[i]=x+(held-x)*mix;}
  return out;
 }
 for(size_t i=0;i<n;++i){const double x=stimulus(i,ch,sr),y=transfer(k,v,x);out[i]=x+(y-x)*mix;}
 return out;
}
struct Mismatch{};
void compare(const Fixture& f,double actual,double expected,double sr,double v,double mix,size_t i,size_t ch,double& peak){
 const double e=std::fabs(actual-expected);peak=std::max(peak,e);
 if(!std::isfinite(actual)||e>1e-9){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<f.name<<" rate="<<sr<<" value="<<v<<" mix="<<mix<<" frame="<<i<<" channel="<<ch<<" actual="<<actual<<" expected="<<expected<<"\n";throw Mismatch{};}
}
void golden(const Fixture& f,double sr,double v,double mix,double& peak){
 const ModuleConfig cfg{f.name,v,mix};const size_t total=static_cast<size_t>(sr*.13);
 for(size_t channels:{1u,2u}){
  BlockChain chain(std::span(&cfg,1),channels,sr);
  std::array<std::vector<double>,2> ref{reference(f,sr,v,mix,0,total),reference(f,sr,v,mix,1,total)};
  std::array<double,257> l{},r{};std::array<double*,2> ptr{l.data(),r.data()};
  for(size_t at=0;at<total;){
   const auto n=std::min<size_t>(at%2?113:257,total-at);
   for(size_t i=0;i<n;++i){l[i]=stimulus(at+i,0,sr);r[i]=stimulus(at+i,1,sr);}
   if(!chain.process(std::span(ptr.data(),channels),n))throw std::runtime_error("processing failed");
   for(size_t i=0;i<n;++i){compare(f,l[i],ref[0][at+i],sr,v,mix,at+i,0,peak);if(channels==2)compare(f,r[i],ref[1][at+i],sr,v,mix,at+i,1,peak);}
   at+=n;
  }
 }
}
// Properties independent of the oracle: silence, symmetry, bounds, held values.
void properties(const Fixture& f,double sr){
 const std::string_view k=f.name;
 for(double v:{f.value,f.other}){
  if(k=="sample_rate_reducer")continue;
  for(double x:{0.,1e-9,.01,.25,.7,1.,1.4,3.}){
   const ModuleConfig cfg{f.name,v,1};BlockChain a(std::span(&cfg,1),1,sr),b(std::span(&cfg,1),1,sr);
   double px=x,nx=-x;std::array<double*,1> pa{&px},pb{&nx};
   if(!a.process(pa,1)||!b.process(pb,1))throw std::runtime_error("property processing failed");
   if(x==0&&px!=0)throw std::runtime_error("silence not preserved");
   if(f.odd&&px!=-nx)throw std::runtime_error("odd symmetry violated");
   if(!f.odd&&x>=.25&&x<=1&&std::fabs(px+nx)==0)throw std::runtime_error("expected asymmetric transfer");
   if(k=="hard_clipper"&&std::fabs(px)>dB(v))throw std::runtime_error("hard clip bound exceeded");
   if((k=="soft_clipper")&&std::fabs(px)>=dB(v)+1e-15)throw std::runtime_error("soft clip bound exceeded");
   if((k=="overdrive"||k=="tube_saturation"||k=="tape_saturation")&&std::fabs(px)>1)throw std::runtime_error("saturation bound exceeded");
  }
 }
 if(k=="sample_rate_reducer"){
  // Non-dyadic ratio: every output must equal an earlier input and latches occur ~f/sr per frame.
  const ModuleConfig cfg{f.name,7000,1};BlockChain c(std::span(&cfg,1),1,sr);std::vector<double> x(4096),y;
  for(size_t i=0;i<x.size();++i)x[i]=std::sin(i*.37)+1e-3*i;y=x;std::array<double*,1> p{y.data()};
  if(!c.process(p,y.size()))throw std::runtime_error("hold processing failed");size_t changes=0;
  for(size_t i=0;i<y.size();++i){bool found=y[i]==0&&i<size_t(sr/7000)+1;for(size_t j=0;j<=i&&!found;++j)found=y[i]==x[j];if(!found)throw std::runtime_error("held value not from input history");if(i&&y[i]!=y[i-1])++changes;}
  const double expect=y.size()*std::min(1.,7000/sr);if(std::fabs(changes-expect)>2)throw std::runtime_error("hold rate mismatch");
 }
}
void partition(const Fixture& f,double rate){
 const double other=f.other==0?24000:f.other;
 ModuleConfig cfg{f.name,f.value,.4};BlockChain a(std::span(&cfg,1),2,rate),b(std::span(&cfg,1),2,rate);
 std::array<double,1024> l{},r{},x{},y{};for(size_t i=0;i<l.size();++i){l[i]=1.2*std::sin(i*.15);r[i]=.6*std::cos(i*.09);}x=l;y=r;
 std::array<double*,2> p{l.data(),r.data()},q{x.data(),y.data()};
 std::vector<Event> events{{17,0,Parameter::value,other},{127,0,Parameter::mix,.8},{511,0,Parameter::value,f.value,true}};
 if(!a.process(p,1024,events))throw std::runtime_error("automation failed");
 size_t next=0;for(size_t at=0;at<1024;){const size_t n=std::min<size_t>(73,1024-at);std::array<Event,4> shifted{};size_t count=0;
  while(next<events.size()&&events[next].offset<at+n){shifted[count]=events[next++];shifted[count++].offset-=at;}
  q={x.data()+at,y.data()+at};if(!b.process(q,n,std::span(shifted.data(),count)))throw std::runtime_error("partition failed");at+=n;
 }
 for(size_t i=0;i<1024;++i)if(!std::isfinite(l[i])||!std::isfinite(r[i])||l[i]!=x[i]||r[i]!=y[i])throw std::runtime_error("automation partition mismatch");
 // Reset must match a freshly constructed instance holding the post-automation parameters.
 ModuleConfig after{f.name,f.value,.8};BlockChain fresh(std::span(&after,1),2,rate);
 a.reset();std::array<double,1024> fl{},fr{};for(size_t i=0;i<1024;++i){l[i]=fl[i]=.9*std::sin(i*.05);r[i]=fr[i]=-.5+.3*std::cos(i*.11);}
 p={l.data(),r.data()};std::array<double*,2> pf{fl.data(),fr.data()};
 if(!a.process(p,1024)||!fresh.process(pf,1024)||l!=fl||r!=fr)throw std::runtime_error("reset differs from fresh instance");
 // Rejected events must leave audio and all history (incl. held samples) identical to an untouched control.
 std::array<double,1024> cl{},cr{};auto feed=[&](size_t k){for(size_t i=0;i<1024;++i){l[i]=cl[i]=1.1*std::sin((i+k)*.071);r[i]=cr[i]=.4*std::sin((i+k)*.023);}};
 std::array<double*,2> pc{cl.data(),cr.data()};
 BlockChain probe(std::span(&after,1),2,rate),twin(std::span(&after,1),2,rate);feed(0);p={l.data(),r.data()};pc={cl.data(),cr.data()};
 if(!probe.process(p,1024)||!twin.process(pc,1024)||l!=cl)throw std::runtime_error("twin divergence");
 for(const Event bad:{Event{0,0,Parameter::mix,std::numeric_limits<double>::quiet_NaN()},Event{0,0,Parameter::value,1e9},Event{900,0,Parameter::value,-1e9}}){
  feed(1024);const auto before=l;if(probe.process(p,1024,std::span(&bad,1))||l!=before)throw std::runtime_error("rejected event changed audio");
 }
 for(size_t k:{2048u,3072u}){feed(k);if(!probe.process(p,1024)||!twin.process(pc,1024)||l!=cl||r!=cr)throw std::runtime_error("rejected event mutated history");}
 ModuleConfig invalid{f.name,1e9,1};bool threw=false;try{BlockChain c(std::span(&invalid,1),2,rate);}catch(const std::invalid_argument&){threw=true;}
 if(!threw)throw std::runtime_error("out-of-range configuration accepted");
}
std::vector<double> values(const Fixture& f,double sr){
 if(std::string_view(f.name)!="sample_rate_reducer")return {f.value,f.other};
 // Whole-Hz dyadic hold ratios keep the index oracle exact; 48 kHz at 44.1 kHz checks the r=1 identity cap.
 // Includes the 8 kHz default and non-dyadic rates; integer accumulation keeps them exact.
 if(sr==44100)return {8000,11025,7001,48000};if(sr==384000)return {24000,8000};return {sr/8,7001,8000};
}
}
int main(int argc,char** argv){try{
 if(argc!=2)throw std::runtime_error("one module fixture required");
 const auto f=std::find_if(fixtures.begin(),fixtures.end(),[&](auto x){return std::string_view(x.name)==argv[1];});
 if(f==fixtures.end())throw std::runtime_error("unknown fixture");
 double peak=0;
 for(double sr:{44100.,48000.,96000.,384000.}){
  for(double v:values(*f,sr))for(double mix:{1.,.25,0.})golden(*f,sr,v,mix,peak);
  properties(*f,sr);partition(*f,sr);
 }
 std::cout<<"PASS BC09-03 "<<f->name<<" independent golden + properties + automation partition/reset; peak error "<<peak<<"\n";return 0;
 }catch(const Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
