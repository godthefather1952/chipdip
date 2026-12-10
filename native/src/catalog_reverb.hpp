#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <numbers>
#include <optional>
#include <stdexcept>
#include <string_view>
#include <vector>

// CHIPDIP original 8-line, stereo feedback delay network. Control-thread
// preparation only; frame processing owns no dynamic allocation or I/O.
namespace chipdip::reverb {
enum class Kind { plate, room, hall };
using Frame = std::array<double,2>;
using Lines = std::array<double,8>;
inline std::optional<Kind> kindFor(std::string_view name) noexcept {
 if(name=="plate_reverb")return Kind::plate;
 if(name=="room_reverb")return Kind::room;
 if(name=="hall_reverb")return Kind::hall;
 return {};
}
inline std::array<double,8> lineMilliseconds(Kind k) noexcept {
 switch(k){
  case Kind::plate:return {11,13,17,19,23,29,31,37};
  case Kind::room:return {13,17,21,25,29,31,37,41};
  case Kind::hall:return {37,43,53,61,71,79,89,101};
 }return {};
}
inline bool prime(size_t n) noexcept {
 if(n<2)return false;
 for(size_t d=2;d<=n/d;++d)if(n%d==0)return false;
 return true;
}
inline size_t frames(double rate,double ms) noexcept {return std::max<size_t>(1,static_cast<size_t>(std::llround(rate*ms/1000)));}
struct Layout {
 std::array<size_t,8> lines{};
 std::array<size_t,3> diffusion{};
 std::array<size_t,4> early{};
 size_t predelay=0,earlySize=0,stages=0;
 Layout(Kind k,double rate){
  if(!std::isfinite(rate)||rate<8000||rate>768000)throw std::invalid_argument("reverb sample rate");
  const auto ms=lineMilliseconds(k);size_t previous=1;
  for(size_t i=0;i<8;++i){size_t d=std::max(previous+1,frames(rate,ms[i]));while(!prime(d))++d;lines[i]=previous=d;}
  if(k==Kind::plate){stages=3;diffusion={frames(rate,2.1),frames(rate,3.7),frames(rate,5.3)};}
  else if(k==Kind::room){stages=1;diffusion={frames(rate,2.9),0,0};early={frames(rate,3.1),frames(rate,5.9),frames(rate,11.3),frames(rate,17.7)};earlySize=early.back();}
  else{stages=2;diffusion={frames(rate,4.3),frames(rate,7.1),0};predelay=frames(rate,23);}
 }
 size_t samples(size_t channels)const noexcept {
  size_t n=0;for(auto d:lines)n+=d;size_t per=predelay+earlySize;for(auto d:diffusion)per+=d;return n+channels*per;
 }
};
inline size_t historySamples(Kind k,double rate,size_t channels){return Layout(k,rate).samples(channels);}
struct Delay {
 std::vector<double> data;size_t at=0;
 void prepare(size_t n){data.assign(n,0);at=0;}
 double front()const noexcept{return data[at];}
 double tap(size_t d)const noexcept{return data[(at+data.size()-d)%data.size()];}
 void push(double v)noexcept{data[at]=v;if(++at==data.size())at=0;}
 double exchange(double v)noexcept{const double z=front();push(v);return z;}
 void reset()noexcept{std::fill(data.begin(),data.end(),0.);at=0;}
};
class Processor {
 static constexpr double norm=.3535533905932737622;
 static constexpr double diffusionGain=.55;
 Kind kind;double rate;size_t channels;Layout layout;
 std::array<Delay,8> line;
 std::array<std::array<Delay,3>,2> diffuser;
 std::array<Delay,2> early,predelay;
 Lines gains{},low{};
 double pole,rt60=0;
 static double sign(size_t n,size_t row)noexcept{size_t bits=n&row;return ((bits^(bits>>1)^(bits>>2))&1)?-1.:1.;}
 static void hadamard(Lines& v)noexcept{
  for(size_t stride=1;stride<8;stride*=2)for(size_t i=0;i<8;i+=2*stride)for(size_t j=0;j<stride;++j){const double a=v[i+j],b=v[i+j+stride];v[i+j]=a+b;v[i+j+stride]=a-b;}
  for(auto& x:v)x*=norm;
 }
 static double allpass(Delay& delay,double x)noexcept{const double z=delay.front(),w=x+diffusionGain*z;delay.push(w);return z-diffusionGain*w;}
public:
 Processor(Kind k,double sampleRate,size_t n):kind(k),rate(sampleRate),channels(n),layout(k,sampleRate),pole(-std::expm1(-2*std::numbers::pi*3000/sampleRate)){
  if(n<1||n>2)throw std::invalid_argument("reverb channels");
  for(size_t i=0;i<8;++i)line[i].prepare(layout.lines[i]);
  for(size_t c=0;c<n;++c){for(size_t j=0;j<layout.stages;++j)diffuser[c][j].prepare(layout.diffusion[j]);if(layout.earlySize)early[c].prepare(layout.earlySize);if(layout.predelay)predelay[c].prepare(layout.predelay);}
 }
 void reset()noexcept{for(auto& d:line)d.reset();for(auto& ch:diffuser)for(auto& d:ch)d.reset();for(auto& d:early)d.reset();for(auto& d:predelay)d.reset();low.fill(0.);}
 Frame process(Frame x,double decay,double damping)noexcept{
  if(decay!=rt60){rt60=decay;for(size_t i=0;i<8;++i)gains[i]=std::pow(10.,-3.*double(layout.lines[i])/(rt60*rate));}
  Frame reflected{},input{};
  if(kind==Kind::room){
   for(size_t c=0;c<channels;++c){const size_t other=channels==2?1-c:c;reflected[c]=.32*early[c].tap(layout.early[0])+.22*early[other].tap(layout.early[1])-.15*early[c].tap(layout.early[2])+.11*early[other].tap(layout.early[3]);}
   for(size_t c=0;c<channels;++c)early[c].push(x[c]);
  }
  for(size_t c=0;c<channels;++c){double u=layout.predelay?predelay[c].exchange(x[c]):x[c];for(size_t j=0;j<layout.stages;++j)u=allpass(diffuser[c][j],u);input[c]=u;}
  Lines tap{},loop{};Frame wet=reflected;
  for(size_t i=0;i<8;++i){tap[i]=line[i].front();low[i]+=pole*(tap[i]-low[i]);loop[i]=gains[i]*(tap[i]+damping*(low[i]-tap[i]));wet[0]+=.6*norm*sign(i,5)*tap[i];wet[1]+=.6*norm*sign(i,6)*tap[i];}
  hadamard(loop);
  for(size_t i=0;i<8;++i)line[i].push(loop[i]+.35*norm*(input[0]+sign(i,3)*input[1]));
  return wet;
 }
};
}
