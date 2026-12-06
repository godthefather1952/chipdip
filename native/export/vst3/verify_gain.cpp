// CI-only independent host for the fixed generated two-gain fixture.
// Never linked into the exported plugin; no arbitrary user binary paths.
#include "public.sdk/source/vst/hosting/module.h"
#include "public.sdk/source/vst/hosting/hostclasses.h"
#include "public.sdk/source/vst/hosting/parameterchanges.h"
#include "public.sdk/source/common/memorystream.h"
#include "pluginterfaces/vst/ivstcomponent.h"
#include "pluginterfaces/vst/ivstaudioprocessor.h"
#include "pluginterfaces/vst/ivsteditcontroller.h"
#include "vst3_verify_path.hpp"
#include <algorithm>
#include <array>
#include <cmath>
#include <iostream>
#include <iomanip>
#include <stdexcept>
#include <type_traits>
using namespace Steinberg;
using namespace Steinberg::Vst;
namespace{
void check(bool v,const char* m){if(!v)throw std::runtime_error(m);}
void ok(tresult r,const char* m){check(r==kResultOk,m);}
void closeValue(double x,double y,const char* m,double tolerance=1e-6){check(std::isfinite(x)&&std::abs(x-y)<tolerance,m);}
double amp(double db){return std::pow(10.,db/20.);}
double norm(double db){return (db+36.)/48.;}
void point(ParameterChanges& changes,ParamID id,int32 offset,double value){
 int32 index=0;auto* q=changes.addParameterData(id,index);check(q!=nullptr,"queue");ok(q->addPoint(offset,value,index),"point");
}
template<typename T>struct Block{
 static constexpr int32 samples=128;
 std::array<T,samples> l{},r{},ol{},orr{};
 T* input[2]={l.data(),r.data()},*output[2]={ol.data(),orr.data()};
 AudioBusBuffers in{},out{};ProcessData data{};
 Block(int32 channels,bool inplace=false){
  l.fill(T(.125));r.fill(T(-.0625));ol.fill(T(999));orr.fill(T(999));
  if(inplace){output[0]=input[0];output[1]=input[1];}
  in.numChannels=out.numChannels=channels;
  if constexpr(std::is_same_v<T,float>){in.channelBuffers32=input;out.channelBuffers32=output;data.symbolicSampleSize=kSample32;}
  else{in.channelBuffers64=input;out.channelBuffers64=output;data.symbolicSampleSize=kSample64;}
  data.processMode=kRealtime;data.numSamples=samples;data.numInputs=data.numOutputs=1;data.inputs=&in;data.outputs=&out;
 }
 void verify(int32 channels,double gain)const{
  for(int32 i=0;i<samples;++i){closeValue(output[0][i],.125*gain,"left sample");if(channels==2)closeValue(output[1][i],-.0625*gain,"right sample");}
 }
 double measured()const{double sum=0;for(int32 i=0;i<samples;++i)sum+=double(output[0][i])*output[0][i];return 20*std::log10(std::sqrt(sum/samples)/.125);}
};
template<typename T>void exercise(IComponent* component,IAudioProcessor* processor,double sr,int32 channels,ParamID gain,ParamID bypass,MemoryStream& initial){
 ok(initial.seek(0,IBStream::kIBSeekSet,nullptr),"rewind initial state");
 ok(component->setState(&initial),"restore initial state");
 SpeakerArrangement arrangement=channels==1?SpeakerArr::kMono:SpeakerArr::kStereo;
 ok(processor->setBusArrangements(&arrangement,1,&arrangement,1),"bus arrangement");
 ProcessSetup setup{};setup.processMode=kRealtime;setup.symbolicSampleSize=std::is_same_v<T,float>?kSample32:kSample64;setup.maxSamplesPerBlock=128;setup.sampleRate=sr;
 ok(processor->canProcessSampleSize(setup.symbolicSampleSize),"sample size");ok(processor->setupProcessing(setup),"setup");
 ok(component->activateBus(kAudio,kInput,0,true),"input bus");ok(component->activateBus(kAudio,kOutput,0,true),"output bus");
 ok(component->setActive(true),"active");
 auto start=processor->setProcessing(true);check(start==kResultOk||start==kNotImplemented,"start");
 Block<T> baseline(channels);ok(processor->process(baseline.data),"baseline process");baseline.verify(channels,amp(-3));
 closeValue(baseline.measured(),-3,"measured -3 dB",1e-5);
 Block<T> automation(channels);ParameterChanges changes(2);point(changes,gain,0,norm(-6));point(changes,gain,64,norm(-12));point(changes,bypass,32,1);point(changes,bypass,96,0);
 automation.data.inputParameterChanges=&changes;ok(processor->process(automation.data),"automation");
 for(int32 i=0;i<128;++i){
  double db=-3.-6.*std::min(i,64)/64.;double expected=i>=32&&i<96?1.:amp(db);
  closeValue(automation.output[0][i],.125*expected,"automated left");
  if(channels==2)closeValue(automation.output[1][i],-.0625*expected,"automated right");
 }
 Block<T> inplace(channels,true);ok(processor->process(inplace.data),"in-place");inplace.verify(channels,amp(-9));
 Block<T> silence(channels);silence.in.silenceFlags=channels==1?1:3;ok(processor->process(silence.data),"silence");
 check(silence.out.silenceFlags==silence.in.silenceFlags,"silence flags");silence.verify(channels,0.);
 auto stop=processor->setProcessing(false);check(stop==kResultOk||stop==kNotImplemented,"stop");ok(component->setActive(false),"inactive");
 std::cout<<"Measured "<<std::fixed<<std::setprecision(6)<<baseline.measured()<<" dB at "<<sr<<" Hz, "<<channels<<" channel(s), "<<sizeof(T)*8<<" bit; automation, bypass, in-place and silence passed.\n";
}
}
int main(){try{
 auto host=owned(new HostApplication);
 std::string error;auto module=VST3::Hosting::Module::create(CHIPDIP_VST3_VERIFY_PATH,error);
 if(!module)throw std::runtime_error("Module load: "+error);
 const auto& factory=module->getFactory();factory.setHostContext(host.get());
 IPtr<IComponent> component;IPtr<IEditController> controller;
 for(const auto& info:factory.classInfos()){
  if(info.category()==kVstAudioEffectClass){check(!component,"duplicate processor");component=factory.createInstance<IComponent>(info.ID());}
  if(info.category()==kVstComponentControllerClass){check(!controller,"duplicate controller");controller=factory.createInstance<IEditController>(info.ID());}
 }
 check(component&&controller,"processor and controller required");
 ok(component->initialize(host.get()),"component initialize");ok(controller->initialize(host.get()),"controller initialize");
 FUnknownPtr<IAudioProcessor> processor(component.get());check(processor!=nullptr,"audio processor interface");
 check(controller->getParameterCount()==3,"three parameters expected");
 ParamID gain=0,bypass=0;bool foundGain=false,foundBypass=false,foundSecond=false;
 for(int32 i=0;i<3;++i){ParameterInfo info{};ok(controller->getParameterInfo(i,info),"parameter info");
  if(info.flags&ParameterInfo::kIsBypass){bypass=info.id;foundBypass=true;}
  else{const auto db=controller->normalizedParamToPlain(info.id,info.defaultNormalizedValue);if(std::abs(db+6)<1e-8){gain=info.id;foundGain=true;}else if(std::abs(db-3)<1e-8)foundSecond=true;}
 }
 check(foundGain&&foundSecond&&foundBypass,"parameter defaults and bypass");
 MemoryStream initial;ok(component->getState(&initial),"save initial state");check(initial.getSize()>0,"nonempty state");
 for(double sr:{44100.,48000.,96000.})for(int32 channels:{1,2}){
  exercise<float>(component.get(),processor.get(),sr,channels,gain,bypass,initial);
  exercise<double>(component.get(),processor.get(),sr,channels,gain,bypass,initial);
 }
 MemoryStream updated;ok(component->getState(&updated),"save automated state");ok(updated.seek(0,IBStream::kIBSeekSet,nullptr),"rewind updated");
 ok(controller->setComponentState(&updated),"controller sync updated");closeValue(controller->getParamNormalized(gain),norm(-12),"controller automated state");
 ok(initial.seek(0,IBStream::kIBSeekSet,nullptr),"rewind initial");ok(component->setState(&initial),"restore");
 ok(initial.seek(0,IBStream::kIBSeekSet,nullptr),"rewind initial for controller");ok(controller->setComponentState(&initial),"controller restore");
 closeValue(controller->getParamNormalized(gain),norm(-6),"controller restored state");
 MemoryStream truncated(initial.getData(),initial.getSize()-1);check(component->setState(&truncated)!=kResultOk,"reject truncated state");
 ok(controller->terminate(),"controller terminate");ok(component->terminate(),"component terminate");
 std::cout<<"Independent VST3 gain verification passed (12 configurations).\n";return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
