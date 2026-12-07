#pragma once
#include <algorithm>
#include <cmath>
#include <numbers>
#include <stdexcept>
#include <string>
#include <vector>
#include <utility>
namespace chipdip {
inline double db(double x){return 20.0*std::log10(std::max(x,1e-12));}
inline double linear(double x){return std::pow(10.0,x/20.0);}
struct Stage{
 enum class Kind{gain,lowpass,saturation,highpass,compressor,limiter,gate,delay,tremolo,chorus,ambience};
 Kind kind; double value,state=0,coefficient=0,envelope=0,phase=0,rate=0,attack=0,release=0;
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
   default:return false;
  }
  value=v;return true;
 }
 void reset()noexcept{state=envelope=phase=0;cursor=0;std::fill(buffer.begin(),buffer.end(),0);}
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
