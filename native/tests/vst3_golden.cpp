// Test-only host for actual generated VST3 bundles. Frozen BC08 scalar oracle.
#include "public.sdk/source/vst/hosting/module.h"
#include "public.sdk/source/vst/hosting/hostclasses.h"
#include "pluginterfaces/vst/ivstcomponent.h"
#include "pluginterfaces/vst/ivstaudioprocessor.h"
#include "pluginterfaces/vst/ivsteditcontroller.h"
#define chipdip bc08_vst_oracle
#include "legacy_dsp.hpp"
#undef chipdip
#include "public.sdk/source/vst/hosting/parameterchanges.h"
#include "public.sdk/source/common/memorystream.h"
#include "eq_golden.hpp"
#include "batch1_vectors.hpp"
#include <functional>
#include <limits>
#include "v4_golden.hpp"
#include <filesystem>
#include <fstream>
#include <iterator>
#include <array>
#include <bit>
#include <cmath>
#include <iostream>
#include <stdexcept>
using namespace Steinberg;
using namespace Steinberg::Vst;
namespace {
void check(bool v,const char* m){if(!v)throw std::runtime_error(m);}
void ok(tresult v,const char* m){check(v==kResultOk,m);}
struct Config{std::string kind;double initial,min,max;};
void point(ParameterChanges& changes,ParamID id,int32 offset,double value){int32 i=0;auto* q=changes.addParameterData(id,i);check(q!=nullptr,"parameter queue");ok(q->addPoint(offset,value,i),"point");}
void stateTest(IComponent* component,IEditController* controller,IAudioProcessor* processor,const std::string& mode,const std::filesystem::path& dir,ParamID valueId,ParamID mixId){
 const bool legacy=mode=="save-v1";check(controller->getParameterCount()==(legacy?2:3),"parameter count");ParameterInfo info{};ok(controller->getParameterInfo(0,info),"value info");check(info.id==valueId,"value ID");
 if(!legacy){ok(controller->getParameterInfo(1,info),"mix info");check(info.id==mixId&&info.defaultNormalizedValue==.25,"mix ID/default");}
 auto save=[&](const char* file){MemoryStream s;ok(component->getState(&s),"save state");std::ofstream f(dir/file,std::ios::binary|std::ios::trunc);check(bool(f.write(reinterpret_cast<const char*>(s.getData()),s.getSize())),"save file");};
 auto read=[&](const char* file){std::ifstream f(dir/file,std::ios::binary);check(bool(f),"open state");std::vector<char> b(std::istreambuf_iterator<char>(f),{});check(!b.empty()&&b.size()<1024,"state length");return b;};
 auto restore=[&](const char* file){auto b=read(file);MemoryStream s(b.data(),b.size());ok(component->setState(&s),"load state");ok(s.seek(0,IBStream::kIBSeekSet,nullptr),"rewind");ok(controller->setComponentState(&s),"controller state");};
 if(legacy){ParameterChanges edits(1);point(edits,valueId,0,.5);ProcessData d{};d.inputParameterChanges=&edits;ok(processor->process(d),"untimed edit");save("vst-v1.state");}
 else if(mode=="migrate"){restore("vst-v1.state");check(controller->getParamNormalized(mixId)==1,"legacy mix unity");}
 else if(mode=="roundtrip"){
  restore("vst-v2.state");check(controller->getParamNormalized(mixId)==.25,"mix restore");
  auto future=read("vst-v2.state");check(future.size()==44,"state fixture");future[4]=4;const char record[]={0x23,0x01,0,0,0,0,0,0,0,0,char(0xe0),0x3f};future.insert(future.end(),record,record+12);
  auto attempt=[&](std::vector<char> b){MemoryStream s(b.data(),b.size());return component->setState(&s)==kResultOk;};
  check(attempt(future),"future unknown ID rejected");
  auto duplicate=future;duplicate[4]=5;duplicate.insert(duplicate.end(),record,record+12);check(!attempt(duplicate),"duplicate unknown ID accepted");
  auto invalid=future;invalid[54]=char(0xf8);invalid[55]=0x7f;check(!attempt(invalid),"NaN unknown accepted");
  std::cout<<"PASS unknown VST3 record skipped; duplicate and NaN rejected\n";
 }
 else throw std::runtime_error("mode");
 if(!legacy)check(controller->getParamNormalized(valueId)==.5,"value restored");
 SpeakerArrangement arrangement=SpeakerArr::kStereo;ok(processor->setBusArrangements(&arrangement,1,&arrangement,1),"arrangement");ProcessSetup setup{};setup.processMode=kRealtime;setup.symbolicSampleSize=kSample64;setup.maxSamplesPerBlock=257;setup.sampleRate=48000;
 ok(processor->setupProcessing(setup),"setup");ok(component->activateBus(kAudio,kInput,0,true),"input");ok(component->activateBus(kAudio,kOutput,0,true),"output");ok(component->setActive(true),"activate");ok(processor->setProcessing(true),"start");
 std::array<double,257> l{},r{},ol{},orr{};l.fill(.125);r.fill(-.25);double* ip[]={l.data(),r.data()},*op[]={ol.data(),orr.data()};AudioBusBuffers in{},out{};in.numChannels=out.numChannels=2;in.channelBuffers64=ip;out.channelBuffers64=op;
 ProcessData d{};d.numSamples=257;d.processMode=kRealtime;d.symbolicSampleSize=kSample64;d.numInputs=d.numOutputs=1;d.inputs=&in;d.outputs=&out;
 ParameterChanges edits(1);if(mode=="migrate"){point(edits,mixId,0,1);point(edits,mixId,129,.25);d.inputParameterChanges=&edits;}
 ok(processor->process(d),"audio");const double gain=std::pow(10.,-12./20.);
 for(int i=0;i<257;++i){const double mix=mode=="roundtrip"?.25:mode=="migrate"?1-.75*std::min(i,129)/129.:1;const double a=l[i]+(l[i]*gain-l[i])*mix,b=r[i]+(r[i]*gain-r[i])*mix;check(std::abs(ol[i]-a)<1e-14&&std::abs(orr[i]-b)<1e-14,"audio or interpolation mismatch");}
 ok(processor->setProcessing(false),"stop");ok(component->setActive(false),"deactivate");
 if(mode=="migrate"){save("vst-v2.state");auto bad=read("vst-v2.state");bad.pop_back();MemoryStream stream(bad.data(),bad.size());check(component->setState(&stream)!=kResultOk,"truncated V2 accepted");}
 if(mode=="roundtrip")save("vst-v2-copy.state");std::cout<<"PASS native VST3 state "<<mode<<"\n";
}

void eqTest(IComponent* component,IEditController* controller,IAudioProcessor* processor,const std::string& mode,const std::filesystem::path& dir,const std::array<uint32_t,4>& ids){
 using namespace eqtest;
 check(controller->getParameterCount()==5,"EQ count");for(size_t i=0;i<4;++i){ParameterInfo info{};ok(controller->getParameterInfo(i,info),"EQ info");check(info.id==ids[i],"EQ stable ID");}
 auto restore=[&](std::vector<uint8_t> b){MemoryStream s(b.data(),b.size());if(component->setState(&s)!=kResultOk)return false;ok(s.seek(0,IBStream::kIBSeekSet,nullptr),"EQ rewind");ok(controller->setComponentState(&s),"EQ controller restore");return true;};
 auto save=[&](){MemoryStream s;ok(component->getState(&s),"EQ save");const auto* p=reinterpret_cast<const uint8_t*>(s.getData());return std::vector<uint8_t>(p,p+s.getSize());};
 auto verify=[&](size_t i,double expected){const auto v=controller->normalizedParamToPlain(ids[i],controller->getParamNormalized(ids[i]));check(std::abs(v-expected)<1e-9,"EQ controller value");};
 const bool migrate=mode=="migrate";check(migrate||mode=="roundtrip","EQ mode");
 check(restore(migrate?legacy(0x32564443,ids,true):eqtest::read(dir/"vst-eq.state")),"EQ restore");
 verify(0,frequency);verify(1,mix);verify(2,migrate?0:gain);verify(3,migrate?defaultQ:q);
 auto render=[&](double hz,bool neutral,bool edit){
  SpeakerArrangement arrangement=SpeakerArr::kStereo;ok(processor->setBusArrangements(&arrangement,1,&arrangement,1),"EQ arrangement");ProcessSetup setup{};setup.processMode=kRealtime;setup.symbolicSampleSize=kSample64;setup.maxSamplesPerBlock=257;setup.sampleRate=rate;
  ok(processor->setupProcessing(setup),"EQ setup");ok(component->activateBus(kAudio,kInput,0,true),"EQ input");ok(component->activateBus(kAudio,kOutput,0,true),"EQ output");ok(component->setActive(true),"EQ activate");ok(processor->setProcessing(true),"EQ start");
  std::array<double,257> l{},r{},ol{},orr{};double* ip[]={l.data(),r.data()},*op[]={ol.data(),orr.data()};AudioBusBuffers in{},out{};in.numChannels=out.numChannels=2;in.channelBuffers64=ip;out.channelBuffers64=op;
  ProcessData d{};d.numSamples=257;d.processMode=kRealtime;d.symbolicSampleSize=kSample64;d.numInputs=d.numOutputs=1;d.inputs=&in;d.outputs=&out;
  ParameterChanges changes(2);point(changes,ids[2],17,(gain+18)/36);point(changes,ids[3],29,(q-.25)/7.75);
  for(size_t b=0;b<80;++b){for(size_t i=0;i<257;++i){l[i]=signal(b*257+i,hz);r[i]=-l[i];}d.inputParameterChanges=edit&&b==0?&changes:nullptr;
   ok(processor->process(d),"EQ process");if(b>=48)for(size_t i=0;i<257;++i){const double e=expected(b*257+i,hz,neutral);check(std::abs(ol[i]-e)<2e-7&&std::abs(orr[i]+e)<2e-7,"EQ GOLDEN_AUDIO_MISMATCH");}
  }
  ok(processor->setProcessing(false),"EQ stop");ok(component->setActive(false),"EQ deactivate");
 };
 if(migrate){render(1000,true,false);render(700,false,true);}
 render(1000,false,false);render(700,false,false);
 auto bytes=save();check(bytes.size()==68&&bytes[3]==0x33,"EQ V3 state");
 check(restore(bytes),"EQ controller sync");verify(2,gain);verify(3,q);
 auto bad=bytes;bad.erase(bad.begin()+44,bad.begin()+56);bad[4]=4;check(!restore(bad),"missing Q in V3 accepted");check(save()==bytes,"invalid state mutated processor");
 if(migrate)eqtest::write(dir/"vst-eq.state",bytes);else check(bytes==eqtest::read(dir/"vst-eq.state"),"EQ fresh instance roundtrip");
 std::cout<<"PASS VST3 EQ "<<mode<<" independent response and state\n";
}
void renderRow(IComponent* component,IAudioProcessor* processor,const batch1::Row& row){
 SpeakerArrangement arrangement=SpeakerArr::kStereo;ok(processor->setBusArrangements(&arrangement,1,&arrangement,1),"batch arrangement");ProcessSetup setup{};setup.processMode=kRealtime;setup.symbolicSampleSize=kSample64;setup.maxSamplesPerBlock=257;setup.sampleRate=row.rate;
 ok(processor->setupProcessing(setup),"batch setup");ok(component->activateBus(kAudio,kInput,0,true),"batch input");ok(component->activateBus(kAudio,kOutput,0,true),"batch output");ok(component->setActive(true),"batch active");ok(processor->setProcessing(true),"batch start");
 std::array<double,257> l{},r{},ol{},orr{};double* ip[]={l.data(),r.data()},*op[]={ol.data(),orr.data()};AudioBusBuffers in{},out{};in.numChannels=out.numChannels=2;in.channelBuffers64=ip;out.channelBuffers64=op;ProcessData d{};d.processMode=kRealtime;d.symbolicSampleSize=kSample64;d.numInputs=d.numOutputs=1;d.inputs=&in;d.outputs=&out;
 for(size_t at=0;at<row.frames();){const auto n=std::min<size_t>(at%2?113:257,row.frames()-at);d.numSamples=n;
  for(size_t i=0;i<n;++i){l[i]=row.sample(at+i,0);r[i]=row.sample(at+i,1);}ok(processor->process(d),"batch process");
  for(size_t i=0;i<n;++i){row.verify(at+i,0,ol[i],2e-7);row.verify(at+i,1,orr[i],2e-7);}at+=n;
 }ok(processor->setProcessing(false),"batch stop");ok(component->setActive(false),"batch deactivate");
}
using FreshVst=std::function<std::pair<IPtr<IComponent>,IPtr<IEditController>>()>;
// BC09-03 V2 state lifecycle: non-default value/mix saved, restored into a fresh component/controller,
// parameters, re-save bytes and oracle audio verified; malformed and partially valid states rejected atomically.
void distortionState(IComponent* component,IAudioProcessor* processor,const batch1::Fixture& f,const FreshVst& fresh){
 const bool ms=f.kind=="mid_side";const bool graphic=f.kind=="graphic_eq";const bool fb=f.kind=="feedback_delay"||f.kind=="ping_pong_delay";const bool a9=f.kind=="transient_shaper"||f.kind=="upward_compressor";const bool reverb=batch1::isReverb(f.kind);const size_t n=graphic?9:a9?(f.kind=="transient_shaper"?3:6):(reverb||fb||ms)?3:2;check(f.params.size()==n,"batch state parameters");const auto& row=f.stateRow();
 ParameterChanges edits(static_cast<int32>(n));for(const auto& q:f.params)point(edits,q.id,0,(row.plain(q.key)-q.min)/(q.max-q.min));ProcessData edit{};edit.inputParameterChanges=&edits;ok(processor->process(edit),"distortion state edit");
 auto save=[](IComponent* c){MemoryStream s;ok(c->getState(&s),"distortion save");const auto* b=reinterpret_cast<const uint8_t*>(s.getData());return std::vector<uint8_t>(b,b+s.getSize());};
 auto load=[](IComponent* c,IEditController* e,std::vector<uint8_t> b){MemoryStream s(reinterpret_cast<char*>(b.data()),b.size());if(c->setState(&s)!=kResultOk)return false;ok(s.seek(0,IBStream::kIBSeekSet,nullptr),"distortion rewind");ok(e->setComponentState(&s),"distortion controller state");return true;};
 const auto bytes=save(component);check(bytes.size()==8+(n+1)*12&&bytes[0]==0x43&&bytes[1]==0x44&&bytes[2]==0x56&&bytes[3]==(fb?0x35:a9?0x34:(reverb||ms||graphic)?0x33:0x32)&&bytes[4]==n+1,"distortion VST3 V2 state layout");
 for(size_t i=0;i<n;++i){uint32_t id=0;std::memcpy(&id,bytes.data()+8+i*12,4);check(id==f.params[i].id,"distortion stable VST3 state ID");}
 auto [c2,e2]=fresh();FUnknownPtr<IAudioProcessor> p2(c2.get());check(p2!=nullptr,"fresh processor");
 check(load(c2.get(),e2.get(),bytes),"distortion fresh restore");
 for(const auto& q:f.params){const double plain=e2->normalizedParamToPlain(q.id,e2->getParamNormalized(q.id));check(std::abs(plain-row.plain(q.key))<=1e-9*std::max(1.,std::abs(q.max)),"distortion restored VST3 value");}
 check(save(c2.get())==bytes,"distortion fresh re-save");
 const double nan=std::numeric_limits<double>::quiet_NaN(),high=1.5,other=0;
 auto truncated=bytes;truncated.pop_back();auto range=bytes;std::memcpy(range.data()+12,&high,8);auto bad=bytes;std::memcpy(bad.data()+24,&nan,8);auto partial=bytes;std::memcpy(partial.data()+12,&other,8);std::memcpy(partial.data()+24,&nan,8);
 for(const auto& b:{truncated,range,bad,partial})check(!load(c2.get(),e2.get(),b)&&save(c2.get())==bytes,"malformed distortion VST3 state accepted or partially applied");
 if(fb){auto missing=bytes;missing.erase(missing.begin()+8+2*12,missing.begin()+8+3*12);missing[4]=3;
  check(!load(c2.get(),e2.get(),missing)&&save(c2.get())==bytes,"missing V5 feedback rejected");
 }
 if(a9){
  uint32_t bypass=0;std::memcpy(&bypass,bytes.data()+8+n*12,4);check(bypass==0x7fffffffu,"A9 VST3 bypass ID");
  auto duplicate=bytes;duplicate.insert(duplicate.end(),bytes.begin()+8,bytes.begin()+20);duplicate[4]=static_cast<uint8_t>(n+2);
  auto missing=bytes;missing.erase(missing.begin()+8+(n-1)*12,missing.begin()+8+n*12);missing[4]=static_cast<uint8_t>(n);
  for(const auto& invalid:{truncated,range,bad,partial,duplicate,missing}){
   check(!load(c2.get(),e2.get(),invalid)&&save(c2.get())==bytes,"A9 malformed V4 processor state");
   auto copy=invalid;MemoryStream stream(reinterpret_cast<char*>(copy.data()),copy.size());check(e2->setComponentState(&stream)!=kResultOk,"A9 malformed controller state accepted");
   for(const auto& q:f.params){const auto plain=e2->normalizedParamToPlain(q.id,e2->getParamNormalized(q.id));check(std::abs(plain-row.plain(q.key))<=1e-9*std::max(1.,std::abs(q.max)),"A9 invalid state changed controller");}
  }
 }
 if(reverb){auto missing=bytes;missing.erase(missing.begin()+8+2*12,missing.begin()+8+3*12);missing[4]=3;check(!load(c2.get(),e2.get(),missing)&&save(c2.get())==bytes,"missing damping accepted");auto invalid=bytes;const double badDamp=1.01;std::memcpy(invalid.data()+8+2*12+4,&badDamp,8);check(!load(c2.get(),e2.get(),invalid)&&save(c2.get())==bytes,"invalid damping accepted");}
 if(ms){
  check(row.value!=0&&row.gain!=0&&row.mix>0&&row.mix<1,"non-default mid/side fixture");
  const auto it=std::find_if(f.params.begin(),f.params.end(),[](const auto& x){return x.key=="gain";});check(it!=f.params.end(),"side parameter");
  const size_t j=static_cast<size_t>(it-f.params.begin()),o=8+j*12;
  auto sideRange=bytes;std::memcpy(sideRange.data()+o+4,&high,8);
  auto sideNan=bytes;std::memcpy(sideNan.data()+o+4,&nan,8);
  auto duplicate=bytes;duplicate.insert(duplicate.end(),bytes.begin()+o,bytes.begin()+o+12);duplicate[4]=5;
  auto missing=bytes;missing.erase(missing.begin()+o,missing.begin()+o+12);missing[4]=3;
  for(const auto& malformed:{truncated,range,bad,partial,sideRange,sideNan,duplicate,missing}){
   check(!load(c2.get(),e2.get(),malformed)&&save(c2.get())==bytes,"malformed mid_side V3 state accepted or changed");
   auto copy=malformed;MemoryStream stream(reinterpret_cast<char*>(copy.data()),copy.size());check(e2->setComponentState(&stream)!=kResultOk,"malformed mid_side controller state accepted");
   for(const auto& q:f.params){const double plain=e2->normalizedParamToPlain(q.id,e2->getParamNormalized(q.id));check(std::abs(plain-row.plain(q.key))<=1e-9*std::max(1.,std::abs(q.max)),"mid_side rejected state changed controller");}
  }
 }
 if(graphic){
  auto missing=bytes;missing.erase(missing.begin()+8+8*12,missing.begin()+8+9*12);missing[4]=9;
  auto duplicate=bytes;duplicate.insert(duplicate.end(),bytes.begin()+8+8*12,bytes.begin()+8+9*12);duplicate[4]=11;
  auto badBand=bytes;std::memcpy(badBand.data()+12+8*12,&high,8);
  for(const auto& badState:{missing,duplicate,badBand}){check(!load(c2.get(),e2.get(),badState)&&save(c2.get())==bytes,"graphic invalid state accepted or mutated");auto copy=badState;MemoryStream stream(reinterpret_cast<char*>(copy.data()),copy.size());check(e2->setComponentState(&stream)!=kResultOk,"graphic invalid controller state accepted");}
 }
 renderRow(c2.get(),p2.get(),row);ok(e2->terminate(),"fresh controller terminate");ok(c2->terminate(),"fresh terminate");
 std::cout<<"PASS VST3 "<<f.kind<<(fb?" V5":a9?" V4":(reverb||ms||graphic)?" V3":" V2")<<" state fresh-instance restore, audio and atomic rejection\n";
}
void batchTest(IComponent* component,IEditController* controller,IAudioProcessor* processor,const batch1::Fixture& f,const FreshVst& fresh){
 check(controller->getParameterCount()==static_cast<int32>(f.params.size()+1),"batch parameter count");
 for(size_t i=0;i<f.params.size();++i){ParameterInfo info{};ok(controller->getParameterInfo(i,info),"batch info");const auto& q=f.params[i];check(info.id==q.id&&std::abs(controller->normalizedParamToPlain(q.id,0)-q.min)<1e-9&&std::abs(controller->normalizedParamToPlain(q.id,1)-q.max)<1e-9,"batch metadata");
  const bool selector=q.key=="value"&&(f.kind=="mono"||f.kind=="polarity_invert");check(info.stepCount==(selector?static_cast<int32>(q.max-q.min):0),"discrete selector metadata");}
 for(const auto& row:f.rows){
  ParameterChanges edits(f.params.size());for(const auto& q:f.params)point(edits,q.id,0,(row.plain(q.key)-q.min)/(q.max-q.min));ProcessData edit{};edit.inputParameterChanges=&edits;ok(processor->process(edit),"batch untimed edit");
  renderRow(component,processor,row);
 }
 if(!f.rows.empty()&&(f.rows.front().distortion||f.rows.front().modulation||f.rows.front().utility||f.kind=="mid_side"||f.rows.front().graphic()||f.rows.front().a9()))distortionState(component,processor,f,fresh);
 f.passed();
}
void latencyTest(IComponent* component,IEditController* controller,IAudioProcessor* processor,bool capacity){
 check(controller->getParameterCount()==(capacity?97:7),"actual VST3 parameter capacity");
 ParameterInfo bypass{};ok(controller->getParameterInfo(controller->getParameterCount()-1,bypass),"bypass metadata");check(bypass.flags&ParameterInfo::kIsBypass,"host bypass flag");
 for(double sr:{44100.,48000.,96000.}){
  ParameterChanges initial(1);point(initial,bypass.id,0,0);ProcessData edit{};edit.inputParameterChanges=&initial;ok(processor->process(edit),"bypass reset");
  SpeakerArrangement arrangement=SpeakerArr::kStereo;ok(processor->setBusArrangements(&arrangement,1,&arrangement,1),"latency stereo");ProcessSetup setup{};setup.processMode=kRealtime;setup.symbolicSampleSize=kSample64;setup.maxSamplesPerBlock=257;setup.sampleRate=sr;
  ok(processor->setupProcessing(setup),"latency setup");const size_t L=capacity?0:2*static_cast<size_t>(std::ceil(sr/1000.));check(processor->getLatencySamples()==L,"VST3 reported latency before activation");
  ok(component->activateBus(kAudio,kInput,0,true),"input");ok(component->activateBus(kAudio,kOutput,0,true),"output");ok(component->setActive(true),"active");ok(processor->setProcessing(true),"start");check(processor->getLatencySamples()==L,"VST3 active latency");
  std::array<double,257> l{},r{},ol{},orr{};double* ip[]={l.data(),r.data()},*op[]={ol.data(),orr.data()};AudioBusBuffers in{},out{};in.numChannels=out.numChannels=2;in.channelBuffers64=ip;out.channelBuffers64=op;ProcessData d{};d.processMode=kRealtime;d.symbolicSampleSize=kSample64;d.numInputs=d.numOutputs=1;d.inputs=&in;d.outputs=&out;
  if(capacity){ParameterChanges edits(96);for(int i=0;i<96;++i){ParameterInfo q{};ok(controller->getParameterInfo(i,q),"96 metadata");point(edits,q.id,0,0);point(edits,q.id,127,1);}
   d.numSamples=128;d.inputParameterChanges=&edits;l.fill(.02);r.fill(-.01);ok(processor->process(d),"96 simultaneous interpolated queues");for(size_t i=0;i<128;++i)check(std::isfinite(ol[i])&&std::isfinite(orr[i]),"capacity finite");
  }else for(bool bypassed:{false,true}){
   ok(processor->setProcessing(false),"stop for reset");ok(processor->setProcessing(true),"restart");
   ParameterChanges off(1);point(off,bypass.id,0,0);ProcessData clear{};clear.inputParameterChanges=&off;ok(processor->process(clear),"reset bypass");
   for(size_t at=0;at<L+150;){const auto n=static_cast<int32>(std::min<size_t>(37,L+150-at));l.fill(0);r.fill(0);if(!at){l[0]=.8;r[0]=-.4;}
    ParameterChanges toggle(1);if(bypassed&&!at)point(toggle,bypass.id,1,1);d.numSamples=n;d.inputParameterChanges=bypassed&&!at?&toggle:nullptr;ok(processor->process(d),"impulse process");
    for(int32 i=0;i<n;++i){const double expected=at+i==L?(bypassed?.8:std::pow(10.,-12./20.)):0;check(std::abs(ol[i]-expected)<1e-9&&std::abs(orr[i]+expected*.5)<1e-9,"VST3 wet/bypass impulse latency");}at+=n;
   }
  }
  ok(processor->setProcessing(false),"stop");ok(component->setActive(false),"deactivate");
 }
 std::cout<<"PASS VST3 "<<(capacity?"96 DSP parameters and interpolated event chunking":"reported latency and aligned bypass impulse")<<"\n";
}
void v4StateTest(IComponent* component,IEditController* controller,IAudioProcessor* processor,const v4test::Fixture& f,bool roundtrip){
 const v4test::Reference reference(f);
 check(controller->getParameterCount()==static_cast<int32>(f.controls.size()+1),"V4 count");
 auto load=[&](const v4test::Bytes& bytes,bool sync){auto b=bytes;MemoryStream stream(reinterpret_cast<char*>(b.data()),b.size());const auto code=component->setState(&stream);if(code==kResultOk&&sync){ok(stream.seek(0,IBStream::kIBSeekSet,nullptr),"V4 rewind");ok(controller->setComponentState(&stream),"V4 controller restore");}return code==kResultOk;};
 auto save=[&](){MemoryStream stream;ok(component->getState(&stream),"V4 save");const auto* b=reinterpret_cast<const uint8_t*>(stream.getData());return v4test::Bytes(b,b+stream.getSize());};
 check(load(v4test::read(f.file(roundtrip?".saved.state":".state")),true),"V4 load");
 auto verify=[&](){for(const auto& q:f.controls)check(std::abs(controller->getParamNormalized(q.id)-q.normalized())<1e-8,"V4 controller value");check(controller->getParamNormalized(0x7fffffffu)==0,"V4 bypass");};
 verify();const auto saved=save();f.checkState(saved,0x564443,true);
 if(roundtrip){check(saved==v4test::read(f.file(".saved.state")),"V4 fresh VST3 serialization");check(!load(f.malformed(saved),true),"V4 incomplete VST3 state accepted");check(saved==save(),"V4 rejection changed state");verify();}
 else v4test::write(f.file(".saved.state"),saved);
 SpeakerArrangement arrangement=SpeakerArr::kStereo;ok(processor->setBusArrangements(&arrangement,1,&arrangement,1),"V4 stereo");ProcessSetup setup{};setup.processMode=kRealtime;setup.symbolicSampleSize=kSample64;setup.maxSamplesPerBlock=257;setup.sampleRate=v4test::rate;
 ok(processor->setupProcessing(setup),"V4 setup");check(processor->getLatencySamples()==v4test::latency,"V4 latency");ok(component->activateBus(kAudio,kInput,0,true),"V4 input");ok(component->activateBus(kAudio,kOutput,0,true),"V4 output");ok(component->setActive(true),"V4 active");ok(processor->setProcessing(true),"V4 start");
 std::array<double,257> l{},r{},ol{},orr{};double* ip[]={l.data(),r.data()},*op[]={ol.data(),orr.data()};AudioBusBuffers in{},out{};in.numChannels=out.numChannels=2;in.channelBuffers64=ip;out.channelBuffers64=op;ProcessData d{};d.processMode=kRealtime;d.symbolicSampleSize=kSample64;d.numInputs=d.numOutputs=1;d.inputs=&in;d.outputs=&out;
 for(size_t at=0;at<v4test::frames;){const auto n=std::min<size_t>(257,v4test::frames-at);d.numSamples=n;for(size_t i=0;i<n;++i){l[i]=v4test::sample(at+i,0);r[i]=v4test::sample(at+i,1);}ok(processor->process(d),"V4 VST3 render");
  for(size_t i=0;i<n;++i){reference.verify(at+i,0,ol[i],2e-8);reference.verify(at+i,1,orr[i],2e-8);}at+=n;
 }ok(processor->setProcessing(false),"V4 stop");ok(component->setActive(false),"V4 deactivate");std::cout<<"PASS V4 "<<(roundtrip?"roundtrip":"migrate")<<" V"<<f.version<<" VST3 defaults and audio\n";
}
}
int main(int argc,char** argv){try{
 const bool v4Mode=argc==5&&std::string(argv[2])=="--v4-state";const bool latencyMode=argc==3&&(std::string(argv[2])=="--latency"||std::string(argv[2])=="--capacity");const bool batchMode=argc==4&&std::string(argv[2])=="--batch";const bool eqMode=argc==9&&std::string(argv[2])=="--eq";const bool stateMode=argc==6&&(std::string(argv[2])=="save-v1"||std::string(argv[2])=="migrate"||std::string(argv[2])=="roundtrip");
 check(v4Mode||latencyMode||batchMode||eqMode||stateMode||(argc>=6&&(argc-2)%4==0),"usage: bundle kind initial min max ... or mode dir value-id mix-id");
 std::vector<Config> cfg;if(!stateMode&&!eqMode&&!batchMode&&!latencyMode&&!v4Mode)for(int i=2;i<argc;i+=4)cfg.push_back({argv[i],std::stod(argv[i+1]),std::stod(argv[i+2]),std::stod(argv[i+3])});
 auto host=owned(new HostApplication);std::string error;
 auto module=VST3::Hosting::Module::create(argv[1],error);if(!module)throw std::runtime_error("module load: "+error);
 const auto& factory=module->getFactory();factory.setHostContext(host.get());
 IPtr<IComponent> component;IPtr<IEditController> controller;
 for(const auto& info:factory.classInfos()){
  if(info.category()==kVstAudioEffectClass){check(!component,"duplicate processor");component=factory.createInstance<IComponent>(info.ID());}
  if(info.category()==kVstComponentControllerClass){check(!controller,"duplicate controller");controller=factory.createInstance<IEditController>(info.ID());}
 }
 check(component&&controller,"missing component or controller");ok(component->initialize(host.get()),"initialize");ok(controller->initialize(host.get()),"controller initialize");
 FUnknownPtr<IAudioProcessor> processor(component.get());check(processor!=nullptr,"audio processor");
 if(v4Mode){v4StateTest(component.get(),controller.get(),processor.get(),v4test::Fixture(std::filesystem::u8path(argv[3])),std::string(argv[4])=="roundtrip");}
 else if(latencyMode){latencyTest(component.get(),controller.get(),processor.get(),std::string(argv[2])=="--capacity");}
 else if(batchMode){batchTest(component.get(),controller.get(),processor.get(),batch1::Fixture(std::filesystem::u8path(argv[3])),[&]{
  IPtr<IComponent> c;IPtr<IEditController> e;for(const auto& info:factory.classInfos()){if(info.category()==kVstAudioEffectClass)c=factory.createInstance<IComponent>(info.ID());if(info.category()==kVstComponentControllerClass)e=factory.createInstance<IEditController>(info.ID());}
  check(c&&e,"fresh VST3 instance");ok(c->initialize(host.get()),"fresh initialize");ok(e->initialize(host.get()),"fresh controller initialize");return std::make_pair(c,e);});}
 else if(eqMode){eqTest(component.get(),controller.get(),processor.get(),argv[3],std::filesystem::u8path(argv[4]),eqtest::parseIds(argv+5));}
 else if(stateMode){stateTest(component.get(),controller.get(),processor.get(),argv[2],std::filesystem::u8path(argv[3]),static_cast<ParamID>(std::stoul(argv[4])),static_cast<ParamID>(std::stoul(argv[5])));}
 else{
 check(controller->getParameterCount()==static_cast<int32>(cfg.size()+1),"parameter count");
 for(size_t i=0;i<cfg.size();++i){ParameterInfo info{};ok(controller->getParameterInfo(static_cast<int32>(i),info),"parameter info");const auto& q=cfg[i];check(std::abs(controller->normalizedParamToPlain(info.id,info.defaultNormalizedValue)-q.initial)<1e-9,"default");}
 std::vector<double> rates{44100.,48000.,96000.,352800.,384000.};
 if(std::all_of(cfg.begin(),cfg.end(),[](const auto& q){return q.kind=="gain";})){rates.push_back(1.);rates.push_back(768000.);rates.push_back(1e100);}
 for(double sr:rates)for(int32 channels:{1,2}){
  SpeakerArrangement arrangement=channels==1?SpeakerArr::kMono:SpeakerArr::kStereo;
  ok(processor->setBusArrangements(&arrangement,1,&arrangement,1),"arrangement");
  ProcessSetup setup{};setup.processMode=kRealtime;setup.symbolicSampleSize=kSample64;setup.maxSamplesPerBlock=257;setup.sampleRate=sr;
  ok(processor->setupProcessing(setup),"setup");ok(component->activateBus(kAudio,kInput,0,true),"input");ok(component->activateBus(kAudio,kOutput,0,true),"output");ok(component->setActive(true),"activate");ok(processor->setProcessing(true),"start");
  std::array<std::vector<bc08_vst_oracle::Stage>,2> reference;
  for(auto& chain:reference)for(auto& q:cfg){const double n=(q.initial-q.min)/(q.max-q.min);chain.emplace_back(q.kind,std::clamp(q.min+(q.max-q.min)*n,q.min,q.max),sr);}
  std::array<double,257> l{},r{},ol{},orr{};double* ip[]={l.data(),r.data()},*op[]={ol.data(),orr.data()};
  AudioBusBuffers in{},out{};in.numChannels=out.numChannels=channels;in.channelBuffers64=ip;out.channelBuffers64=op;
  ProcessData data{};data.processMode=kRealtime;data.symbolicSampleSize=kSample64;data.numInputs=data.numOutputs=1;data.inputs=&in;data.outputs=&out;
  size_t offset=0;
  for(size_t b=0;b<(sr>=352800&&sr<=384000?300u:100u);++b){
   data.numSamples=b%2?127:257;in.silenceFlags=b<2||b>=80?(channels==1?1:3):0;
   for(int32 i=0;i<data.numSamples;++i){const double t=offset+i;const double amp=b<2||b>=80?0:b<10?.003:.35;l[i]=amp*std::sin(t*.13);r[i]=amp*.7*std::cos(t*.17);}
   ok(processor->process(data),"process");
   for(int32 i=0;i<data.numSamples;++i)for(int32 ch=0;ch<channels;++ch){
    double expected=(in.silenceFlags&(uint64(1)<<ch))?0.:(ch?r[i]:l[i]);for(auto& stage:reference[ch])expected=stage.process(expected);
    const double actual=ch?orr[i]:ol[i];
    if(!std::isfinite(actual)||std::bit_cast<uint64_t>(actual)!=std::bit_cast<uint64_t>(expected)){std::cerr<<"GOLDEN_AUDIO_MISMATCH rate="<<sr<<" frame="<<offset+i<<" channel="<<ch<<" actual="<<actual<<" expected="<<expected<<"\n";return 42;}
   }
   offset+=data.numSamples;
  }
  std::cout<<"PASS VST3 golden rate="<<sr<<" channels="<<channels<<"\n";
  ok(processor->setProcessing(false),"stop");ok(component->setActive(false),"deactivate");
 }
 }
 ok(controller->terminate(),"controller terminate");ok(component->terminate(),"component terminate");
 std::cout<<"PASS bit-identical exported VST3 (including 352.8/384 kHz, mono/stereo, uneven blocks)\n";return 0;
 }catch(const batch1::Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
