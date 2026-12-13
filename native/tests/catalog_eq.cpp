// D05: independent complex analog-prototype and direct-form digital response oracles.
#include "block_chain.hpp"
#include <bit>
#include <chrono>
#include <complex>
#include <iostream>
#include <limits>
#include <numbers>
#include <stdexcept>
#include <vector>
using namespace chipdip::v2;
namespace {
using C=std::complex<double>;
constexpr double pi=3.1415926535897932384626433832795,tol=2e-7;
constexpr std::array<double,8> centers{62.5,125,250,500,1000,2000,4000,8000};
std::string kind;double peakError=0;
struct Mismatch{};
void req(bool b,const char* msg){if(!b)throw std::runtime_error(msg);}
void near(double a,double b,const char* msg){if(!std::isfinite(a)||std::abs(a-b)>tol){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<kind<<" "<<msg<<" actual="<<a<<" expected="<<b<<"\n";throw Mismatch{};}peakError=std::max(peakError,std::abs(a-b));}
C bell(double rate,double f,double fc,double db,double q){
 const C p(0,std::tan(pi*f/rate)/std::tan(pi*fc/rate));const double A=std::exp(db*std::log(10.)/40);
 return (p*p+A*p/q+1.)/(p*p+p/(A*q)+1.);
}
C response(const ModuleConfig& c,double r,double f){
 if(c.kind=="graphic_eq"){C H=1;for(size_t i=0;i<centers.size();++i)H*=bell(r,f,centers[i],i?c.graphicBands[i-1]:c.value,std::sqrt(2.));return 1.+c.mix*(H-1.);}
 const C p(0,std::tan(pi*f/r)/std::tan(pi*c.value/r)),z=std::polar(1.,-2*pi*f/r);
 C H=1;const C den=p*p+p/c.q+1.;const double A=std::pow(10.,c.gain/40.),D=std::sqrt(A)/c.q;
 if(c.kind=="lowpass"||c.kind=="highpass"){const double a=std::exp(-2*pi*c.value/r);H=(1-a)/(1.-a*z);if(c.kind=="highpass")H=1.-H;}
 else if(c.kind=="lowpass_24"||c.kind=="highpass_24"){const C d=p*p*p*p+2.613125929752753*p*p*p+3.414213562373095*p*p+2.613125929752753*p+1.;H=(c.kind=="lowpass_24"?C(1):p*p*p*p)/d;}
 else if(c.kind=="resonant_lowpass")H=1./den;else if(c.kind=="resonant_highpass")H=p*p/den;
 else if(c.kind=="parametric_bell")H=bell(r,f,c.value,c.gain,c.q);
 else if(c.kind=="bandpass")H=(p/c.q)/den;else if(c.kind=="notch")H=(p*p+1.)/den;
 else if(c.kind=="low_shelf")H=A*(p*p+D*p+A)/(A*p*p+D*p+1.);
 else if(c.kind=="high_shelf")H=A*(A*p*p+D*p+1.)/(p*p+D*p+A);
 else throw std::runtime_error("unhandled kind");
 return 1.+c.mix*(H-1.);
}
void tone(ModuleConfig c,double r,size_t ch,double f){
 BlockChain chain(std::span(&c,1),ch,r);const C H=response(c,r,f);
 const size_t settle=static_cast<size_t>(r*.45),end=settle+1024;std::array<double,257> l{},rr{};std::array<double*,2> p{l.data(),rr.data()};
 for(size_t at=0;at<end;){size_t n=std::min(l.size(),end-at);for(size_t i=0;i<n;++i){const double phase=2*pi*f*(at+i)/r;l[i]=.06*std::cos(phase);rr[i]=.04*std::cos(phase+.73);}
  req(chain.process(std::span(p.data(),ch),n),"tone block");for(size_t i=0;i<n;++i)if(at+i>=settle){double phase=2*pi*f*(at+i)/r;near(l[i],.06*std::real(H*std::polar(1.,phase)),"left transfer");if(ch==2)near(rr[i],.04*std::real(H*std::polar(1.,phase+.73)),"right transfer");}at+=n;
 }
}
// Independent direct-form difference equation from digital sin/cos coefficients,
// not production Stage's prewarped bilinear implementation.
struct RefBand{double x1=0,x2=0,y1=0,y2=0,b1prev=0,a1prev=0,b2prev=0,a2prev=0,b2older=0,a2older=0;
 double tick(double x,double db,double r,double fc){
 if(db==0){*this={};return x;}
 const double A=std::pow(10.,db/40.),w=2*pi*fc/r,a=std::sin(w)/(2*std::sqrt(2.)),c=-2*std::cos(w),d=1+a/A;
 // For time-varying transposed DF-II, delayed terms retain the coefficients
 // in force when those terms entered the delay registers.
 const double y=(1+a*A)/d*x+b1prev*x1-a1prev*y1+b2older*x2-a2older*y2;
 x2=x1;x1=x;y2=y1;y1=y;b2older=b2prev;a2older=a2prev;
 b1prev=c/d;a1prev=c/d;b2prev=(1-a*A)/d;a2prev=(1-a/A)/d;return y;
}};
void automation(double r,size_t ch){
 ModuleConfig c{"graphic_eq",0,1};BlockChain a(std::span(&c,1),ch,r),b(std::span(&c,1),ch,r);
 const size_t n=static_cast<size_t>(r*.012)+257,steps=static_cast<size_t>(std::round(r*.005));std::vector<double> l(n),rr(n),u(n),v(n);
 const std::array<double,8> gains{6,-5,4,-3,2,-7,8,-9};
 std::array<Event,9> ev{};ev[0]={17,0,Parameter::value,gains[0]};ev[1]={17,0,Parameter::mix,.65};for(unsigned k=0;k<7;++k)ev[k+2]={17,0,static_cast<Parameter>(10+k),gains[k+1]};
 std::array<std::array<RefBand,8>,2> refs{};std::vector<double> el(n),er(n);
 for(size_t i=0;i<n;++i){l[i]=u[i]=.07*std::sin(i*.16);rr[i]=v[i]=.04*std::cos(i*.31);
  const double t=i<17?0:std::min(1.,double(i-16)/steps);for(size_t k=0;k<ch;++k){double dry=k?rr[i]:l[i],wet=dry;for(size_t j=0;j<8;++j)wet=refs[k][j].tick(wet,gains[j]*t,r,centers[j]);(k?er:el)[i]=dry+(wet-dry)*(1-.35*t);}
 }
 for(size_t at=0;at<n;){size_t count=std::min<size_t>(257,n-at);std::array<double*,2> p{l.data()+at,rr.data()+at};req(a.process(std::span(p.data(),ch),count,at?std::span<const Event>{}:std::span<const Event>(ev)),"automated block");at+=count;}
 for(size_t at=0;at<n;){size_t count=std::min<size_t>(73,n-at);std::array<double*,2> p{u.data()+at,v.data()+at};req(b.process(std::span(p.data(),ch),count,at?std::span<const Event>{}:std::span<const Event>(ev)),"partition block");at+=count;}
 for(size_t i=0;i<n;++i){near(l[i],el[i],"automation oracle");if(ch==2)near(rr[i],er[i],"automation oracle stereo");req(l[i]==u[i]&&(ch==1||rr[i]==v[i]),"partition exact");}
 std::array<double,3>x{.05,.03,-.02},y{-.04,.07,.05},xx=x,yy=y;std::array<double*,2> p{x.data(),y.data()},q{xx.data(),yy.data()};std::array<Event,2> bad{{{0,0,Parameter::value,4},{1,0,Parameter::graphic_band_8000,12.01}}};
 req(!a.process(std::span(p.data(),ch),3,bad)&&x==xx&&y==yy,"atomic range rejection");x[2]=std::numeric_limits<double>::quiet_NaN();req(!a.process(std::span(p.data(),ch),3)&&x[0]==xx[0]&&x[1]==xx[1]&&y==yy,"atomic NaN rejection");x=xx;
 req(a.process(std::span(p.data(),ch),3)&&b.process(std::span(q.data(),ch),3)&&x==xx&&y==yy,"atomic history");
 a.reset();c.value=gains[0];c.mix=.65;std::copy(gains.begin()+1,gains.end(),c.graphicBands.begin());BlockChain fresh(std::span(&c,1),ch,r);
 x=xx={.05,.03,-.02};y=yy={-.04,.07,.05};req(a.process(std::span(p.data(),ch),3)&&fresh.process(std::span(q.data(),ch),3)&&x==xx&&y==yy,"reset exact");
 std::array<bool,3> bypass{true,true,true};x=xx={-.0,.1,-.2};y=yy={.2,-.1,-.0};req(a.process(std::span(p.data(),ch),3,{},bypass)&&x==xx&&y==yy,"bypass");
 // Return all bands to exact neutral immediately even after nonzero history.
 for(auto& e:ev){e.offset=0;e.immediate=true;e.target=e.parameter==Parameter::mix?.65:0;}
 req(a.process(std::span(p.data(),ch),3,ev),"neutral events");for(size_t i=0;i<3;++i){req(std::bit_cast<uint64_t>(x[i])==std::bit_cast<uint64_t>(xx[i]),"neutral exact bits");if(ch==2)req(std::bit_cast<uint64_t>(y[i])==std::bit_cast<uint64_t>(yy[i]),"neutral stereo exact bits");}
 c.mix=0;BlockChain dry(std::span(&c,1),ch,r);req(dry.process(std::span(p.data(),ch),3)&&x==xx&&y==yy,"dry");
}
void benchmark(){ModuleConfig c{"graphic_eq",6,1};c.graphicBands={-5,4,-3,2,-7,8,-9};BlockChain chain(std::span(&c,1),2,192000);std::array<double,257> l{},r{};std::array<double*,2> p{l.data(),r.data()};std::array<double,5> t{};
 for(auto& v:t){const auto start=std::chrono::steady_clock::now();for(size_t b=0;b<1024;++b){l.fill(.07);r.fill(-.06);req(chain.process(p,l.size()),"benchmark block");}v=std::chrono::duration<double,std::nano>(std::chrono::steady_clock::now()-start).count()/(1024.*257.);}
 std::sort(t.begin(),t.end());std::cout<<"D05_BENCHMARK graphic_eq ns/stereo-frame="<<t[2]<<" budget=3000\n";req(t[2]>0&&t[2]<=3000,"budget");
}
}
int main(int argc,char** argv){try{req(argc==2,"kind");kind=argv[1];for(double r:{44100.,48000.,88200.,96000.,192000.,384000.,768000.})for(size_t ch:{1u,2u}){
 if(kind=="graphic_eq"){
  ModuleConfig c{kind,0,1};for(size_t k=0;k<8;++k){auto a=c;if(k)a.graphicBands[k-1]=k%2?-12:12;else a.value=12;tone(a,r,ch,centers[k]);}
  c.value=6;c.graphicBands={-5,4,-3,2,-7,8,-9};c.mix=.65;for(double f:{0.,62.5,1000.,8000.,18000.})tone(c,r,ch,f);automation(r,ch);
 }else{
  const bool g=chipdip::Stage::hasEqGain(kind),q=chipdip::Stage::hasEqQ(kind);for(double v:{250.,4000.,18000.}){ModuleConfig c{kind,v,1};if(g)c.gain=9;if(q)c.q=2.;for(double f:{0.,v*.2,v,std::min(v*3,r*.45),r*.49})tone(c,r,ch,f);if(q){c.q=.4;tone(c,r,ch,v*.7);}if(g){c.gain=-9;tone(c,r,ch,v*.3);}}
 }
 }if(kind=="graphic_eq"){benchmark();ModuleConfig c{kind,0,1};bool rejected=false;try{BlockChain low(std::span(&c,1),2,16000);}catch(const std::invalid_argument&){rejected=true;}req(rejected,"Nyquist reject");}
 std::cout<<"PASS D05 "<<kind<<" max_oracle_error="<<peakError<<"\n";return 0;}catch(const Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
