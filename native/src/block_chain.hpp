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
struct Event { size_t offset,module; Parameter parameter; double target; bool immediate=false; };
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
  // Delay automation crossfades two fixed taps. Rapid retargets coalesce until the current fade ends.
  double delayTarget,fadeTarget; size_t fadeLeft=0,fadeTotal=0;
  void request(double v) noexcept {delayTarget=v;}
  void beginDelay(size_t frames) noexcept {
   if(!fadeLeft&&delayTarget!=value.current){fadeTarget=delayTarget;fadeTotal=fadeLeft=std::max<size_t>(1,frames);}
  }
  double delaySample(Stage& stage,double x) noexcept {
   if(!fadeLeft)return stage.process(x);
   const auto next=std::max<size_t>(1,std::lround(stage.rate*fadeTarget/1000));
   const auto a=(stage.cursor+stage.buffer.size()-stage.delaySamples)%stage.buffer.size();
   const auto b=(stage.cursor+stage.buffer.size()-next)%stage.buffer.size();
   const double w=static_cast<double>(fadeTotal-fadeLeft+1)/fadeTotal;
   const double y=stage.buffer[a]+(stage.buffer[b]-stage.buffer[a])*w;
   stage.buffer[stage.cursor]=x+.25*y;stage.cursor=(stage.cursor+1)%stage.buffer.size();return .75*x+.25*y;
  }
  void endDelay() noexcept {if(fadeLeft&&!--fadeLeft){value.set(fadeTarget,0);for(auto& s:channels)s.setRealtimeValue(fadeTarget);}}
  Module(const ModuleConfig& c,const ModuleSpec& s,size_t n,double rate):spec(s),value(c.value),mix(c.mix),delayTarget(c.value),fadeTarget(c.value){
   channels.reserve(n);for(size_t i=0;i<n;++i)channels.emplace_back(c.kind,c.value,rate);
  }
 };
 std::vector<Module> modules; size_t count; double rate;
 static bool valid(double x,const ParameterSpec& p) noexcept {return std::isfinite(x)&&x>=p.min&&x<=p.max;}
 bool validValue(double x,const ModuleSpec& s) const noexcept {
  return valid(x,s.value)&&(!Stage::isFrequency(s.kind)||x<rate/2);
 }
 size_t rampFrames(const ParameterSpec& s) const noexcept {const double n=rate*(s.smoothingMs/1000); // finite even at DBL_MAX for the registered ramps
  constexpr size_t limit=static_cast<size_t>(-1)/2;
  return n>=static_cast<double>(limit)?limit:static_cast<size_t>(std::round(n));}
public:
 static constexpr size_t maxFrames=8192,maxEvents=4096,maxModules=16;
 BlockChain(std::span<const ModuleConfig> config,size_t channels,double sr):count(channels),rate(sr){
  if(count<1||count>2||!std::isfinite(rate)||rate<=0||config.size()>maxModules)throw std::invalid_argument("invalid block configuration");
  size_t history=0;
  for(const auto& c:config){const size_t n=Stage::historySamples(c.kind,rate);if(n>(Stage::maxHistorySamples-history)/count)throw std::invalid_argument("block history resource limit");history+=n*count;}
  modules.reserve(config.size());
  for(const auto& c:config){auto s=std::find_if(registry.begin(),registry.end(),[&](const auto& x){return x.kind==c.kind;});
   if(s==registry.end()||!validValue(c.value,*s)||!valid(c.mix,s->mix))throw std::invalid_argument("invalid module configuration");
   modules.emplace_back(c,*s,count,rate);
  }
 }
 void reset() noexcept {for(auto& m:modules){for(auto& s:m.channels)s.reset();m.value.set(m.spec.kind=="delay"?m.delayTarget:m.value.target,0);m.fadeLeft=0;m.mix.set(m.mix.target,0);for(auto& s:m.channels)s.setRealtimeValue(m.value.current);}}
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
    if(e.parameter==Parameter::value){if(m.spec.kind=="delay")m.request(e.target);else m.value.set(e.target,e.immediate?0:rampFrames(m.spec.value));}else m.mix.set(e.target,e.immediate?0:rampFrames(m.spec.mix));
   }
   for(auto& m:modules){
    const bool delay=m.spec.kind=="delay";if(delay)m.beginDelay(rampFrames(m.spec.value));
    const double value=m.value.next(),mix=m.mix.next();
    if(m.spec.kind=="stereo_width"||m.spec.kind=="stereo_balance"){
     if(count==2){
      const double l=audio[0][i],r=audio[1][i];
      double wl=l,wr=r;
      if(m.spec.kind=="stereo_width"){const double mid=(l+r)*.5,side=(l-r)*.5;wl=mid+value*side;wr=mid-value*side;}
      else{wl=l*(1-std::max(0.,value));wr=r*(1+std::min(0.,value));}
      // Preserve exact identity at neutral and dry settings.
      if(mix!=0&&!(m.spec.kind=="stereo_width"?value==1:value==0)){audio[0][i]=mix==1?wl:l+(wl-l)*mix;audio[1][i]=mix==1?wr:r+(wr-r)*mix;}
     }
     continue;
    }
    for(size_t ch=0;ch<count;++ch){
     auto& stage=m.channels[ch];if(!delay&&stage.value!=value)stage.setRealtimeValue(value);
     const double x=audio[ch][i],wet=delay?m.delaySample(stage,x):stage.process(x);
     // Branch at unity to preserve legacy sample bits; keep state warm at zero.
     audio[ch][i]=mix==1?wet:mix==0?x:x+(wet-x)*mix;
    }
    if(delay)m.endDelay();
   }
  }
  return true;
 }
};
}
