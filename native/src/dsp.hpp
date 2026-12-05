#pragma once
#include <algorithm>
#include <cmath>
#include <numbers>
#include <stdexcept>
#include <string>
#include <vector>
namespace chipdip {
inline double db(double x){return 20.0*std::log10(std::max(x,1e-12));}
inline double linear(double x){return std::pow(10.0,x/20.0);}
struct Stage{
 enum class Kind{gain,lowpass,saturation};
 Kind kind; double value; double state=0; double coefficient=0;
 Stage(const std::string& name,double v,double sr):value(v){
  if(!std::isfinite(v)||!std::isfinite(sr)||sr<8000) throw std::invalid_argument("invalid stage");
  if(name=="gain"&&v>=-36&&v<=12){kind=Kind::gain;coefficient=linear(v);}
  else if(name=="lowpass"&&v>=40&&v<=18000&&v<sr/2){kind=Kind::lowpass;coefficient=1-std::exp(-2*std::numbers::pi*v/sr);}
  else if(name=="saturation"&&v>=1&&v<=8){kind=Kind::saturation;coefficient=1/std::tanh(v);}
  else throw std::invalid_argument("unsupported stage or range");
 }
 double process(double x) noexcept{
  switch(kind){
   case Kind::gain:return x*coefficient;
   case Kind::lowpass:state+=coefficient*(x-state);return state;
   case Kind::saturation:return std::tanh(x*value)*coefficient;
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
