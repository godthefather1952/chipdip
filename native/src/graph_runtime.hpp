#pragma once
#include "block_chain.hpp"
#include <array>
#include <functional>
#include <memory>
#include <span>
#include <vector>
namespace chipdip::graph {
using v2::ModuleConfig;using v2::BlockChain;using v2::Event;
using Frame=std::array<double,2>;
enum class Kind{input,effect,relay,merge,output};
struct Node{Kind kind;size_t module,arity;std::array<size_t,8> sources;};
enum class TailKind{finite,asymptotic,unknown};
struct Tail{TailKind kind=TailKind::finite;size_t frames=0;};
inline Tail tailFor(std::string_view k)noexcept{
 if(k=="gain"||k=="saturation"||k=="limiter"||k=="soft_clipper"||k=="hard_clipper"||k=="waveshaper"||k=="lookahead_limiter"||k=="stereo_width"||k=="stereo_balance"||k=="tremolo"||k=="ring_modulator"||k=="auto_pan"||k=="stereo_tremolo")return {};
 if(k=="delay"||k=="ambience"||k=="flanger"||k=="lowpass"||k=="highpass"||k=="dc_blocker")return {TailKind::asymptotic,0};
 return {TailKind::unknown,0}; // never silently assert a finite tail for an unreviewed kind
}
inline Tail combine(Tail a,Tail b,bool serial)noexcept{
 if(a.kind==TailKind::unknown||b.kind==TailKind::unknown)return {TailKind::unknown,0};
 if(a.kind==TailKind::asymptotic||b.kind==TailKind::asymptotic)return {TailKind::asymptotic,0};
 return {TailKind::finite,serial?a.frames+b.frames:std::max(a.frames,b.frames)};
}
class Runtime {
 static constexpr size_t maxNodes=64,maxEdges=128,maxDoubles=8u*1024u*1024u;
 struct Delay{
  std::vector<Frame> history;size_t at=0;
  Frame tick(Frame x)noexcept{if(history.empty())return x;const auto y=history[at];history[at]=x;if(++at==history.size())at=0;return y;}
  void reset()noexcept{std::fill(history.begin(),history.end(),Frame{});at=0;}
 };
 struct Prepared{
  Node node{};size_t slot=0,arrival=0;Tail tail{};
  std::array<Delay,8> compensation;std::unique_ptr<BlockChain> processor;
 };
 size_t channels,latency=0,slots=0,storage=0,edgeCount=0;
 std::vector<Prepared> ops;std::vector<double> buffers;Delay dry;
 std::array<size_t,16> moduleNode{};
 std::array<Event,BlockChain::maxEvents> ordered{};
 std::array<size_t,maxNodes> eventStart{},eventCount{},eventWrite{};
 void charge(size_t n){if(n>maxDoubles-storage)throw std::invalid_argument("graph memory budget");storage+=n;}
 double* ptr(size_t slot,size_t c)noexcept{return buffers.data()+(slot*channels+c)*BlockChain::maxFrames;}
 Frame read(size_t node,size_t frame)noexcept{const size_t s=ops[node].slot;return {ptr(s,0)[frame],channels==2?ptr(s,1)[frame]:0.};}
 void write(size_t slot,size_t frame,Frame x)noexcept{for(size_t c=0;c<channels;++c)ptr(slot,c)[frame]=x[c];}
public:
 // Only fixed, validated built-in ModuleConfigs and data-only plan nodes.
 // Preparation is control-thread-only; no user code or runtime dispatch strings.
 Runtime(std::span<const ModuleConfig> config,std::span<const Node> plan,size_t count,double rate):channels(count){
  if(channels<1||channels>2||!std::isfinite(rate)||rate<44100||rate>768000||std::floor(rate)!=rate||config.size()>16||plan.size()<2||plan.size()>maxNodes)throw std::invalid_argument("graph dimensions");
  std::array<bool,16> used{};std::array<size_t,maxNodes> last{},busy{};
  std::array<size_t,maxNodes> arrival{};std::array<Tail,maxNodes> tails{};
  size_t params=0;moduleNode.fill(maxNodes);
  // Validate and budget before allocating any audio/history storage.
  charge((sizeof(Runtime)+plan.size()*sizeof(Prepared)+7)/8);
  for(size_t i=0;i<plan.size();++i){const auto& n=plan[i];last[i]=i;
   const bool first=i==0,end=i+1==plan.size();
   if((n.kind==Kind::input)!=first||(n.kind==Kind::output)!=end)throw std::invalid_argument("graph input/output role");
   switch(n.kind){case Kind::input:if(n.arity!=0)throw std::invalid_argument("input arity");break;
    case Kind::merge:if(n.arity<2||n.arity>8)throw std::invalid_argument("merge arity");break;
    case Kind::effect:case Kind::relay:case Kind::output:if(n.arity!=1)throw std::invalid_argument("node arity");break;
    default:throw std::invalid_argument("graph node kind");}
   edgeCount+=n.arity;if(edgeCount>maxEdges)throw std::invalid_argument("graph edge budget");
   for(size_t j=0;j<n.arity;++j){const size_t s=n.sources[j];if(s>=i)throw std::invalid_argument("graph forward/cyclic reference");last[s]=i;arrival[i]=std::max(arrival[i],arrival[s]);tails[i]=combine(tails[i],tails[s],false);}
   if(n.kind==Kind::merge)for(size_t j=0;j<n.arity;++j)charge(2*(arrival[i]-arrival[n.sources[j]]));
   if(n.kind==Kind::effect){
    if(n.module>=config.size()||used[n.module])throw std::invalid_argument("graph module identity");used[n.module]=true;moduleNode[n.module]=i;
    const auto& c=config[n.module];params+=BlockChain::parameterCountForKind(c.kind);if(params>v2::maxChainParameters)throw std::invalid_argument("graph parameter budget");
    const size_t own=v2::latencyForKind(c.kind,rate);arrival[i]+=own;tails[i]=combine(tails[i],tailFor(c.kind),true);
    // Stage history plus linked limiter history, deque and BlockChain bypass.
    // Additional conservative allowance for small objects and allocator metadata.
    if(auto k=reverb::kindFor(c.kind))charge(reverb::historySamples(*k,rate,channels)+6*own+512);
    else charge(channels*Stage::historySamples(c.kind,rate)+6*own+512);
   }
   if(arrival[i]>static_cast<size_t>(2*rate))throw std::invalid_argument("graph path latency cap");
  }
  for(size_t i=0;i+1<plan.size();++i)if(last[i]==i)throw std::invalid_argument("graph unconnected output");
  for(size_t i=0;i<config.size();++i)if(!used[i])throw std::invalid_argument("graph unused module");
  latency=arrival[plan.size()-1];charge(2*latency);
  ops.resize(plan.size());
  for(size_t i=0;i<plan.size();++i){
   size_t slot=0;while(slot<slots&&busy[slot]>=i)++slot;if(slot==slots)++slots;busy[slot]=last[i];
   auto& q=ops[i];q.node=plan[i];q.slot=slot;q.arrival=arrival[i];q.tail=tails[i];
  }
  charge(slots*channels*BlockChain::maxFrames);buffers.resize(slots*channels*BlockChain::maxFrames);dry.history.resize(latency);
  for(auto& q:ops){const auto& n=q.node;if(n.kind==Kind::effect){q.processor=std::make_unique<BlockChain>(config.subspan(n.module,1),channels,rate);if(q.processor->latencyFrames()!=q.arrival-ops[n.sources[0]].arrival)throw std::invalid_argument("graph latency contract mismatch");}
   if(n.kind==Kind::merge)for(size_t j=0;j<n.arity;++j)q.compensation[j].history.resize(q.arrival-ops[n.sources[j]].arrival);
  }
 }
 size_t latencyFrames()const noexcept{return latency;}Tail tail()const noexcept{return ops.back().tail;}
 size_t bufferSlots()const noexcept{return slots;}size_t budgetBytes()const noexcept{return storage*8;}
 size_t nodeSlot(size_t i)const{return ops.at(i).slot;}
 size_t nodeArrival(size_t i)const{return ops.at(i).arrival;}
 void reset()noexcept{dry.reset();for(auto& q:ops){if(q.processor)q.processor->reset();for(auto& d:q.compensation)d.reset();}}
 bool process(std::span<double*> audio,size_t frames,std::span<const Event> events={},std::span<const bool> bypass={})noexcept{
  if(audio.size()!=channels||frames>BlockChain::maxFrames||events.size()>BlockChain::maxEvents||(!bypass.empty()&&bypass.size()!=frames))return false;
  const std::less<const void*> less;auto overlap=[&](const void* a,const void* ae,const void* b,const void* be){return less(a,be)&&less(b,ae);};
  for(auto* p:audio){if(!p)return false;if(frames&&((!events.empty()&&overlap(p,p+frames,events.data(),events.data()+events.size()))||(!bypass.empty()&&overlap(p,p+frames,bypass.data(),bypass.data()+bypass.size()))))return false;}
  if(channels==2&&frames&&overlap(audio[0],audio[0]+frames,audio[1],audio[1]+frames))return false;
  if(channels==2&&audio[0]==audio[1])return false;
  eventCount.fill(0);size_t prior=0;
  for(auto e:events){if(e.offset>=frames||e.offset<prior||e.module>=moduleNode.size())return false;
   const size_t node=moduleNode[e.module];if(node==maxNodes)return false;e.module=0;
   if(!ops[node].processor->acceptsEvent(e))return false;prior=e.offset;++eventCount[node];}
  for(auto* p:audio)for(size_t i=0;i<frames;++i)if(!std::isfinite(p[i])||std::abs(p[i])>16)return false;
  size_t at=0;for(size_t i=0;i<ops.size();++i){eventStart[i]=eventWrite[i]=at;at+=eventCount[i];}
  for(auto e:events){const auto node=moduleNode[e.module];e.module=0;ordered[eventWrite[node]++]=e;}
  // Host buffer untouched until graph completes. Existing processors handle their
  // own wet/dry and smoothing. All source buffers remain alive until last use.
  for(size_t c=0;c<channels;++c)std::copy_n(audio[c],frames,ptr(ops[0].slot,c));
  for(size_t i=1;i<ops.size();++i){auto& q=ops[i];const auto& n=q.node;
   if(n.kind==Kind::merge){for(size_t f=0;f<frames;++f){Frame sum=q.compensation[0].tick(read(n.sources[0],f));
     for(size_t j=1;j<n.arity;++j){const auto x=q.compensation[j].tick(read(n.sources[j],f));for(size_t c=0;c<channels;++c)sum[c]+=x[c];}write(q.slot,f,sum);}}
   else{for(size_t c=0;c<channels;++c)std::copy_n(ptr(ops[n.sources[0]].slot,c),frames,ptr(q.slot,c));
    if(q.processor){std::array<double*,2> p{ptr(q.slot,0),channels==2?ptr(q.slot,1):nullptr};
     if(!q.processor->process(std::span(p.data(),channels),frames,std::span(ordered.data()+eventStart[i],eventCount[i])))return false;}
   }
  }
  for(size_t c=0;c<channels;++c)for(size_t f=0;f<frames;++f)if(!std::isfinite(ptr(ops.back().slot,c)[f]))return false;
  for(size_t f=0;f<frames;++f){const Frame x{audio[0][f],channels==2?audio[1][f]:0.};const auto d=dry.tick(x);const auto y=!bypass.empty()&&bypass[f]?d:read(ops.size()-1,f);for(size_t c=0;c<channels;++c)audio[c][f]=y[c];}
  return true;
 }
};
}
