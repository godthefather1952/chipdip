// Independent analytical reference, never production Stage coefficients.
#include "block_chain.hpp"
#include <complex>
#include <iostream>
#include <array>
#include <limits>
#include <string_view>
using namespace chipdip::v2;
namespace{
using C=std::complex<double>;
constexpr double pi=3.1415926535897932384626433832795;
struct Fixture{const char* name;double value,other;};
constexpr std::array<Fixture,9> fixtures{{
 {"dc_blocker",20,75},{"stereo_width",.35,1.7},{"stereo_balance",.65,-.4},
 {"low_shelf",250,1400},{"high_shelf",4000,1000},{"parametric_bell",1000,2700},
 {"notch",1000,2700},{"bandpass",1000,2700},{"allpass",1000,2700}
}};
bool spatial(const Fixture& f){return std::string_view(f.name)=="stereo_width"||std::string_view(f.name)=="stereo_balance";}
C response(const Fixture& f,double hz,double sr,double value,double gain,double Q){
 const C p(0,std::tan(pi*hz/sr)/std::tan(pi*value/sr));
 const double A=std::pow(10.,gain/40.),D=std::sqrt(A)/Q;
 const std::string_view k=f.name;
 if(k=="dc_blocker")return p/(1.+p);
 if(k=="low_shelf")return A*(p*p+D*p+A)/(A*p*p+D*p+1.);
 if(k=="high_shelf")return A*(A*p*p+D*p+1.)/(p*p+D*p+A);
 const C d=p*p+p/Q+1.;
 if(k=="parametric_bell")return (p*p+A*p/Q+1.)/(p*p+p/(A*Q)+1.);
 if(k=="notch")return (p*p+1.)/d;
 if(k=="bandpass")return (p/Q)/d;
 if(k=="allpass")return (p*p-p/Q+1.)/d;
 throw std::runtime_error("unknown EQ");
}
bool equal(double actual,double expected,double& peak){
 const auto e=std::abs(actual-expected);peak=std::max(peak,e);return std::isfinite(actual)&&e<=2e-7;
}
bool golden(const Fixture& f,double sr,double value,double mix,double& peak,double gain=eqGain.initial,double q=eqQ.initial){
 const ModuleConfig cfg{f.name,value,mix,gain,q};
 for(size_t channels:{1u,2u})for(double ratio:{.2,1.,3.}){
  if(spatial(f)&&ratio!=1)continue;
  BlockChain chain(std::span(&cfg,1),channels,sr);
  const double hz=spatial(f)?1000:std::min(value*ratio,sr*.42);
  const C H=spatial(f)?C(1):response(f,hz,sr,value,gain,q),mixed=1.+mix*(H-1.);
  std::array<double,257> l{},r{};std::array<double*,2> ptr{l.data(),r.data()};
  const size_t settle=static_cast<size_t>(sr*.4),total=settle+2048;
  for(size_t at=0;at<total;){
   const auto n=std::min<size_t>(at%2?113:257,total-at);
   for(size_t i=0;i<n;++i){const double phase=2*pi*hz*(at+i)/sr;l[i]=.17*std::cos(phase);r[i]=.11*std::sin(phase+.3);}
   if(!chain.process(std::span(ptr.data(),channels),n))throw std::runtime_error("processing failed");
   for(size_t i=0;i<n;++i)if(at+i>=settle){
    const double phase=2*pi*hz*(at+i)/sr,L=.17*std::cos(phase),R=.11*std::sin(phase+.3);
    double eL=.17*std::real(mixed*std::polar(1.,phase)),eR=.11*std::real(mixed*std::polar(1.,phase+.3-pi/2));
    if(spatial(f)){
     eL=L;eR=R;
     if(channels==2){
      if(std::string_view(f.name)=="stereo_width"){const double same=(1+value)/2,cross=(1-value)/2;eL=(1-mix)*L+mix*(same*L+cross*R);eR=(1-mix)*R+mix*(cross*L+same*R);}
      else{eL=L*(1-mix*(value>0?value:0));eR=R*(1+mix*(value<0?value:0));}
     }
    }
    if(!equal(l[i],eL,peak)||(channels==2&&!equal(r[i],eR,peak)))return false;
   }
   at+=n;
  }
 }
 return true;
}
void partition(const Fixture& f,double rate){
 ModuleConfig cfg{f.name,f.value,.4};BlockChain a(std::span(&cfg,1),2,rate),b(std::span(&cfg,1),2,rate);
 std::array<double,1024> l{},r{},x{},y{};for(size_t i=0;i<l.size();++i){l[i]=.2*std::sin(i*.15);r[i]=.1*std::cos(i*.09);}x=l;y=r;
 std::array<double*,2> p{l.data(),r.data()},q{x.data(),y.data()};
 std::vector<Event> events{{17,0,Parameter::value,f.other},{127,0,Parameter::mix,.8},{511,0,Parameter::value,f.value,true}};
 if(chipdip::Stage::hasEqGain(f.name))events.push_back({600,0,Parameter::gain,-12});
 if(chipdip::Stage::hasEqQ(f.name)){events.push_back({650,0,Parameter::q,2.5});events.push_back({770,0,Parameter::q,.4,true});}
 if(!a.process(p,1024,events))throw std::runtime_error("automation failed");
 size_t next=0;for(size_t at=0;at<1024;){const size_t n=std::min<size_t>(73,1024-at);std::array<Event,6> shifted{};size_t count=0;
  while(next<events.size()&&events[next].offset<at+n){shifted[count]=events[next++];shifted[count++].offset-=at;}
  q={x.data()+at,y.data()+at};if(!b.process(q,n,std::span(shifted.data(),count)))throw std::runtime_error("partition failed");at+=n;
 }
 for(size_t i=0;i<1024;++i)if(!std::isfinite(l[i])||!std::isfinite(r[i])||l[i]!=x[i]||r[i]!=y[i])throw std::runtime_error("automation partition mismatch");
 a.reset();b.reset();l.fill(.125);r.fill(-.0625);x=l;y=r;p={l.data(),r.data()};q={x.data(),y.data()};
 if(!a.process(p,1024)||!b.process(q,1024)||l!=x||r!=y)throw std::runtime_error("reset parity");
 const auto saved=l;Event bad{0,0,Parameter::mix,std::numeric_limits<double>::quiet_NaN()};
 if(a.process(p,1024,std::span(&bad,1))||l!=saved)throw std::runtime_error("invalid event changed audio");
 for(auto param:{Parameter::gain,Parameter::q}){bad={0,0,param,99};if(a.process(p,1024,std::span(&bad,1))||l!=saved)throw std::runtime_error("invalid EQ event changed audio");}
}
}
int main(int argc,char** argv){try{
 if(argc!=2)throw std::runtime_error("one module fixture required");
 const auto f=std::find_if(fixtures.begin(),fixtures.end(),[&](auto x){return std::string_view(x.name)==argv[1];});
 if(f==fixtures.end())throw std::runtime_error("unknown fixture");
 double peak=0;
 for(double sr:{44100.,48000.,96000.,384000.})for(double v:{f->value,f->other})for(double mix:{1.,.25,0.}){
  if(!golden(*f,sr,v,mix,peak)){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<f->name<<" rate="<<sr<<" value="<<v<<" mix="<<mix<<" peak error="<<peak<<"\n";return 42;}
 }
 for(double sr:{44100.,48000.,96000.,384000.}){
  if(chipdip::Stage::hasEqQ(f->name)){
   for(double q:{.25,2.5,8.})for(double gain:{-18.,0.,18.}){
    if(!chipdip::Stage::hasEqGain(f->name)&&gain!=0)continue;
    const double g=chipdip::Stage::hasEqGain(f->name)?gain:eqGain.initial;
    if(!golden(*f,sr,f->value,.65,peak,g,q)){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<f->name<<" gain="<<g<<" Q="<<q<<" peak error="<<peak<<"\n";return 42;}
   }
  }
  partition(*f,sr);
 }
 std::cout<<"PASS BC09-01 "<<f->name<<" independent golden + automation partition/reset; peak error "<<peak<<"\n";return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
