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
#include <numbers>
#include <vector>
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

#ifdef CHIPDIP_TIME_FIXTURE
struct Reference{
 std::vector<double> delayHistory,chorusHistory,roomHistory;
 double tremPhase=0,chorusPhase=0;
 double oldMs=10,newMs=10;size_t fadeAt=0,fadeLength=0;
 double process(double x,double sr,double ms,double trem,double chorus,double feedback){
  const auto n=delayHistory.size();
  auto tap=[&](double time){const auto lag=static_cast<size_t>(std::lround(sr*time/1000));return n>=lag?delayHistory[n-lag]:0.;};
  if(!fadeLength&&ms!=oldMs){newMs=ms;fadeAt=0;fadeLength=static_cast<size_t>(std::lround(sr*.005));}
  double echo=tap(oldMs);
  if(fadeLength){const double weight=double(++fadeAt)/fadeLength;echo=(1-weight)*echo+weight*tap(newMs);if(fadeAt==fadeLength){oldMs=newMs;fadeLength=0;}}

  delayHistory.push_back(x+.25*echo);x=.75*x+.25*echo;
  x*=.75+.25*std::sin(tremPhase);tremPhase=std::fmod(tremPhase+2*std::numbers::pi*trem/sr,2*std::numbers::pi);
  const double read=static_cast<double>(n)-sr*(.015+.005*std::sin(chorusPhase));
  const auto base=static_cast<long long>(std::floor(read));const double frac=read-std::floor(read);
  auto at=[&](long long i){return i<0?0.:chorusHistory[static_cast<size_t>(i)];};
  const double delayed=at(base)*(1-frac)+at(base+1)*frac;
  chorusHistory.push_back(x);x=.65*x+.35*delayed;
  chorusPhase=std::fmod(chorusPhase+2*std::numbers::pi*chorus/sr,2*std::numbers::pi);
  const auto roomLag=static_cast<size_t>(std::lround(sr*.037));const double wet=n>=roomLag?roomHistory[n-roomLag]:0;
  roomHistory.push_back(x+feedback*wet);return .8*x+.2*wet;
 }
};
constexpr int count=4;
const double initial[]={10,3,.8,.5},mins[]={1,.1,.1,0},maxs[]={100,10,10,.75};
double expected(Reference& ref,double x,double sr,const double* v){return ref.process(x,sr,v[0],v[1],v[2],v[3]);}
#else
struct Reference {
 double hp=0,lp=0,comp=0,gate=0;
 double process(double x,double sr,double cutoff){
  const double h=1-std::exp(-2*std::numbers::pi*100/sr),l=1-std::exp(-2*std::numbers::pi*cutoff/sr);
  const double a=std::exp(-1/(.005*sr)),r=std::exp(-1/(.05*sr));
  x*=amp(-6);hp+=h*(x-hp);x-=hp;lp+=l*(x-lp);x=std::tanh(lp*2)/std::tanh(2.);
  double c=std::abs(x)>comp?a:r;comp=c*comp+(1-c)*std::abs(x);
  if(comp>amp(-24))x*=std::pow(amp(-24)/comp,.75);
  c=std::abs(x)>gate?a:r;gate=c*gate+(1-c)*std::abs(x);
  if(gate<amp(-60))x=0;
  return std::clamp(x,-amp(-9),amp(-9));
 }
};
constexpr int count=7;
const double initial[]={-6,100,3000,2,-24,-60,-9},mins[]={-36,40,40,1,-60,-60,-24},maxs[]={12,18000,18000,8,0,0,0};
double expected(Reference& ref,double x,double sr,const double* v){return ref.process(x,sr,v[2]);}
#endif
double normalized(int i,double x){return (x-mins[i])/(maxs[i]-mins[i]);}
template<class T>void exercise(IComponent* component,IAudioProcessor* processor,double sr,int32 channels,const std::array<ParamID,count>& ids,MemoryStream& state){
 ok(state.seek(0,IBStream::kIBSeekSet,nullptr),"rewind state");ok(component->setState(&state),"restore state");
 SpeakerArrangement arrangement=channels==1?SpeakerArr::kMono:SpeakerArr::kStereo;
 ok(processor->setBusArrangements(&arrangement,1,&arrangement,1),"arrangement");
 ProcessSetup setup{};setup.processMode=kRealtime;setup.symbolicSampleSize=std::is_same_v<T,float>?kSample32:kSample64;setup.maxSamplesPerBlock=256;setup.sampleRate=sr;
 ok(processor->setupProcessing(setup),"setup");ok(component->activateBus(kAudio,kInput,0,true),"input");ok(component->activateBus(kAudio,kOutput,0,true),"output");ok(component->setActive(true),"activate");ok(processor->setProcessing(true),"start");
 Reference refs[2];double values[count];std::copy(initial,initial+count,values);
 std::array<T,256> l{},r{},ol{},orr{};T* ip[]={l.data(),r.data()},*op[]={ol.data(),orr.data()};AudioBusBuffers in{},out{};in.numChannels=out.numChannels=channels;
 if constexpr(std::is_same_v<T,float>){in.channelBuffers32=ip;out.channelBuffers32=op;}else{in.channelBuffers64=ip;out.channelBuffers64=op;}
 ProcessData d{};d.processMode=kRealtime;d.symbolicSampleSize=setup.symbolicSampleSize;d.numInputs=d.numOutputs=1;d.inputs=&in;d.outputs=&out;int64_t offset=0;double energy=0;
 for(int block=0;block<120;++block){
  d.numSamples=block%2?127:256;in.silenceFlags=block>=30?(channels==1?1:3):0;
  for(int j=0;j<d.numSamples;++j){const double x=block<30?.8*std::sin(2*std::numbers::pi*1000*(offset+j)/sr):0.;l[j]=T(x);r[j]=block<10?0:T(-.4*x);}
  ParameterChanges changes(1);int change=-1;double target=0;
#ifdef CHIPDIP_TIME_FIXTURE
  if(block==3){change=0;target=5;}if(block==6){change=1;target=7;}if(block==9){change=2;target=4;}if(block==12){change=3;target=.75;}
#else
  if(block==3){change=2;target=900;}
#endif
  const double old=change>=0?values[change]:0;
  if(change>=0){point(changes,ids[change],0,normalized(change,old));point(changes,ids[change],64,normalized(change,target));}
  d.inputParameterChanges=&changes;ok(processor->process(d),"effect process");
  for(int j=0;j<d.numSamples;++j){
   // Host automation is interpolated in normalized space, not in physical units.
   double physical[count];for(int k=0;k<count;++k){
    double n=normalized(k,values[k]);if(k==change){const double a=normalized(k,old),b=normalized(k,target);n=j>=64?b:a+(b-a)*double(j)/64.;}
    physical[k]=std::clamp(mins[k]+(maxs[k]-mins[k])*n,mins[k],maxs[k]);
   }
   if(change>=0&&j>=64)values[change]=target;
   const double a=expected(refs[0],l[j],sr,physical);closeValue(ol[j],a,"left reference sample",2e-6);
   if(channels==2){const double b=expected(refs[1],r[j],sr,physical);closeValue(orr[j],b,"right reference sample",2e-6);if(block<10)check(orr[j]==0,"stereo isolation");}
   energy+=double(ol[j])*ol[j];
  }
  offset+=d.numSamples;
 }
 check(energy>1e-5,"nonzero effect output");ok(processor->setProcessing(false),"stop");ok(component->setActive(false),"deactivate");
 std::cout<<"Independent effect reference matched at "<<sr<<" Hz, "<<channels<<" channels, "<<sizeof(T)*8<<" bit.\n";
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

 check(controller->getParameterCount()==count+1,"parameter count");
 std::array<ParamID,count> ids{};for(int i=0;i<count;++i){ParameterInfo info{};ok(controller->getParameterInfo(i,info),"parameter info");ids[i]=info.id;closeValue(controller->normalizedParamToPlain(info.id,0),mins[i],"min");closeValue(controller->normalizedParamToPlain(info.id,1),maxs[i],"max");closeValue(controller->normalizedParamToPlain(info.id,info.defaultNormalizedValue),initial[i],"default");}
 MemoryStream state;ok(component->getState(&state),"save");
 for(double sr:{44100.,48000.,96000.})for(int channels:{1,2}){exercise<float>(component.get(),processor.get(),sr,channels,ids,state);exercise<double>(component.get(),processor.get(),sr,channels,ids,state);}
 ok(controller->terminate(),"controller terminate");ok(component->terminate(),"component terminate");std::cout<<"Independent VST3 effects passed (12 configurations).\n";return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
