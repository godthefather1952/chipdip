// Fixed VST3 shared DSP adapter. Optional VSTGUI editor uses validated data only.
#include <string_view>
#include "generated_project.hpp"
#include "generated_layout.hpp"
#include "block_chain.hpp"
#include <memory>
#include "public.sdk/source/vst/vstaudioeffect.h"
#include "public.sdk/source/vst/vsteditcontroller.h"
#include "public.sdk/source/vst/vstparameters.h"
#include "public.sdk/source/main/pluginfactory.h"
#include "pluginterfaces/base/ibstream.h"
#include "pluginterfaces/base/ustring.h"
#include "pluginterfaces/vst/ivstparameterchanges.h"
#if defined(CHIPDIP_HAS_EDITOR)
#include "vstgui/plugin-bindings/vst3editor.h"
#endif
#include <array>
#include <atomic>
#include <bit>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <vector>

using namespace Steinberg;
using namespace Steinberg::Vst;
namespace {
const FUID processorId(CHIPDIP_PROCESSOR_UID),controllerId(CHIPDIP_CONTROLLER_UID);
constexpr size_t N=generated::params.size();
constexpr ParamID bypassId=0x7fffffffu;
static_assert(N>=1&&N<=chipdip::v2::maxChainParameters);
static_assert(std::atomic<double>::is_always_lock_free);
using Values=std::array<double,N+1>;
double plain(size_t i,double v){const auto& q=generated::params[i];return std::clamp(q.min+(q.max-q.min)*v,q.min,q.max);}
Values defaults(){Values v{};for(size_t i=0;i<N;++i){const auto& q=generated::params[i];v[i]=(q.initial-q.min)/(q.max-q.min);}return v;}
bool hasTail(){for(const auto& q:generated::params)if(chipdip::Stage::isFrequency(q.kind)||!std::strcmp(q.kind,"delay")||!std::strcmp(q.kind,"chorus")||!std::strcmp(q.kind,"ambience")||!std::strcmp(q.kind,"rotary_speaker")||!std::strcmp(q.kind,"ping_pong_delay")||!std::strcmp(q.kind,"feedback_delay")||chipdip::reverb::kindFor(q.kind)||!std::strcmp(q.kind,"graphic_eq"))return true;return false;}
double effective(size_t i,double v,double sr){double x=plain(i,v);const auto& q=generated::params[i];if(q.key==0&&chipdip::Stage::isFrequency(q.kind))x=std::min(x,std::nextafter(sr/2.,0.));return x;}
bool valid(double v){return std::isfinite(v)&&v>=0&&v<=1;}
size_t index(ParamID id){if(id==bypassId)return N;for(size_t i=0;i<N;++i)if(generated::params[i].id==id)return i;return N+1;}
constexpr size_t bytes=8+(N+1)*12;
constexpr size_t maxStateRecords=1024;
using State=std::array<uint8_t,8+maxStateRecords*12>;
void put(State& b,size_t o,uint64_t v,size_t count){for(size_t i=0;i<count;++i)b[o+i]=static_cast<uint8_t>(v>>(8*i));}
uint64_t take(const State& b,size_t o,size_t count){uint64_t v=0;for(size_t i=0;i<count;++i)v|=uint64_t(b[o+i])<<(8*i);return v;}
ParamID idAt(size_t i){return i==N?bypassId:generated::params[i].id;}
bool store(IBStream* stream,const Values& v){
 if(!stream)return false;State b{};put(b,0,generated::hasFeedback?0x35564443:generated::hasDynamics?0x34564443:generated::extendedState?0x33564443:generated::schemaV2?0x32564443:0x31564443,4);put(b,4,N+1,4);
 for(size_t i=0;i<=N;++i){put(b,8+12*i,idAt(i),4);put(b,12+12*i,std::bit_cast<uint64_t>(v[i]),8);}
 size_t at=0;while(at<bytes){int32 n=0;if(stream->write(b.data()+at,static_cast<int32>(bytes-at),&n)!=kResultOk||n<=0||size_t(n)>bytes-at)return false;at+=n;}return true;
}
bool restore(IBStream* stream,Values& v){
 if(!stream)return false;State b{};size_t at=0;
 auto read=[&](size_t end){while(at<end){int32 n=0;auto result=stream->read(b.data()+at,static_cast<int32>(end-at),&n);if((result!=kResultOk&&result!=kResultFalse)||n<=0||size_t(n)>end-at)return false;at+=n;}return true;};
 if(!read(8))return false;const auto magic=take(b,0,4),count=take(b,4,4);const bool legacy=magic==0x31564443,oldV2=magic==0x32564443,extended=magic==0x33564443,feedbackState=magic==0x35564443,dynamics=magic==0x34564443||(feedbackState&&generated::hasDynamics);
 if((feedbackState?!generated::hasFeedback:(dynamics?!generated::hasDynamics:(!legacy&&(!generated::schemaV2||(!oldV2&&!(extended&&(generated::extendedState||generated::hasDynamics)))))))||count>maxStateRecords||!read(8+count*12))return false;
 Values next=defaults();std::array<bool,N+1> seen{};std::array<ParamID,maxStateRecords> ids{};
 for(size_t i=0;i<N;++i){const auto& p=generated::params[i];next[i]=(p.migrationDefault-p.min)/(p.max-p.min);}
 for(size_t j=0;j<count;++j){const auto id=static_cast<ParamID>(take(b,8+12*j,4));const double x=std::bit_cast<double>(take(b,12+12*j,8));
  if(id>=0x80000000u||!valid(x)||std::find(ids.begin(),ids.begin()+j,id)!=ids.begin()+j)return false;ids[j]=id;
  const auto i=index(id);if(i>N){if(feedbackState)return false;continue;}if((dynamics||feedbackState)&&i==N&&x!=0&&x!=1)return false;if(i<N&&((!feedbackState&&generated::params[i].key==17)||(!dynamics&&generated::params[i].dynamics)||(legacy&&generated::params[i].key!=0)||(oldV2&&generated::params[i].key>1)))return false;seen[i]=true;next[i]=x;
 }
 for(size_t i=0;i<=N;++i)if(!seen[i]){
  if(i==N||feedbackState)return false;const auto& p=generated::params[i];
  if(p.key==17)return false;
  if(!(!dynamics&&p.dynamics)&&!(legacy&&p.key!=0)&&!(oldV2&&p.key>1))return false;
 }
v=next;return true;
}

class Processor final:public AudioEffect{
 std::array<std::atomic<double>,N+1> values{};
 std::unique_ptr<chipdip::v2::BlockChain> chain;
 std::array<double,N> submitted{};
 double rate=44100.;bool active=false;int32 channelCount=2;
 Values snapshot()const{Values v{};for(size_t i=0;i<=N;++i)v[i]=values[i].load(std::memory_order_relaxed);return v;}
 void apply(const Values& v){for(size_t i=0;i<=N;++i)values[i].store(v[i],std::memory_order_relaxed);}
 // Each queue is traversed once per block. Sample offsets are honored; continuous
 // parameters interpolate between points. Bypass is discrete.
 struct Cursor{
  IParamValueQueue* queue=nullptr;int32 next=0,lastOffset=-1,offset=0;double previous=0,target=0;bool has=false;
  void advance(){has=false;if(!queue)return;while(next<queue->getPointCount()){
   int32 o=0;ParamValue v=0;if(queue->getPoint(next++,o,v)==kResultTrue&&o>=0&&o>=lastOffset&&valid(v)){offset=o;target=v;has=true;return;}
  }}
  double at(int32 frame,bool discrete){
   while(has&&offset<=frame){previous=target;lastOffset=offset;advance();}
   if(has&&!discrete&&offset>lastOffset)return previous+(target-previous)*double(frame-lastOffset)/double(offset-lastOffset);
   return previous;
  }
 };
 template<class T>bool render(ProcessData& d,std::array<Cursor,N+1>& c,Values& v,T** in,T** out,int32 channels){
  using namespace chipdip::v2;
  constexpr int32 chunk=static_cast<int32>(std::min<size_t>(128,BlockChain::maxEvents/N));
  std::array<double,chunk> l{},r{};
  std::array<double*,2> audio{l.data(),r.data()};
  std::array<bool,chunk> bypass{};
  std::array<Event,N*chunk> events{};
  uint64 silent=(uint64(1)<<channels)-1;
  auto nextSubmitted=submitted;
  for(int32 at=0;at<d.numSamples;){
   const int32 n=std::min(chunk,d.numSamples-at);size_t used=0;
   for(int32 i=0;i<n;++i){
    const int32 j=at+i;
    for(size_t k=0;k<N;++k){
     // Host queues supply their interpolated sample values, not targets for a second ramp.
     const bool timed=c[k].queue&&c[k].queue->getPointCount()>0;
     v[k]=c[k].at(j,false);const double x=effective(k,v[k],rate);
     if(x!=nextSubmitted[k]||(timed&&j==0)){
      events[used++]={static_cast<size_t>(i),generated::params[k].module,static_cast<chipdip::v2::Parameter>(generated::params[k].key),x,timed};nextSubmitted[k]=x;
     }
    }
    v[N]=c[N].at(j,true);bypass[i]=v[N]>=.5;
    l[i]=(d.inputs[0].silenceFlags&1)?0.:in[0][j];
    if(channels==2)r[i]=(d.inputs[0].silenceFlags&2)?0.:in[1][j];
   }
   if(!chain->process(std::span(audio.data(),channels),n,std::span<const Event>(events.data(),used),std::span<const bool>(bypass.data(),n)))return false;
   submitted=nextSubmitted;
   for(int32 i=0;i<n;++i){
    const T left=static_cast<T>(l[i]);out[0][at+i]=left;if(left!=0)silent&=~uint64(1);
    if(channels==2){const T right=static_cast<T>(r[i]);out[1][at+i]=right;if(right!=0)silent&=~uint64(2);}
   }
   at+=n;
  }
  d.outputs[0].silenceFlags=silent;return true;
 }

public:
 Processor(){setControllerClass(controllerId);apply(defaults());}
 static FUnknown* createInstance(void*){return static_cast<IAudioProcessor*>(new Processor);}
 tresult PLUGIN_API initialize(FUnknown* ctx)override{
  auto r=AudioEffect::initialize(ctx);if(r!=kResultOk)return r;
  addAudioInput(STR16("Input"),SpeakerArr::kStereo);addAudioOutput(STR16("Output"),SpeakerArr::kStereo);return kResultOk;
 }
 tresult PLUGIN_API setBusArrangements(SpeakerArrangement* in,int32 ni,SpeakerArrangement* out,int32 no)override{
  if(!in||!out||ni!=1||no!=1||in[0]!=out[0]||(in[0]!=SpeakerArr::kStereo&&in[0]!=SpeakerArr::kMono))return kResultFalse;
  if(active)return kResultFalse;
  const auto result=AudioEffect::setBusArrangements(in,ni,out,no);if(result==kResultOk)channelCount=in[0]==SpeakerArr::kMono?1:2;return result;
 }
 tresult PLUGIN_API setupProcessing(ProcessSetup& setup)override{
  if(!std::isfinite(setup.sampleRate)||setup.sampleRate<=0)return kResultFalse;
  if(setup.sampleRate<8000){for(const auto& q:generated::params)if(std::strcmp(q.kind,"gain"))return kResultFalse;}
  try{size_t history=0;for(const auto& q:generated::params){if(q.key!=0)continue;const auto n=chipdip::Stage::historySamples(q.kind,setup.sampleRate)+2*chipdip::v2::latencyForKind(q.kind,setup.sampleRate);if(n>(chipdip::Stage::maxHistorySamples-history)/channelCount)return kResultFalse;history+=n*channelCount;}}catch(...){return kResultFalse;}
  auto r=AudioEffect::setupProcessing(setup);if(r==kResultOk)rate=setup.sampleRate;return r;
 }
 tresult PLUGIN_API setActive(TBool state)override{
  if(state&&!active){try{
   const auto v=snapshot();std::array<chipdip::v2::ModuleConfig,generated::moduleCount> cfg{};
   for(size_t i=0;i<N;++i){submitted[i]=effective(i,v[i],rate);const auto& q=generated::params[i];chipdip::v2::assignParameter(cfg[q.module],q.kind,static_cast<chipdip::v2::Parameter>(q.key),submitted[i]);}
   chain=std::make_unique<chipdip::v2::BlockChain>(cfg,channelCount,rate);
  }catch(...){chain.reset();return kResultFalse;}}
  if(!state)chain.reset();active=state!=0;return kResultOk;
 }
 tresult PLUGIN_API setProcessing(TBool state)override{if(state&&chain)chain->reset();return kResultOk;}
 uint32 PLUGIN_API getLatencySamples()override{
  if(chain)return static_cast<uint32>(chain->latencyFrames());
  try{size_t n=0;for(const auto& p:generated::params)if(p.key==0)n+=chipdip::v2::latencyForKind(p.kind,rate);return static_cast<uint32>(n);}catch(...){return 0;}
 }
 uint32 PLUGIN_API getTailSamples()override{return hasTail()?kInfiniteTail:kNoTail;}
 tresult PLUGIN_API canProcessSampleSize(int32 size)override{return size==kSample32||size==kSample64?kResultTrue:kResultFalse;}
 tresult PLUGIN_API setState(IBStream* stream)override{Values v{};if(!restore(stream,v))return kResultFalse;apply(v);return kResultOk;}
 tresult PLUGIN_API getState(IBStream* stream)override{return store(stream,snapshot())?kResultOk:kResultFalse;}
 tresult PLUGIN_API process(ProcessData& d)override{
  if(d.numSamples<0)return kResultFalse;auto v=snapshot();std::array<Cursor,N+1> c{};
  for(size_t i=0;i<=N;++i)c[i].previous=v[i];
  if(d.inputParameterChanges)for(int32 i=0;i<d.inputParameterChanges->getParameterCount();++i){
   auto* q=d.inputParameterChanges->getParameterData(i);if(!q)continue;const auto k=index(q->getParameterId());if(k<=N){c[k].queue=q;c[k].advance();}
  }
  if(d.numSamples==0||d.numInputs==0||d.numOutputs==0){
   for(size_t i=0;i<=N;++i)if(c[i].queue){int32 o=0;ParamValue q=0;const auto n=c[i].queue->getPointCount();if(n>0&&c[i].queue->getPoint(n-1,o,q)==kResultTrue&&valid(q))v[i]=q;}
   apply(v);return kResultOk;
  }
  if(!d.inputs||!d.outputs||d.numInputs!=1||d.numOutputs!=1||!active||!chain)return kResultFalse;
  const int32 ch=d.inputs[0].numChannels;if(ch!=channelCount||d.outputs[0].numChannels!=ch)return kResultFalse;
  if(d.symbolicSampleSize==kSample32){auto in=d.inputs[0].channelBuffers32,out=d.outputs[0].channelBuffers32;if(!in||!out)return kResultFalse;for(int32 k=0;k<ch;++k)if(!in[k]||!out[k])return kResultFalse;if(!render(d,c,v,in,out,ch))return kResultFalse;}
  else if(d.symbolicSampleSize==kSample64){auto in=d.inputs[0].channelBuffers64,out=d.outputs[0].channelBuffers64;if(!in||!out)return kResultFalse;for(int32 k=0;k<ch;++k)if(!in[k]||!out[k])return kResultFalse;if(!render(d,c,v,in,out,ch))return kResultFalse;}
  else return kResultFalse;
  apply(v);return kResultOk;
 }
};
class Controller final:public EditController{
public:
 static FUnknown* createInstance(void*){return static_cast<IEditController*>(new Controller);}
#if defined(CHIPDIP_HAS_EDITOR)
 IPlugView* PLUGIN_API createView(FIDString name)override{
  if(name&&std::strcmp(name,ViewType::kEditor)==0&&generated::canvas.enabled)
   return new VSTGUI::VST3Editor(this,"view","editor.uidesc");
  return nullptr;
 }
#endif
 tresult PLUGIN_API initialize(FUnknown* ctx)override{
  auto r=EditController::initialize(ctx);if(r!=kResultOk)return r;
  for(const auto& q:generated::params){String128 title{},unit{};UString(title,128).fromAscii(q.name);UString(unit,128).fromAscii(q.unit);const std::string_view kind=q.kind;const bool selector=!q.mix&&q.key==0&&(kind=="mono"||kind=="polarity_invert"); // DSP-046/047 discrete selectors
   parameters.addParameter(new RangeParameter(title,q.id,unit,q.min,q.max,q.initial,selector?static_cast<int32>(q.max-q.min):0));}
  parameters.addParameter(STR16("Bypass"),nullptr,1,0.,ParameterInfo::kCanAutomate|ParameterInfo::kIsBypass,bypassId);
  return kResultOk;
 }
 tresult PLUGIN_API setComponentState(IBStream* stream)override{
  Values v{};if(!restore(stream,v))return kResultFalse;for(size_t i=0;i<=N;++i)setParamNormalized(idAt(i),v[i]);return kResultOk;
 }
};
}
BEGIN_FACTORY_DEF("CHIPDIP","","")
DEF_CLASS2(INLINE_UID_FROM_FUID(processorId),PClassInfo::kManyInstances,kVstAudioEffectClass,generated::name,Vst::kDistributable,"Fx","0.1.0",kVstVersionString,Processor::createInstance)
DEF_CLASS2(INLINE_UID_FROM_FUID(controllerId),PClassInfo::kManyInstances,kVstComponentControllerClass,generated::name,0,"","0.1.0",kVstVersionString,Controller::createInstance)
END_FACTORY
