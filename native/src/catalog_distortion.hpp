#pragma once
// D06 proposed opt-in distortion controls. No registry/parameter IDs allocated.
#include "dsp.hpp"
#include "catalog_oversampling.hpp"
#include <array>
#include <cmath>
#include <stdexcept>
namespace chipdip::d06 {
struct Curve {
 static constexpr size_t points=17;
 using Knots=std::array<double,points>;
 static constexpr Knots identity()noexcept{Knots a{};for(size_t i=0;i<points;++i)a[i]=double(i)/8-1;return a;}
private:
 Knots knots=identity();
public:
 static bool valid(const Knots& k)noexcept{if(k[8]!=0)return false;for(double y:k)if(!bounded(y,-1,1))return false;return true;}
 bool set(const Knots& k)noexcept{if(!valid(k))return false;knots=k;return true;}
 const Knots& settings()const noexcept{return knots;}
 // Bounded interpolation with flat extrapolation; trusted finite input.
 double process(double x)const noexcept{
  if(x<=-1)return knots.front();if(x>=1)return knots.back();
  const double t=(x+1)*8;const auto i=static_cast<size_t>(t);const double a=t-double(i);
  if(i>=points-1)return knots.back();
  return knots[i]+a*(knots[i+1]-knots[i]);
 }
};
class ToneOverdrive {
 Stage drive;double rate,cutoff=4000,tone=0,coefficient=0,low=0;
public:
 ToneOverdrive(double sr,double db=12):drive("overdrive",db,sr),rate(sr){
  if(!bounded(sr,44100,3072000))throw std::invalid_argument("D06 tone rate");
  set(db,4000,0);
 }
 bool set(double db,double hz,double amount)noexcept{
  if(!bounded(db,0,36)||!bounded(hz,500,16000)||hz>=rate/2||!bounded(amount,0,1))return false;
  if(drive.value!=db)drive.setRealtimeValue(db);
  if(hz!=cutoff||coefficient==0){cutoff=hz;coefficient=-std::expm1(-2*std::numbers::pi*hz/rate);}tone=amount;return true;
 }
 void reset()noexcept{drive.reset();low=0;}
 double process(double x)noexcept{
  const double wet=drive.process(x);low+=coefficient*(wet-low);
  return tone==0?wet:tone==1?low:wet+tone*(low-wet);
 }
};
class HeldCrusher {
 Stage quantizer,hold;double holdMix=0;
public:
 HeldCrusher(double sr,double bits=8,double hz=8000,double amount=0):quantizer("bitcrusher",bits,sr),hold("sample_rate_reducer",hz,sr){
  if(!bounded(sr,44100,768000)||!set(bits,hz,amount))throw std::invalid_argument("D06 crusher settings");
 }
 bool set(double bits,double hz,double amount)noexcept{
  if(!bounded(bits,1,16)||!bounded(hz,100,48000)||!bounded(amount,0,1))return false;
  if(quantizer.value!=bits)quantizer.setRealtimeValue(bits);
  if(hold.value!=hz)hold.setRealtimeValue(hz);holdMix=amount;return true;
 }
 void reset()noexcept{quantizer.reset();hold.reset();}
 double process(double x)noexcept{
  const double q=quantizer.process(x),held=hold.process(q);
  return holdMix==0?q:holdMix==1?held:q+holdMix*(held-q);
 }
};
}
