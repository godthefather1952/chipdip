#pragma once
#include "dsp.hpp"
#include "module_registry.hpp"
#include <array>
#include <span>
#include <cstdint>
namespace chipdip::v2 {
// Prepared control-thread objects. No host exposure yet. Planar mono/stereo,
// bounded sample-offset events; value and wet mix share one timeline per module.
struct ModuleConfig { std::string kind; double value,mix=1; };
enum class Parameter : uint8_t { value,mix };
struct Event { size_t offset,module; Parameter parameter; double target; };
struct Ramp {
 double current,target,step=0; size_t left=0;
 explicit Ramp(double v):current(v),target(v){}
 void set(double v,size_t frames) noexcept {
  target=v;if(!frames||v==current){current=v;step=0;left=0;return;}
  left=frames;step=(v-current)/static_cast<double>(frames);
 }
 double next() noexcept {if(left){if(--left)current+=step;else current=target;}return current;}
};
class BlockChain {
 struct Module {
  ModuleSpec spec; Ramp value,mix; std::vector<Stage> channels;
  Module(const ModuleConfig& c,const ModuleSpec& s,size_t n,double rate):spec(s),value(c.value),mix(c.mix){
   channels.reserve(n);for(size_t i=0;i<n;++i)channels.emplace_back(c.kind,c.value,rate);
  }
 };
 std::vector<Module> modules; size_t count; double rate;
 static bool valid(double x,const ParameterSpec& p) noexcept {return std::isfinite(x)&&x>=p.min&&x<=p.max;}
 bool validValue(double x,const ModuleSpec& s) const noexcept {
  return valid(x,s.value)&&((s.kind!="lowpass"&&s.kind!="highpass")||x<rate/2);
 }
 size_t rampFrames(const ParameterSpec& s) const noexcept {return static_cast<size_t>(std::lround(rate*s.smoothingMs/1000));}
public:
 static constexpr size_t maxFrames=8192,maxEvents=4096,maxModules=16;
 BlockChain(std::span<const ModuleConfig> config,size_t channels,double sr):count(channels),rate(sr){
  if(count<1||count>2||!std::isfinite(rate)||rate<8000||rate>192000||config.size()>maxModules)throw std::invalid_argument("invalid block configuration");
  modules.reserve(config.size());
  for(const auto& c:config){auto s=std::find_if(registry.begin(),registry.end(),[&](const auto& x){return x.kind==c.kind;});
   if(s==registry.end()||!validValue(c.value,*s)||!valid(c.mix,s->mix))throw std::invalid_argument("invalid module configuration");
   modules.emplace_back(c,*s,count,rate);
  }
 }
 void reset() noexcept {for(auto& m:modules){for(auto& s:m.channels)s.reset();m.value.set(m.value.target,0);m.mix.set(m.mix.target,0);for(auto& s:m.channels)s.setRealtimeValue(m.value.current);}}
 bool process(std::span<double*> audio,size_t frames,std::span<const Event> events={}) noexcept {
  if(audio.size()!=count||frames>maxFrames||events.size()>maxEvents)return false;
  for(auto* p:audio)if(!p)return false;
  if(count==2&&audio[0]==audio[1])return false;
  size_t previous=0;
  for(const auto& e:events){
   if(e.offset>=frames||e.offset<previous||e.module>=modules.size())return false;
   const auto& m=modules[e.module];previous=e.offset;
   if(e.parameter==Parameter::value){if(!validValue(e.target,m.spec))return false;}
   else if(e.parameter==Parameter::mix){if(!valid(e.target,m.spec.mix))return false;}
   else return false;
  }
  // Reject bad input before any state or samples are changed.
  for(auto* p:audio)for(size_t i=0;i<frames;++i)if(!std::isfinite(p[i]))return false;
  size_t at=0;
  for(size_t i=0;i<frames;++i){
   while(at<events.size()&&events[at].offset==i){const auto& e=events[at++];auto& m=modules[e.module];
    if(e.parameter==Parameter::value)m.value.set(e.target,rampFrames(m.spec.value));else m.mix.set(e.target,rampFrames(m.spec.mix));
   }
   for(auto& m:modules){
    const double value=m.value.next(),mix=m.mix.next();
    for(size_t ch=0;ch<count;++ch){
     auto& stage=m.channels[ch];if(stage.value!=value)stage.setRealtimeValue(value);
     const double x=audio[ch][i],wet=stage.process(x);
     // Branch at unity to preserve legacy sample bits; keep state warm at zero.
     audio[ch][i]=mix==1?wet:mix==0?x:x+(wet-x)*mix;
    }
   }
  }
  return true;
 }
};
}
