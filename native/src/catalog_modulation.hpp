#pragma once
// D07 temporary local parameter boundary; uses the same Stage implementation as BlockChain.
#include "dsp.hpp"
#include <span>
#include <functional>
namespace chipdip::d07 {
using Frame=std::array<double,2>;
struct Params {double rate,depth,feedback,mix;bool operator==(const Params&)const=default;};
inline Params defaults(std::string_view k){
 if(k=="chorus")return {.8,5,.5,1};
 if(k=="flanger")return {.3,2.25,.5,1};
 if(k=="phaser")return {.5,1.5,.5,1};
 if(k=="tremolo")return {3,.5,.5,1};
 if(k=="vibrato")return {5,3,.5,1};
 if(k=="ring_modulator")return {440,0,.5,1};
 throw std::invalid_argument("D07 kind");
}
inline bool bounded(double x,double lo,double hi)noexcept{return std::isfinite(x)&&x>=lo&&x<=hi;}
class Node {
 std::string kind;double sr;size_t channels,steps,elapsed;
 Params current,start,target;
 std::vector<Stage> stages;
 bool valid(const Params& p)const noexcept{
  const bool ring=kind=="ring_modulator",slow=kind=="flanger"||kind=="phaser";
  const double maxDepth=kind=="chorus"?9:kind=="vibrato"?4:kind=="flanger"?2.25:kind=="phaser"?2:kind=="tremolo"?1:0;
  return bounded(p.rate,ring?20:slow?.05:.1,ring?2000:slow?5:10)&&bounded(p.depth,0,maxDepth)&&bounded(p.feedback,0,.8)&&(kind=="flanger"||p.feedback==.5)&&bounded(p.mix,0,1);
 }
 void apply()noexcept{
  for(auto& s:stages){if(s.value!=current.rate)s.setRealtimeValue(current.rate);if(kind!="ring_modulator")s.setModulationControls(current.depth,current.feedback);}
 }
 void next()noexcept{
  if(elapsed==steps)return;
  ++elapsed;
  if(elapsed==steps)current=target;
  else{const double t=double(elapsed)/steps;auto lerp=[&](double a,double b){return a+(b-a)*t;};
   current={lerp(start.rate,target.rate),lerp(start.depth,target.depth),lerp(start.feedback,target.feedback),lerp(start.mix,target.mix)};}
  apply();
 }
public:
 struct Event{size_t offset;Params target;};
 Node(std::string k,double rate,size_t ch,Params p):kind(std::move(k)),sr(rate),channels(ch),steps(0),elapsed(0),current(p),start(p),target(p){
  defaults(kind);
  if(!bounded(sr,44100,768000)||(ch!=1&&ch!=2)||!valid(p))throw std::invalid_argument("D07 settings");
  steps=elapsed=static_cast<size_t>(std::round(sr*.005));
  if(Stage::historySamples(kind,sr)>Stage::maxHistorySamples/ch)throw std::invalid_argument("D07 history cap");
  stages.reserve(ch);for(size_t c=0;c<ch;++c)stages.emplace_back(kind,p.rate,sr);apply();
 }
 const Params& parameters()const noexcept{return target;}
 size_t latencyFrames()const noexcept{return 0;}
 void reset()noexcept{current=start=target;elapsed=steps;apply();for(auto& s:stages)s.reset();}
 bool process(std::span<Frame> audio,std::span<const Event> events={})noexcept{
  if(audio.size()>8192||events.size()>128)return false;
  if(!audio.empty()&&!events.empty()){const std::less<const void*> less;if(less(audio.data(),events.data()+events.size())&&less(events.data(),audio.data()+audio.size()))return false;}
  size_t prev=0;for(const auto& e:events){if(e.offset>=audio.size()||e.offset<prev||!valid(e.target))return false;prev=e.offset;}
  for(const auto& f:audio)for(size_t c=0;c<channels;++c)if(!bounded(f[c],-16,16))return false;
  size_t j=0;for(size_t i=0;i<audio.size();++i){
   while(j<events.size()&&events[j].offset==i){start=current;target=events[j++].target;elapsed=0;}
   next();
   for(size_t c=0;c<channels;++c){const double x=audio[i][c],wet=stages[c].process(x);audio[i][c]=current.mix==0?x:current.mix==1?wet:x+(wet-x)*current.mix;}
  }return true;
 }
};
}
