// BC09-04 modulation golden tests. The oracle evaluates the documented equations
// (packages/project-engine/BC09-04.md) over whole arrays with closed-form LFO phase
// 2*pi*f*n/fs and absolute-index interpolation; it never calls chipdip::Stage.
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
struct Fixture{const char* name;double value,other;};
constexpr std::array<Fixture,8> fixtures{{
 {"vibrato",5,.7},{"flanger",.3,3},{"phaser",.5,4},{"ring_modulator",440,1900},
 {"auto_filter",1,7},{"harmonic_tremolo",3,.3},{"auto_pan",1,9},{"stereo_tremolo",4,17}
}};
double stimulus(size_t i,size_t ch,double sr){
 const double t=double(i)/sr;const size_t seg=static_cast<size_t>(t/.03)%4;
 switch(seg){
  case 0:return .4*std::sin(2*pi*(ch?330.:220.)*t)+.2*std::sin(2*pi*1760*t+ch);
  case 1:return ch?-.3:.45;
  case 2:return 0;
  default:return (ch?-.6:.6)*std::sin(2*pi*97*t)*std::sin(2*pi*5*t);
 }
}
using Signal=std::vector<double>;
double lfo(double f,double sr,size_t n){return std::sin(std::fmod(2*pi*f*double(n)/sr,2*pi));}
double at(const Signal& s,long long i){return i<0?0:s[static_cast<size_t>(i)];}
double interp(const Signal& s,double p){const double i0=std::floor(p),fr=p-i0;return at(s,(long long)i0)*(1-fr)+at(s,(long long)i0+1)*fr;}
// Wet output of one channel (ch) in a layout with `channels` channels.
Signal wet(std::string_view k,double f,double sr,const Signal& x,size_t ch,size_t channels){
 const size_t n=x.size();Signal y(n);
 if(k=="vibrato"){for(size_t i=0;i<n;++i)y[i]=interp(x,double(i)-sr*(.005+.003*lfo(f,sr,i)));return y;}
 if(k=="flanger"){Signal w(n);for(size_t i=0;i<n;++i){const double d=interp(w,double(i)-sr*(.00275+.00225*lfo(f,sr,i)));w[i]=x[i]+d/2;y[i]=(x[i]+d)/2;}return y;}
 if(k=="phaser"){std::array<double,4> px{},py{};for(size_t i=0;i<n;++i){const double t=std::tan(pi*1000*std::pow(2.,1.5*lfo(f,sr,i))/sr),a=(t-1)/(t+1);double u=x[i];
   for(size_t s=0;s<4;++s){const double v=a*(u-py[s])+px[s];px[s]=u;py[s]=v;u=v;}y[i]=(x[i]+u)/2;}return y;}
 if(k=="ring_modulator"){for(size_t i=0;i<n;++i)y[i]=x[i]*lfo(f,sr,i);return y;}
 if(k=="auto_filter"){double lp=0;for(size_t i=0;i<n;++i){const double c=1-std::exp(-2*pi*1000*std::pow(2.,2*lfo(f,sr,i))/sr);lp=(1-c)*lp+c*x[i];y[i]=lp;}return y;}
 if(k=="harmonic_tremolo"){const double c=1-std::exp(-2*pi*800/sr);double lp=0;for(size_t i=0;i<n;++i){lp=(1-c)*lp+c*x[i];const double s=lfo(f,sr,i);y[i]=lp*(3+s)/4+(x[i]-lp)*(3-s)/4;}return y;}
 if(k=="auto_pan"){for(size_t i=0;i<n;++i){if(channels==1){y[i]=x[i];continue;}const double th=pi/4*(1+lfo(f,sr,i));y[i]=x[i]*std::sqrt(2.)*(ch?std::sin(th):std::cos(th));}return y;}
 if(k=="stereo_tremolo"){for(size_t i=0;i<n;++i){const double s=lfo(f,sr,i);y[i]=x[i]*(ch?(3-s)/4:(3+s)/4);}return y;}
 throw std::runtime_error("unknown modulation fixture");
}
struct Mismatch{};
// Long runs accumulate production phase rounding (~n*ulp); 1e-8 still rejects every numerical mutant.
thread_local double tolerance=1e-9;
void compare(const Fixture& f,double actual,double expected,double sr,double v,double mix,size_t i,size_t ch,double& peak){
 const double e=std::fabs(actual-expected);peak=std::max(peak,e);
 if(!std::isfinite(actual)||e>tolerance){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<f.name<<" rate="<<sr<<" value="<<v<<" mix="<<mix<<" frame="<<i<<" channel="<<ch<<" actual="<<actual<<" expected="<<expected<<" error="<<e<<"\n";throw Mismatch{};}
}
void golden(const Fixture& f,double sr,double v,double mix,double& peak,double seconds=.13,bool monoToo=true){
 const ModuleConfig cfg{f.name,v,mix};const size_t total=static_cast<size_t>(sr*seconds);
 for(size_t channels:{1u,2u}){if(channels==1&&!monoToo)continue;
  BlockChain chain(std::span(&cfg,1),channels,sr);std::array<Signal,2> in,ref;
  for(size_t ch=0;ch<2;++ch){in[ch].resize(total);for(size_t i=0;i<total;++i)in[ch][i]=stimulus(i,ch,sr);ref[ch]=wet(f.name,v,sr,in[ch],ch,channels);for(size_t i=0;i<total;++i)ref[ch][i]=in[ch][i]+(ref[ch][i]-in[ch][i])*mix;}
  std::array<double,257> l{},r{};std::array<double*,2> ptr{l.data(),r.data()};
  for(size_t at=0;at<total;){
   const auto n=std::min<size_t>(at%2?113:257,total-at);
   for(size_t i=0;i<n;++i){l[i]=in[0][at+i];r[i]=in[1][at+i];}
   if(!chain.process(std::span(ptr.data(),channels),n))throw std::runtime_error("processing failed");
   for(size_t i=0;i<n;++i){compare(f,l[i],ref[0][at+i],sr,v,mix,at+i,0,peak);if(channels==2)compare(f,r[i],ref[1][at+i],sr,v,mix,at+i,1,peak);}
   at+=n;
  }
 }
}
void properties(const Fixture& f,double sr){
 const std::string_view k=f.name;const ModuleConfig cfg{f.name,f.value,1};
 // Silence in, silence out; bounded, finite output for full-scale input.
 BlockChain s(std::span(&cfg,1),2,sr);std::vector<double> l(4096,0.),r(4096,0.);std::array<double*,2> p{l.data(),r.data()};
 if(!s.process(p,l.size()))throw std::runtime_error("silence processing failed");for(size_t i=0;i<l.size();++i)if(l[i]!=0||r[i]!=0)throw std::runtime_error("silence not preserved");
 BlockChain b(std::span(&cfg,1),2,sr);for(size_t i=0;i<l.size();++i){l[i]=std::sin(i*.1);r[i]=l[i];}const auto x=l;p={l.data(),r.data()};
 if(!b.process(p,l.size()))throw std::runtime_error("bound processing failed");
 for(size_t i=0;i<l.size();++i){if(!std::isfinite(l[i])||!std::isfinite(r[i])||std::fabs(l[i])>2||std::fabs(r[i])>2)throw std::runtime_error("unbounded modulation output");
  if(k=="auto_pan"&&std::fabs(l[i]*l[i]+r[i]*r[i]-2*x[i]*x[i])>1e-12)throw std::runtime_error("auto-pan not equal power");
  if(k=="stereo_tremolo"&&std::fabs(l[i]+r[i]-1.5*x[i])>1e-12)throw std::runtime_error("stereo tremolo gains not complementary");}
}
// Minimum registered rate: one full LFO cycle (20 s at 0.05 Hz) plus margin, covering both modulation
// extremes, repeated phase wrapping and many delay-buffer wraps against the closed-form oracle.
double minimumRate(std::string_view k){if(k=="flanger"||k=="phaser"||k=="auto_filter")return .05;if(k=="ring_modulator")return 20;return .1;}
void longDuration(const Fixture& f,double& peak){
 const double v=minimumRate(f.name),seconds=std::string_view(f.name)=="ring_modulator"?2.:1/v+.25;
 tolerance=1e-8;golden(f,44100,v,1,peak,seconds,false);golden(f,44100,v,.5,peak,seconds,false);tolerance=1e-9;
}
// Independent phase-integral oracle across ramped and immediate rate automation: a DC input through the
// ring modulator exposes sin(phase) directly; phase_k = sum_{j<k} 2*pi*f_j/fs with f_j from the documented
// linear 5 ms ramp (closed form, not the production accumulator). The sum is kept EXACT in integers
// (N*f_j is integral for these integral rates) and reduced modulo one cycle before sin(), so the oracle does not
// depend on long double width (64-bit on MSVC, 80-bit on GCC) and the 1e-9 tolerance holds on every platform.
void phaseIntegral(double& peak){
 const double sr=48000,v0=440,v1=1900,v2=20;const size_t n=60000,e1=1000,e2=30000,N=static_cast<size_t>(std::round(sr*.005));
 const ModuleConfig cfg{"ring_modulator",v0,1};BlockChain chain(std::span(&cfg,1),1,sr);
 std::vector<Event> events{{e1,0,Parameter::value,v1},{e2,0,Parameter::value,v2,true}};
 std::vector<double> out(n,.5);size_t next=0;
 for(size_t at=0;at<n;){const size_t m=std::min<size_t>(at%3?257:113,n-at);std::array<Event,2> shifted{};size_t count=0;
  while(next<events.size()&&events[next].offset<at+m){shifted[count]=events[next++];shifted[count++].offset-=at;}
  std::array<double*,1> p{out.data()+at};if(!chain.process(std::span(p),m,std::span(shifted.data(),count)))throw std::runtime_error("phase automation failed");at+=m;}
 const uint64_t I0=uint64_t(v0),I1=uint64_t(v1),I2=uint64_t(v2),D=uint64_t(N)*uint64_t(sr);uint64_t A=0; // A = N*sum f_j mod N*sr
 for(size_t k=0;k<n;++k){
  const uint64_t scaled=k<e1?N*I0:k<e2?N*I0+(I1-I0)*std::min<uint64_t>(N,k-e1+1):N*I2; // N*f_k, exact
  const double expected=.5*std::sin(2*pi*(double(A)/double(D)));A=(A+scaled)%D;
  const double e=std::fabs(out[k]-expected);peak=std::max(peak,e);
  if(!std::isfinite(out[k])||e>1e-9){std::cerr<<"GOLDEN_AUDIO_MISMATCH ring_modulator phase-integral frame="<<k<<" actual="<<out[k]<<" expected="<<expected<<"\n";throw Mismatch{};}
 }
}
// Spectral check: 1 kHz tone x 300 Hz carrier must contain only 700 Hz and 1300 Hz at half amplitude.
double bin(const std::vector<double>& y,double hz,double sr){long double re=0,im=0;for(size_t i=0;i<y.size();++i){const long double w=2*pi*hz*double(i)/sr;re+=y[i]*std::cos(w);im-=y[i]*std::sin(w);}return static_cast<double>(2*std::sqrt(re*re+im*im)/y.size());}
void ringSpectrum(){
 const double sr=48000;const ModuleConfig cfg{"ring_modulator",300,1};BlockChain chain(std::span(&cfg,1),1,sr);
 std::vector<double> y(48000);for(size_t i=0;i<y.size();++i)y[i]=.5*std::sin(2*pi*1000*double(i)/sr);std::array<double*,1> p{y.data()};
 for(size_t at=0;at<y.size();at+=480){p[0]=y.data()+at;if(!chain.process(std::span(p),480))throw std::runtime_error("ring spectrum failed");}
 const double a700=bin(y,700,sr),a1300=bin(y,1300,sr),a1000=bin(y,1000,sr),a300=bin(y,300,sr);
 if(std::fabs(a700-.25)>1e-6||std::fabs(a1300-.25)>1e-6||a1000>1e-6||a300>1e-6){std::cerr<<"GOLDEN_AUDIO_MISMATCH ring_modulator spectrum 700="<<a700<<" 1300="<<a1300<<" 1000="<<a1000<<" 300="<<a300<<"\n";throw Mismatch{};}
}
// Flanger feedback stability at the highest supported rate: sustained full-scale input stays bounded, and after
// the input stops the recirculating tail decays below 1e-9 within 200 ms (>= 40 passes of the 0.5 feedback).
void flangerStability(){
 for(double sr:{44100.,384000.}){const ModuleConfig cfg{"flanger",5,1};BlockChain chain(std::span(&cfg,1),2,sr);
  const size_t loud=static_cast<size_t>(sr*2),quiet=static_cast<size_t>(sr*.5);std::vector<double> l(loud+quiet),r(loud+quiet);
  for(size_t i=0;i<loud;++i){l[i]=std::sin(2*pi*3000*double(i)/sr)>=0?1.:-1.;r[i]=std::sin(2*pi*700*double(i)/sr);}
  std::array<double*,2> p{l.data(),r.data()};if(!chain.process(p,0))throw std::runtime_error("flanger empty block");
  for(size_t at=0;at<l.size();at+=4096){const size_t m=std::min<size_t>(4096,l.size()-at);p={l.data()+at,r.data()+at};if(!chain.process(p,m))throw std::runtime_error("flanger stability failed");}
  double tail=0,early=0;for(size_t i=0;i<l.size();++i){if(!std::isfinite(l[i])||!std::isfinite(r[i])||std::fabs(l[i])>2||std::fabs(r[i])>2)throw std::runtime_error("flanger output unbounded");
   if(i>=loud&&i<loud+static_cast<size_t>(sr*.01))early=std::max({early,std::fabs(l[i]),std::fabs(r[i])});if(i>=loud+static_cast<size_t>(sr*.2))tail=std::max({tail,std::fabs(l[i]),std::fabs(r[i])});}
  if(!(early>1e-3)||tail>1e-9){std::cerr<<"GOLDEN_AUDIO_MISMATCH flanger feedback tail rate="<<sr<<" early="<<early<<" tail="<<tail<<"\n";throw Mismatch{};}
 }
}
void partition(const Fixture& f,double rate){
 ModuleConfig cfg{f.name,f.value,.4};BlockChain a(std::span(&cfg,1),2,rate),b(std::span(&cfg,1),2,rate);
 std::array<double,1024> l{},r{},x{},y{};for(size_t i=0;i<l.size();++i){l[i]=.6*std::sin(i*.15);r[i]=.4*std::cos(i*.09);}x=l;y=r;
 std::array<double*,2> p{l.data(),r.data()},q{x.data(),y.data()};
 std::vector<Event> events{{17,0,Parameter::value,f.other},{127,0,Parameter::mix,.8},{511,0,Parameter::value,f.value,true}};
 if(!a.process(p,1024,events))throw std::runtime_error("automation failed");
 size_t next=0;for(size_t at=0;at<1024;){const size_t n=std::min<size_t>(73,1024-at);std::array<Event,4> shifted{};size_t count=0;
  while(next<events.size()&&events[next].offset<at+n){shifted[count]=events[next++];shifted[count++].offset-=at;}
  q={x.data()+at,y.data()+at};if(!b.process(q,n,std::span(shifted.data(),count)))throw std::runtime_error("partition failed");at+=n;
 }
 for(size_t i=0;i<1024;++i)if(!std::isfinite(l[i])||!std::isfinite(r[i])||l[i]!=x[i]||r[i]!=y[i])throw std::runtime_error("automation partition mismatch");
 // Reset must match a freshly constructed instance with the post-automation parameters.
 ModuleConfig after{f.name,f.value,.8};BlockChain fresh(std::span(&after,1),2,rate);
 a.reset();std::array<double,1024> fl{},fr{};for(size_t i=0;i<1024;++i){l[i]=fl[i]=.9*std::sin(i*.05);r[i]=fr[i]=-.5+.3*std::cos(i*.11);}
 p={l.data(),r.data()};std::array<double*,2> pf{fl.data(),fr.data()};
 if(!a.process(p,1024)||!fresh.process(pf,1024)||l!=fl||r!=fr)throw std::runtime_error("reset differs from fresh instance");
 // Rejected events leave audio and all history (LFO phase, delay lines, filters) identical to an untouched twin.
 BlockChain probe(std::span(&after,1),2,rate),twin(std::span(&after,1),2,rate);std::array<double,1024> cl{},cr{};std::array<double*,2> pc{cl.data(),cr.data()};
 auto feed=[&](size_t k){for(size_t i=0;i<1024;++i){l[i]=cl[i]=.8*std::sin((i+k)*.071);r[i]=cr[i]=.4*std::sin((i+k)*.023);}};
 feed(0);p={l.data(),r.data()};if(!probe.process(p,1024)||!twin.process(pc,1024)||l!=cl)throw std::runtime_error("twin divergence");
 for(const Event bad:{Event{0,0,Parameter::mix,std::numeric_limits<double>::quiet_NaN()},Event{0,0,Parameter::value,1e9},Event{900,0,Parameter::value,-1e9}}){
  feed(1024);const auto before=l;if(probe.process(p,1024,std::span(&bad,1))||l!=before)throw std::runtime_error("rejected event changed audio");
 }
 for(size_t k:{2048u,3072u}){feed(k);if(!probe.process(p,1024)||!twin.process(pc,1024)||l!=cl||r!=cr)throw std::runtime_error("rejected event mutated history");}
 ModuleConfig invalid{f.name,1e9,1};bool threw=false;try{BlockChain c(std::span(&invalid,1),2,rate);}catch(const std::invalid_argument&){threw=true;}
 if(!threw)throw std::runtime_error("out-of-range configuration accepted");
}
}
int main(int argc,char** argv){try{
 if(argc!=2)throw std::runtime_error("one module fixture required");
 const auto f=std::find_if(fixtures.begin(),fixtures.end(),[&](auto x){return std::string_view(x.name)==argv[1];});
 if(f==fixtures.end())throw std::runtime_error("unknown fixture");
 double peak=0;
 for(double sr:{44100.,48000.,96000.,384000.}){
  for(double v:{f->value,f->other})for(double mix:{1.,.25,0.})golden(*f,sr,v,mix,peak);
  properties(*f,sr);partition(*f,sr);
 }
 longDuration(*f,peak);
 if(std::string_view(f->name)=="ring_modulator"){phaseIntegral(peak);ringSpectrum();}
 if(std::string_view(f->name)=="flanger")flangerStability();
 std::cout<<"PASS BC09-04 "<<f->name<<" independent golden + properties + automation partition/reset; peak error "<<peak<<"\n";return 0;
 }catch(const Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
