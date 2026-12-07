// Independently check generated mixed DSP against explicit numerical equations.
#define CLAP_EXPORT
#include <clap/clap.h>
#include "time_path.hpp"
#include <algorithm>
#include <array>
#include <cmath>
#include <cstring>
#include <filesystem>
#include <iostream>
#include <numbers>
#include <stdexcept>
#include <vector>
#if defined(_WIN32)
#define NOMINMAX
#include <windows.h>
#else
#include <dlfcn.h>
#endif
namespace {
void req(bool v,const char* m){if(!v)throw std::runtime_error(m);}
const void* CLAP_ABI ext(const clap_host_t*,const char*){return nullptr;}
void CLAP_ABI request(const clap_host_t*){}
struct Events{const clap_event_header_t* event=nullptr;};
uint32_t CLAP_ABI count(const clap_input_events_t* e){return static_cast<Events*>(e->ctx)->event?1:0;}
const clap_event_header_t* CLAP_ABI get(const clap_input_events_t* e,uint32_t i){return i?nullptr:static_cast<Events*>(e->ctx)->event;}
bool CLAP_ABI drop(const clap_output_events_t*,const clap_event_header_t*){return false;}
double amp(double d){return std::pow(10.,d/20.);}
// Independent history-indexed equations, not the production ring-buffer implementation.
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
}
int main(){try{
 const auto path=std::filesystem::u8path(CHIPDIP_TIME_PATH);
#if defined(_WIN32)
 auto lib=LoadLibraryW(path.c_str());req(lib!=nullptr,"load");auto* entry=reinterpret_cast<const clap_plugin_entry_t*>(GetProcAddress(lib,"clap_entry"));
#else
 auto lib=dlopen(path.c_str(),RTLD_NOW|RTLD_LOCAL);req(lib!=nullptr,"load");auto* entry=static_cast<const clap_plugin_entry_t*>(dlsym(lib,"clap_entry"));
#endif
 req(entry&&entry->init(CHIPDIP_TIME_PATH),"entry");
 auto* factory=static_cast<const clap_plugin_factory_t*>(entry->get_factory(CLAP_PLUGIN_FACTORY_ID));req(factory&&factory->get_plugin_count(factory)==1,"factory");
 auto* desc=factory->get_plugin_descriptor(factory,0);req(desc&&!std::strcmp(desc->id,"com.chipdip.export.time"),"identity");
 clap_host_t host{CLAP_VERSION,nullptr,"Time export test","CHIPDIP","","0.1",ext,request,request,request};
 auto* p=factory->create_plugin(factory,&host,desc->id);req(p&&p->init(p),"init");
 auto* params=static_cast<const clap_plugin_params_t*>(p->get_extension(p,CLAP_EXT_PARAMS));req(params&&params->count(p)==4,"params");
 const double mins[]={1,.1,.1,0},maxs[]={100,10,10,.75},initials[]={10,3,.8,.5};
 std::array<clap_param_info_t,4> info{};
 for(unsigned i=0;i<4;++i){req(params->get_info(p,i,&info[i]),"param info");req(info[i].min_value==mins[i]&&info[i].max_value==maxs[i]&&info[i].default_value==initials[i],"param range");}
 clap_event_param_value_t ev{};ev.header.size=sizeof(ev);ev.header.space_id=CLAP_CORE_EVENT_SPACE_ID;ev.header.type=CLAP_EVENT_PARAM_VALUE;ev.note_id=ev.port_index=ev.channel=ev.key=-1;
 Events events{};clap_input_events_t ins{&events,count,get};clap_output_events_t outs{nullptr,drop};
 for(double sr:{44100.,48000.,96000.}){
  for(unsigned i=0;i<4;++i){ev.param_id=info[i].id;ev.value=initials[i];ev.header.time=0;events.event=&ev.header;params->flush(p,&ins,&outs);}events.event=nullptr;
  req(p->activate(p,sr,1,256)&&p->start_processing(p),"activate");p->reset(p);
  Reference refs[2];double values[]={10,3,.8,.5};double energy=0;int64_t offset=0;
  std::array<double,256> left{},right{},outL{},outR{};double* ip[]={left.data(),right.data()},*op[]={outL.data(),outR.data()};
  clap_audio_buffer_t in{},out{};in.data64=ip;out.data64=op;in.channel_count=out.channel_count=2;
  clap_process_t proc{};proc.audio_inputs=&in;proc.audio_outputs=&out;proc.audio_inputs_count=proc.audio_outputs_count=1;proc.in_events=&ins;proc.out_events=&outs;
  for(int block=0;block<120;++block){
   proc.frames_count=block%2?127:256;proc.steady_time=offset;
   for(unsigned j=0;j<proc.frames_count;++j){const double x=block<30?.2*std::sin(2*std::numbers::pi*1000*(offset+j)/sr):0;left[j]=x;right[j]=block<10?0:-.4*x;}
   int change=-1;double next=0;if(block==3){change=0;next=5;}if(block==6){change=1;next=7;}if(block==9){change=2;next=4;}if(block==12){change=3;next=.75;}
   events.event=nullptr;if(change>=0){ev.header.time=64;ev.param_id=info[change].id;ev.value=next;events.event=&ev.header;}
   req(p->process(p,&proc)==CLAP_PROCESS_CONTINUE,"process");
   for(unsigned j=0;j<proc.frames_count;++j){
    if(change>=0&&j==64)values[change]=next;
    const double a=refs[0].process(left[j],sr,values[0],values[1],values[2],values[3]),b=refs[1].process(right[j],sr,values[0],values[1],values[2],values[3]);
    req(std::isfinite(outL[j])&&std::isfinite(outR[j])&&std::abs(a-outL[j])<1e-8&&std::abs(b-outR[j])<1e-8,"time-domain reference sample mismatch");
    energy+=outL[j]*outL[j];if(block<10)req(outR[j]==0,"stereo isolation");
   }
   offset+=proc.frames_count;
  }
  req(energy>1e-5,"nonzero processing");events.event=nullptr;
  for(unsigned i=0;i<4;++i){double current=0;req(params->get_value(p,info[i].id,&current)&&current==values[i],"automation readback");}
  p->reset(p);left.fill(0);right.fill(0);proc.frames_count=256;proc.steady_time=offset;
  req(p->process(p,&proc)==CLAP_PROCESS_CONTINUE,"reset processing");for(unsigned j=0;j<256;++j)req(outL[j]==0&&outR[j]==0,"reset clears tails");
  p->stop_processing(p);p->deactivate(p);
 }
 p->destroy(p);entry->deinit();
#if defined(_WIN32)
 FreeLibrary(lib);
#else
 dlclose(lib);
#endif
 std::cout<<"Generated time CLAP: delay, tremolo, chorus and ambience, independent history equations, all four parameter automations, reset and three rates passed.\n";
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
