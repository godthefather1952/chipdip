#pragma once
#include <algorithm>
#include <cmath>
#include <numbers>
#include <stdexcept>
#include <string>
#include <string_view>
#include <vector>
#include <utility>
namespace chipdip {
inline double db(double x){return 20.0*std::log10(std::max(x,1e-12));}
inline double linear(double x){return std::pow(10.0,x/20.0);}
struct Stage{
 enum class Kind{gain,lowpass,saturation,highpass,compressor,limiter,gate,delay,tremolo,chorus,ambience,dc_blocker,stereo_width,stereo_balance,low_shelf,high_shelf,parametric_bell,notch,bandpass,allpass};
 Kind kind; double value,state=0,coefficient=0,envelope=0,phase=0,rate=0,attack=0,release=0;
 // New filters: normalized bilinear-transform coefficients, transposed direct form II.
 double b0=1,b1=0,b2=0,a1=0,a2=0,z1=0,z2=0;
 double gainDb=6,quality=0.7071067811865476;
 static bool isFrequency(std::string_view name) noexcept {
  return name=="lowpass"||name=="highpass"||name=="dc_blocker"||name=="low_shelf"||name=="high_shelf"||name=="parametric_bell"||name=="notch"||name=="bandpass"||name=="allpass";
 }
 static bool hasEqGain(std::string_view name) noexcept {
  return name=="low_shelf"||name=="high_shelf"||name=="parametric_bell";
 }
 static bool hasEqQ(std::string_view name) noexcept {
  return hasEqGain(name)||name=="notch"||name=="bandpass"||name=="allpass";
 }
 // Analog numerator/denominator coefficients in descending powers of s,
 // bilinear transformed with a prewarped frequency. No state or history reset.
 void biquad(double n2,double n1,double n0,double d2,double d1,double d0,double k) noexcept {
  const double k2=k*k,inv=1/(d2+d1*k+d0*k2);
  b0=(n2+n1*k+n0*k2)*inv;b1=2*(n0*k2-n2)*inv;b2=(n2-n1*k+n0*k2)*inv;
  a1=2*(d0*k2-d2)*inv;a2=(d2-d1*k+d0*k2)*inv;
 }
 bool filter(double f) noexcept {
  const double lo=kind==Kind::dc_blocker?5:40,hi=kind==Kind::dc_blocker?100:18000;
  if(!std::isfinite(f)||f<lo||f>hi||f>=rate/2)return false;
  const double k=std::tan(std::numbers::pi*(f/rate));
  if(!(k>0)||!std::isfinite(k))return false;
  if(kind==Kind::dc_blocker){
   const double inv=1/(1+k);a1=(k-1)*inv;a2=b2=0;b0=inv;b1=-inv;
  }else if(kind==Kind::low_shelf||kind==Kind::high_shelf||kind==Kind::parametric_bell){
   const double A=std::pow(10.,gainDb/40.),d=std::sqrt(A)/quality;
   if(kind==Kind::low_shelf)biquad(A,A*d,A*A,A,d,1,k);
   else if(kind==Kind::high_shelf)biquad(A*A,A*d,A,1,d,A,k);
   else biquad(1,A/quality,1,1,1/(A*quality),1,k);
  }else{
   const double k2=k*k,d=k/quality,inv=1/(1+d+k2);
   a1=2*(k2-1)*inv;a2=(1-d+k2)*inv;
   if(kind==Kind::notch){b0=b2=(1+k2)*inv;b1=a1;}
   else if(kind==Kind::bandpass){b0=d*inv;b1=0;b2=-b0;}
   else{b0=a2;b1=a1;b2=1;}
  }
  return true;
 }
 bool setRealtimeEq(double f,double gain,double q) noexcept {
  if(!std::isfinite(gain)||gain<-18||gain>18||!std::isfinite(q)||q<.25||q>8)return false;
  const double oldGain=gainDb,oldQ=quality;gainDb=gain;quality=q;
  if(!filter(f)){gainDb=oldGain;quality=oldQ;return false;}
  value=f;return true;
 }
 std::vector<double> buffer; size_t cursor=0,delaySamples=0;
 // Explicit resource limit, not a sample-rate ceiling. Check before integer conversion/allocation.
 static constexpr size_t maxHistorySamples=8u*1024u*1024u;
 static size_t historySamples(const std::string& name,double sr){
  if(!std::isfinite(sr)||sr<=0)throw std::invalid_argument("invalid sample rate");
  double n=0;if(name=="delay")n=std::ceil(sr*.1)+1;else if(name=="chorus")n=std::ceil(sr*.025)+2;else if(name=="ambience")n=std::max(1.,std::round(sr*.037));
  if(!std::isfinite(n)||n>maxHistorySamples)throw std::invalid_argument("DSP history resource limit");return static_cast<size_t>(n);
 }
 Stage(const std::string& name,double v,double sr):value(v),rate(sr){
  if(!std::isfinite(v)||!std::isfinite(sr)||sr<=0||(name!="gain"&&sr<8000))throw std::invalid_argument("invalid stage");
  if(name=="gain"&&v>=-36&&v<=12){kind=Kind::gain;coefficient=linear(v);}
  else if((name=="lowpass"||name=="highpass")&&v>=40&&v<=18000&&v<sr/2){kind=name=="lowpass"?Kind::lowpass:Kind::highpass;coefficient=1-std::exp(-2*std::numbers::pi*v/sr);}
  else if(name=="saturation"&&v>=1&&v<=8){kind=Kind::saturation;coefficient=1/std::tanh(v);}
  else if((name=="compressor"||name=="gate")&&v>=-60&&v<=0){kind=name=="compressor"?Kind::compressor:Kind::gate;coefficient=linear(v);attack=std::exp(-1/(.005*sr));release=std::exp(-1/(.05*sr));}
  else if(name=="limiter"&&v>=-24&&v<=0){kind=Kind::limiter;coefficient=linear(v);}
  else if(name=="delay"&&v>=1&&v<=100){kind=Kind::delay;buffer.assign(historySamples(name,sr),0);delaySamples=std::max<size_t>(1,std::lround(sr*v/1000));}
  else if((name=="tremolo"||name=="chorus")&&v>=.1&&v<=10){kind=name=="tremolo"?Kind::tremolo:Kind::chorus;coefficient=2*std::numbers::pi*v/sr;if(kind==Kind::chorus)buffer.assign(historySamples(name,sr),0);}
  else if(name=="ambience"&&v>=0&&v<=.75){kind=Kind::ambience;buffer.assign(historySamples(name,sr),0);}
  else if(name=="stereo_width"&&v>=0&&v<=2)kind=Kind::stereo_width;
  else if(name=="stereo_balance"&&v>=-1&&v<=1)kind=Kind::stereo_balance;
  else if(isFrequency(name)&&name!="lowpass"&&name!="highpass"){
   if(name=="dc_blocker")kind=Kind::dc_blocker;else if(name=="low_shelf")kind=Kind::low_shelf;else if(name=="high_shelf")kind=Kind::high_shelf;
   else if(name=="parametric_bell")kind=Kind::parametric_bell;else if(name=="notch")kind=Kind::notch;else if(name=="bandpass")kind=Kind::bandpass;else kind=Kind::allpass;
   if(!filter(v))throw std::invalid_argument("invalid filter frequency");
  }
  else throw std::invalid_argument("unsupported stage or range");
 }
 // Update bounded parameters without allocation or resetting history.
 bool setRealtimeValue(double v) noexcept{
  if(!std::isfinite(v))return false;
  switch(kind){
   case Kind::gain:if(v<-36||v>12)return false;coefficient=linear(v);break;
   case Kind::lowpass:case Kind::highpass:if(v<40||v>18000||v>=rate/2)return false;coefficient=1-std::exp(-2*std::numbers::pi*v/rate);break;
   case Kind::saturation:if(v<1||v>8)return false;coefficient=1/std::tanh(v);break;
   case Kind::compressor:case Kind::gate:if(v<-60||v>0)return false;coefficient=linear(v);break;
   case Kind::limiter:if(v<-24||v>0)return false;coefficient=linear(v);break;
   case Kind::delay:if(v<1||v>100)return false;delaySamples=std::max<size_t>(1,std::lround(rate*v/1000));break;
   case Kind::tremolo:case Kind::chorus:if(v<.1||v>10)return false;coefficient=2*std::numbers::pi*v/rate;break;
   case Kind::ambience:if(v<0||v>.75)return false;break;
   case Kind::stereo_width:if(v<0||v>2)return false;break;
   case Kind::stereo_balance:if(v<-1||v>1)return false;break;
   case Kind::dc_blocker:case Kind::low_shelf:case Kind::high_shelf:case Kind::parametric_bell:case Kind::notch:case Kind::bandpass:case Kind::allpass:if(!filter(v))return false;break;
   default:return false;
  }
  value=v;return true;
 }
 void reset()noexcept{state=envelope=phase=z1=z2=0;cursor=0;std::fill(buffer.begin(),buffer.end(),0);}
 double follow(double x)noexcept{const double a=std::abs(x),c=a>envelope?attack:release;envelope=c*envelope+(1-c)*a;return envelope;}
 double advancePhase()noexcept{const double p=phase;phase+=coefficient;if(phase>=2*std::numbers::pi)phase-=2*std::numbers::pi;return p;}
 double delayed(double x,double feedback)noexcept{const double y=buffer[cursor];buffer[cursor]=x+y*feedback;cursor=(cursor+1)%buffer.size();return y;}
 double process(double x) noexcept{
  switch(kind){
   case Kind::gain:return x*coefficient;
   case Kind::lowpass:state+=coefficient*(x-state);return state;
   case Kind::highpass:state+=coefficient*(x-state);return x-state;
   case Kind::saturation:return std::tanh(x*value)*coefficient;
   case Kind::compressor:{const double e=follow(x);return x*(e>coefficient?std::pow(coefficient/e,.75):1);}
   case Kind::limiter:return std::clamp(x,-coefficient,coefficient);
   case Kind::gate:return follow(x)>=coefficient?x:0;
   case Kind::delay:{const auto tap=(cursor+buffer.size()-delaySamples)%buffer.size();const double y=buffer[tap];buffer[cursor]=x+.25*y;cursor=(cursor+1)%buffer.size();return .75*x+.25*y;}
   case Kind::tremolo:return x*(.75+.25*std::sin(advancePhase()));
   case Kind::chorus:{
    const double samples=rate*(.015+.005*std::sin(advancePhase()));
    const double index=static_cast<double>(cursor)+buffer.size()-samples;
    const size_t whole=static_cast<size_t>(index),a=whole%buffer.size(),b=(a+1)%buffer.size();
    const double fraction=index-whole,y=buffer[a]*(1-fraction)+buffer[b]*fraction;
    buffer[cursor]=x;cursor=(cursor+1)%buffer.size();return .65*x+.35*y;
   }
   case Kind::ambience:return .8*x+.2*delayed(x,value);
   case Kind::dc_blocker:case Kind::low_shelf:case Kind::high_shelf:case Kind::parametric_bell:case Kind::notch:case Kind::bandpass:case Kind::allpass:{
    const double y=b0*x+z1;z1=b1*x-a1*y+z2;z2=b2*x-a2*y;return y;
   }
   // Scalar mono interpretation: stereo-only stages are identity.
   case Kind::stereo_width:case Kind::stereo_balance:return x;
  }
  return 0;
 }
};
struct Metrics{
 double sum=0,peak=0;size_t n=0;
 void push(double x){sum+=x*x;peak=std::max(peak,std::abs(x));++n;}
 double rmsDb()const{return db(std::sqrt(sum/std::max<size_t>(1,n)));}
 double peakDb()const{return db(peak);}
};
}
