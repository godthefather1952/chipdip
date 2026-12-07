// Test-only host for actual generated VST3 bundles. Frozen BC08 scalar oracle.
#include "public.sdk/source/vst/hosting/module.h"
#include "public.sdk/source/vst/hosting/hostclasses.h"
#include "pluginterfaces/vst/ivstcomponent.h"
#include "pluginterfaces/vst/ivstaudioprocessor.h"
#include "pluginterfaces/vst/ivsteditcontroller.h"
#define chipdip bc08_vst_oracle
#include "legacy_dsp.hpp"
#undef chipdip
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
}
int main(int argc,char** argv){try{
 check(argc>=6&&(argc-2)%4==0,"usage: bundle kind initial min max ...");
 std::vector<Config> cfg;for(int i=2;i<argc;i+=4)cfg.push_back({argv[i],std::stod(argv[i+1]),std::stod(argv[i+2]),std::stod(argv[i+3])});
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
 ok(controller->terminate(),"controller terminate");ok(component->terminate(),"component terminate");
 std::cout<<"PASS bit-identical exported VST3 (including 352.8/384 kHz, mono/stereo, uneven blocks)\n";return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
