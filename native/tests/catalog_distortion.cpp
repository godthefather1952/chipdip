// D06 independent quality fixtures. No oracle calls Stage or D06 production code.
#include "block_chain.hpp"
#include "catalog_distortion.hpp"
#include <array>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <limits>
#include <string>
#include <vector>
#include <cstdlib>
#include <new>
using namespace chipdip::v2;
namespace d=chipdip::d06;
namespace {bool countAlloc=false;size_t allocations=0;}
void* operator new(size_t n){if(countAlloc)++allocations;if(void* p=std::malloc(n?n:1))return p;throw std::bad_alloc();}
void* operator new[](size_t n){return ::operator new(n);}
void operator delete(void* p)noexcept{std::free(p);}
void operator delete[](void* p)noexcept{std::free(p);}
void operator delete(void* p,size_t)noexcept{std::free(p);}
void operator delete[](void* p,size_t)noexcept{std::free(p);}
namespace{
constexpr double pi=3.1415926535897932384626433832795,tol=1e-9;
std::string kind;double maxError=0;
struct Mismatch{};
void req(bool v,const char* msg){if(!v)throw std::runtime_error(msg);}
void near(double a,double b,const char* msg,double epsilon=tol){
 if(!std::isfinite(a)||std::abs(a-b)>epsilon){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<kind<<" "<<msg<<" actual="<<a<<" expected="<<b<<"\n";throw Mismatch{};}
 maxError=std::max(maxError,std::abs(a-b));
}
double amp(double db){return std::exp(db*std::log(10.)/20);}
double th(double u){if(u>20)return 1;if(u<-20)return -1;const auto e=std::exp(2*u);return (e-1)/(e+1);}
double reference(std::string_view k,double v,double x){
 if(k=="saturation")return th(v*x)/th(v);
 if(k=="soft_clipper")return amp(v)*th(x/amp(v));
 if(k=="hard_clipper")return std::copysign(std::min(std::abs(x),amp(v)),x);
 const double u=x*amp(v);
 if(k=="overdrive")return u<0?th(1.5*u)/1.5:th(u);
 if(k=="tube_saturation")return u<0?th(u*(1-u/4)):th(u);
 if(k=="waveshaper"){const double a=2*v/(1-v);return x*(1+a)/(1+a*std::abs(x));}
 if(k=="bitcrusher"){const double step=std::pow(2.,1-v);return std::copysign(step*std::floor(std::abs(x)/step+.5),x);}
 throw std::runtime_error("unknown transfer");
}
std::array<double,3> levels(){
 if(kind=="saturation")return {1,2,8};
 if(kind=="soft_clipper"||kind=="hard_clipper")return {-24,-6,0};
 if(kind=="overdrive")return {0,12,36};
 if(kind=="tube_saturation")return {0,6,24};
 if(kind=="waveshaper")return {0,.5,.95};
 return {1,8,16};
}
double harmonicPower(const std::vector<double>& y,unsigned h){
 double re=0,im=0;for(size_t i=0;i<y.size();++i){const double w=2*pi*h*i/128;re+=y[i]*std::cos(w);im+=y[i]*std::sin(w);}
 const double n=double(y.size());return 2*(re*re+im*im)/(n*n);
}
void legacy(double rate,size_t ch){
 const auto v=levels();for(double value:v)for(double mix:{0.,.35,1.}){
  ModuleConfig cfg{kind,value,mix};BlockChain chain(std::span(&cfg,1),ch,rate);
  std::array<double,257> l{},r{};std::array<double*,2> p{l.data(),r.data()};
  std::vector<double> measured(4096),expected(4096);
  for(size_t at=0;at<4096;){const size_t n=std::min<size_t>(at%2?73:257,4096-at);
   for(size_t i=0;i<n;++i){l[i]=.8*std::sin(2*pi*(at+i)/128);r[i]=.31*std::cos(2*pi*(at+i)/128+.3);}
   auto before=l,other=r;req(chain.process(std::span(p.data(),ch),n),"legacy transfer block");
   for(size_t i=0;i<n;++i){const double e=before[i]+mix*(reference(kind,value,before[i])-before[i]);near(l[i],e,"legacy transfer");if(ch==2)near(r[i],other[i]+mix*(reference(kind,value,other[i])-other[i]),"legacy stereo");
    measured[at+i]=l[i];expected[at+i]=e;}at+=n;
  }
  if(mix==1){
   double actual=0,ref=0,even=0;for(unsigned h=2;h<=31;++h){actual+=harmonicPower(measured,h);ref+=harmonicPower(expected,h);if(h%2==0)even+=harmonicPower(measured,h);}
   const double fundamental=harmonicPower(measured,1),expectedFundamental=harmonicPower(expected,1);
   if(fundamental>1e-20&&expectedFundamental>1e-20){const double thd=std::sqrt(actual/fundamental),target=std::sqrt(ref/expectedFundamental);near(thd,target,"THD",2e-8);
    const bool odd=kind!="overdrive"&&kind!="tube_saturation";if(odd)near(even,0,"odd even-harmonic energy",1e-12);
    if(!odd)req(even>1e-8,"asymmetric harmonic energy");
    if(ch==2)std::cout<<"D06_TRANSFER "<<kind<<" rate="<<rate<<" value="<<value<<" THD="<<thd<<" even_power="<<even<<"\n";
   }
  }
  chain.reset();l.fill(0);r.fill(0);req(chain.process(std::span(p.data(),ch),l.size()),"silence process");req(std::all_of(l.begin(),l.end(),[](double x){return x==0;}),"reset silence");
 }
 // Compare automated production transfer to independently ramped parameter snapshots.
 ModuleConfig cfg{kind,v[0],.25};BlockChain a(std::span(&cfg,1),ch,rate),b(std::span(&cfg,1),ch,rate);
 const size_t n=static_cast<size_t>(rate*.012)+257,ramp=static_cast<size_t>(std::round(rate*.005));std::vector<double> l(n),rr(n),u(n),w(n);
 for(size_t i=0;i<n;++i){l[i]=u[i]=.71*std::sin(.13*i);rr[i]=w[i]=.29*std::cos(.21*i);}
 const std::array<Event,2> ev{{{17,0,Parameter::value,v[2]},{17,0,Parameter::mix,.75}}};
 for(size_t at=0;at<n;){const auto count=std::min<size_t>(257,n-at);std::array<double*,2> p{l.data()+at,rr.data()+at};req(a.process(std::span(p.data(),ch),count,at?std::span<const Event>{}:std::span<const Event>(ev)),"automation");at+=count;}
 for(size_t at=0;at<n;){const auto count=std::min<size_t>(73,n-at);std::array<double*,2> p{u.data()+at,w.data()+at};req(b.process(std::span(p.data(),ch),count,at?std::span<const Event>{}:std::span<const Event>(ev)),"partition");at+=count;}
 for(size_t i=0;i<n;++i){req(l[i]==u[i]&&(ch==1||rr[i]==w[i]),"partition exact");
  const double t=i<17?0:std::min(1.,double(i-16)/ramp),value=v[0]+(v[2]-v[0])*t,mix=.25+.5*t;
  const double x=.71*std::sin(.13*i),y=.29*std::cos(.21*i);near(l[i],x+mix*(reference(kind,value,x)-x),"smoothed transfer");if(ch==2)near(rr[i],y+mix*(reference(kind,value,y)-y),"smoothed stereo");
 }
 std::array<double,3>x{.1,.2,.3},y{-.1,.3,.2},xx=x,yy=y;std::array<double*,2> p{x.data(),y.data()},q{xx.data(),yy.data()};const std::array<Event,2> bad{{{0,0,Parameter::mix,.5},{2,0,Parameter::value,1e9}}};
 req(!a.process(std::span(p.data(),ch),3,bad)&&x==xx&&y==yy,"invalid event atomic");
 x[2]=std::numeric_limits<double>::quiet_NaN();req(!a.process(std::span(p.data(),ch),3)&&x[0]==xx[0]&&x[1]==xx[1]&&y==yy,"invalid input atomic");x=xx;
 req(a.process(std::span(p.data(),ch),3)&&b.process(std::span(q.data(),ch),3)&&x==xx&&y==yy,"history unchanged");
}
struct Hard{d::Frame operator()(const d::Frame& x,unsigned)const noexcept{return {std::clamp(x[0],-.25,.25),std::clamp(x[1],-.25,.25)};}};
struct Identity{d::Frame operator()(const d::Frame& x,unsigned)const noexcept{return x;}};
// Direct zero-stuffed, non-polyphase convolution independent of ring-buffer production.
std::vector<double> taps(unsigned L){
 const int m=16*static_cast<int>(L);std::vector<double> h(2*m+1);double sum=0;
 for(int k=-m;k<=m;++k){const double w=std::cos(pi*k/(2*m)),window=.16*std::pow(2*w*w-1,2)+.5*(2*w*w-1)+.34;
  const double z=2*.45*k/L;h[k+m]=(.9/L)*(k?std::sin(pi*z)/(pi*z):1)*window;sum+=h[k+m];}
 for(auto& x:h)x/=sum;return h;
}
std::vector<double> oracle(const std::vector<double>& x,unsigned L){
 if(L==1){auto y=x;for(auto& z:y)z=std::copysign(std::min(std::abs(z),.25),z);return y;}
 auto h=taps(L),u=h;for(unsigned p=0;p<L;++p){double sum=0;for(size_t k=p;k<u.size();k+=L)sum+=u[k];for(size_t k=p;k<u.size();k+=L)u[k]/=sum;}
 const size_t n=x.size()*L;std::vector<double> stuffed(n),wet(n),y(x.size());
 for(size_t i=0;i<x.size();++i)stuffed[i*L]=x[i];
 for(size_t i=0;i<n;++i){double a=0;for(size_t k=0;k<u.size()&&k<=i;++k)a+=u[k]*stuffed[i-k];wet[i]=std::copysign(std::min(std::abs(a),.25),a);}
 for(size_t i=0;i<x.size();++i)for(size_t k=0;k<h.size()&&k<=i*L;++k)y[i]+=h[k]*wet[i*L-k];
 return y;
}
void oversampling(double rate,size_t ch){
 for(unsigned L:{1u,2u,4u}){
  auto mode=static_cast<d::Mode>(L);d::Oversampler a(rate,ch,mode),b(rate,ch,mode);Hard hard;
  const size_t n=2049,delay=L==1?0:32;
  req(a.latencyFrames()==delay&&a.highRate()==rate*L&&a.firTailFrames()==2*delay,"declared latency/rate");
  std::vector<d::Frame> audio(n),part(n);std::vector<double> l(n),r(n),mix(n);
  for(size_t i=0;i<n;++i){l[i]=.8*std::sin(i*.37);r[i]=ch==2?.6*std::cos(i*.21):0;audio[i]=part[i]={l[i],r[i]};mix[i]=std::min(1.,double(i)/std::round(rate*.005));}
  const auto refL=oracle(l,L),refR=oracle(r,L);
  for(size_t at=0;at<n;){const auto count=std::min<size_t>(257,n-at);req(a.process(std::span(audio).subspan(at,count),std::span(mix).subspan(at,count),hard),"oversampled block");at+=count;}
  for(size_t at=0;at<n;){const auto count=std::min<size_t>(73,n-at);req(b.process(std::span(part).subspan(at,count),std::span(mix).subspan(at,count),hard),"oversampled partition");at+=count;}
  for(size_t i=0;i<n;++i){const double dl=i>=delay?l[i-delay]:0,dr=i>=delay?r[i-delay]:0;near(audio[i][0],dl+mix[i]*(refL[i]-dl),"FIR oracle");near(audio[i][1],dr+mix[i]*(refR[i]-dr),"stereo FIR oracle");req(audio[i]==part[i],"bit exact partition");}
  std::array<d::Frame,3>x{{{.1,.2},{-.3,.1},{.5,-.1}}},y=x;
  std::array<double,3> bad{.1,2,.9};req(!a.process(x,bad,hard)&&x==y,"invalid mix atomic");x[2][0]=std::numeric_limits<double>::quiet_NaN();req(!a.process(x,{},hard)&&x[0]==y[0]&&x[1]==y[1],"invalid input atomic");x=y;
  req(a.process(x,{},hard)&&b.process(y,{},hard)&&x==y,"invalid block history");
  a.reset();d::Oversampler fresh(rate,ch,mode);x=y={{{.1,.2},{-.3,.1},{.5,-.1}}};req(a.process(x,{},hard)&&fresh.process(y,{},hard)&&x==y,"reset parity");
  // Measured dry impulse delay and wet linear impulse center; no hidden wet/dry offset.
  Identity identity;d::Oversampler wet(rate,ch,mode),dry(rate,ch,mode);std::array<d::Frame,129> imp{},di{};imp[0]=di[0]={.5,ch==2?-.25:0};std::array<double,129> zeros{};
  req(wet.process(imp,{},identity)&&dry.process(di,zeros,identity),"impulse");
  size_t peak=0;for(size_t i=0;i<imp.size();++i){if(std::abs(imp[i][0])>std::abs(imp[peak][0]))peak=i;near(di[i][0],i==delay?.5:0,"dry impulse");}
  req(peak==delay,"wet impulse delay");
  for(size_t i=2*delay+1;i<imp.size();++i)near(imp[i][0],0,"finite FIR tail");
  // Independent interpolation-only consumer path: settled DC and actual center latency.
  d::Interpolator interp(rate,ch,mode);d::Subframes phases{};for(size_t i=0;i<129;++i)phases=interp.push({.25,ch==2?-.125:0});
  for(unsigned p=0;p<L;++p){near(phases[p][0],.25,"interpolator phase DC");near(phases[p][1],ch==2?-.125:0,"interpolator stereo DC");}
  req(interp.latencyFrames()==delay/2,"interpolator latency");
  // Coherent 3/16 Fs sine. Every odd harmonic beyond fundamental is above
  // base Nyquist, so residual after fundamental projection is alias energy.
  d::Oversampler bench(rate,ch,mode);constexpr size_t settle=256,total=8192;
  double ss=0,cc=0,power=0;std::vector<double> out(total);
  for(size_t i=0;i<settle+total;++i){const double w=2*pi*3*(i%16)/16;const auto z=bench.processFrame({.8*std::sin(w),0},1,hard);if(i>=settle){const size_t j=i-settle;out[j]=z[0];ss+=z[0]*std::sin(w);cc+=z[0]*std::cos(w);}}
  ss*=2./total;cc*=2./total;for(size_t j=0;j<total;++j){const double w=2*pi*3*(j%16)/16,e=out[j]-ss*std::sin(w)-cc*std::cos(w);power+=e*e;}
  const double aliasDb=10*std::log10(std::max(1e-30,power/total)/(.5*(ss*ss+cc*cc)));
  // Preset targets fixed before testing: absolute limits guarantee improvement
  // from the reference x1 fixture, also check 2x/4x relative in main.
  if(L==1)req(aliasDb>-11&&aliasDb<-8,"baseline alias range");
  if((L==2&&aliasDb> -30)||(L==4&&aliasDb> -39)){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<kind<<" alias "<<L<<"x "<<aliasDb<<"\n";throw Mismatch{};}
  d::Oversampler linear(rate,ch,mode);double inputPower=0,outputPower=0;
  for(size_t i=0;i<settle+total;++i){const double x=.25*std::sin(2*pi*(i%10)/10.);const auto z=linear.processFrame({x,0},1,identity);if(i>=settle){inputPower+=x*x;outputPower+=z[0]*z[0];}}
  const double passband=10*std::log10(outputPower/inputPower);req(std::abs(passband)<.2,"passband loss");
  std::cout<<"D06_ALIAS rate="<<rate<<" ch="<<ch<<" mode="<<L<<" alias_dBc="<<aliasDb<<" passband_dB="<<passband<<" latency="<<delay<<"\n";
 }
}
void curve(){
 d::Curve c;auto k=d::Curve::identity();for(size_t i=0;i<k.size();++i){double x=double(i)/8-1;k[i]=x>=0?x*x:-.5*x*x;}req(c.set(k),"custom curve valid");
 for(int i=-1200;i<=1200;++i){const double x=i/1000.;double y=k.front();if(x>=1)y=k.back();else if(x>-1){for(size_t j=0;j<16;++j){const double a=double(j)/8-1,b=a+.125;if(x>=a&&x<b){y=((b-x)*k[j]+(x-a)*k[j+1])/(b-a);break;}}}near(c.process(x),y,"custom interpolation");req(std::abs(c.process(x))<=1,"bounded curve");}
 auto bad=k;bad[8]=.01;req(!c.set(bad)&&c.settings()==k,"reject nonzero origin");bad=k;bad[2]=std::numeric_limits<double>::quiet_NaN();req(!c.set(bad)&&c.settings()==k,"reject nan");bad=k;bad[2]=1.01;req(!c.set(bad)&&c.settings()==k,"reject range");req(c.process(0)==0,"curve silence");
}
void tone(double rate){
 d::ToneOverdrive p(rate);double low=0;
 for(size_t i=0;i<2049;++i){const double t=i<17?0:std::min(1.,double(i-16)/std::round(rate*.005)),db=12+6*t,hz=4000-2500*t,amount=.8*t,x=.7*std::sin(i*.19);
  req(p.set(db,hz,amount),"tone settings");const double wet=reference("overdrive",db,x),a=std::exp(-2*pi*hz/rate);low=a*low+(1-a)*wet;near(p.process(x),wet+amount*(low-wet),"tone oracle");
 }
 auto twin=p;req(!p.set(12,17000,.5)&&!p.set(12,1000,2),"invalid tone settings");near(p.process(.3),twin.process(.3),"tone atomic");p.reset();d::ToneOverdrive fresh(rate,18);req(fresh.set(18,1500,.8)&&p.set(18,1500,.8),"tone reset settings");near(p.process(.1),fresh.process(.1),"tone reset");
}
void crusher(double rate){
 d::HeldCrusher p(rate);double held=0;
 for(size_t i=0;i<4096;++i){const double t=i<17?0:std::min(1.,double(i-16)/std::round(rate*.005)),bits=8-4*t,x=.7*std::sin(i*.23),amount=t;
  req(p.set(bits,8000,amount),"crusher settings");const double q=reference("bitcrusher",bits,x);
  const auto R=static_cast<uint64_t>(rate);if((i+1)*8000/R>i*8000/R)held=q;near(p.process(x),q+amount*(held-q),"combined crusher");
 }
 auto twin=p;req(!p.set(0,8000,1)&&!p.set(8,0,1)&&!p.set(8,8000,2),"reject crusher controls");near(p.process(.3),twin.process(.3),"crusher atomic");p.reset();d::HeldCrusher fresh(rate,4,8000,1);p.set(4,8000,1);near(p.process(.1),fresh.process(.1),"crusher reset");
}
void benchmark(){
 for(unsigned L:{1u,2u,4u}){d::Oversampler p(192000,2,static_cast<d::Mode>(L));Hard hard;std::array<d::Frame,257> x{};std::array<double,5> times{};
  allocations=0;countAlloc=true;for(auto& t:times){const auto start=std::chrono::steady_clock::now();for(size_t i=0;i<1024;++i){x.fill({.7,-.4});if(!p.process(x,{},hard)){countAlloc=false;throw std::runtime_error("benchmark process");}}t=std::chrono::duration<double,std::nano>(std::chrono::steady_clock::now()-start).count()/(1024.*257.);}countAlloc=false;
  std::sort(times.begin(),times.end());const double budget=L==1?250:L==2?2500:4500;std::cout<<"D06_BENCHMARK "<<L<<"x ns/stereo-frame="<<times[2]<<" budget="<<budget<<" allocations="<<allocations<<"\n";req(allocations==0&&times[2]>0&&times[2]<=budget,"performance/allocation budget");
 }
}
}
int main(int argc,char** argv){try{req(argc==2,"kind required");kind=argv[1];
 if(kind=="custom_curve")curve();
 else for(double rate:{44100.,48000.,88200.,96000.,192000.,384000.,768000.}){
  if(kind=="tone_overdrive")tone(rate);else if(kind=="held_crusher")crusher(rate);
  else for(size_t ch:{1u,2u}){if(kind=="oversampling")oversampling(rate,ch);else legacy(rate,ch);}
 }
 if(kind=="oversampling")benchmark();
 std::cout<<"PASS D06 "<<kind<<" max_oracle_error="<<maxError<<"\n";return 0;
 }catch(const Mismatch&){return 42;}catch(const std::exception& e){countAlloc=false;std::cerr<<e.what()<<"\n";return 1;}}
