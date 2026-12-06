// Independently check generated mixed DSP against explicit numerical equations.
#define CLAP_EXPORT
#include <clap/clap.h>
#include "mixed_path.hpp"
#include <algorithm>
#include <array>
#include <cmath>
#include <cstring>
#include <filesystem>
#include <iostream>
#include <numbers>
#include <stdexcept>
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
}
int main(){try{
 const auto path=std::filesystem::u8path(CHIPDIP_MIXED_PATH);
#if defined(_WIN32)
 auto lib=LoadLibraryW(path.c_str());req(lib!=nullptr,"load");auto* entry=reinterpret_cast<const clap_plugin_entry_t*>(GetProcAddress(lib,"clap_entry"));
#else
 auto lib=dlopen(path.c_str(),RTLD_NOW|RTLD_LOCAL);req(lib!=nullptr,"load");auto* entry=static_cast<const clap_plugin_entry_t*>(dlsym(lib,"clap_entry"));
#endif
 req(entry&&entry->init(CHIPDIP_MIXED_PATH),"entry");
 auto* factory=static_cast<const clap_plugin_factory_t*>(entry->get_factory(CLAP_PLUGIN_FACTORY_ID));req(factory&&factory->get_plugin_count(factory)==1,"factory");
 auto* desc=factory->get_plugin_descriptor(factory,0);req(desc&&!std::strcmp(desc->id,"com.chipdip.export.mixed"),"identity");
 clap_host_t host{CLAP_VERSION,nullptr,"Mixed export test","CHIPDIP","","0.1",ext,request,request,request};
 auto* p=factory->create_plugin(factory,&host,desc->id);req(p&&p->init(p),"init");
 auto* params=static_cast<const clap_plugin_params_t*>(p->get_extension(p,CLAP_EXT_PARAMS));req(params&&params->count(p)==7,"params");
 const double mins[]={-36,40,40,1,-60,-60,-24},maxs[]={12,18000,18000,8,0,0,0},initials[]={-6,100,3000,2,-24,-60,-9};
 std::array<clap_param_info_t,7> info{};for(unsigned i=0;i<7;++i){req(params->get_info(p,i,&info[i]),"param info");req(info[i].min_value==mins[i]&&info[i].max_value==maxs[i]&&info[i].default_value==initials[i],"param range");}
 req(!p->activate(p,32000,1,256),"reject rates where full filter range exceeds Nyquist");
 clap_event_param_value_t ev{};ev.header.size=sizeof(ev);ev.header.space_id=CLAP_CORE_EVENT_SPACE_ID;ev.header.type=CLAP_EVENT_PARAM_VALUE;ev.param_id=info[2].id;ev.note_id=ev.port_index=ev.channel=ev.key=-1;
 Events events{};clap_input_events_t ins{&events,count,get};clap_output_events_t outs{nullptr,drop};
 for(double sr:{44100.,48000.,96000.}){
  ev.value=3000;ev.header.time=0;events.event=&ev.header;params->flush(p,&ins,&outs);events.event=nullptr;
  req(p->activate(p,sr,1,256)&&p->start_processing(p),"activate");p->reset(p);
  Reference refs[2];double cutoff=3000,energy=0;
  std::array<double,256> left{},right{},outL{},outR{};double* ip[]={left.data(),right.data()},*op[]={outL.data(),outR.data()};
  clap_audio_buffer_t in{},out{};in.data64=ip;out.data64=op;in.channel_count=out.channel_count=2;
  clap_process_t proc{};proc.audio_inputs=&in;proc.audio_outputs=&out;proc.audio_inputs_count=proc.audio_outputs_count=1;proc.in_events=&ins;proc.out_events=&outs;
  for(int block=0;block<12;++block){
   proc.frames_count=block%2?127:256;proc.steady_time=block*256;
   for(unsigned j=0;j<proc.frames_count;++j){const double x=.8*std::sin(2*std::numbers::pi*1000*(block*256+j)/sr);left[j]=x;right[j]=block<6?0:-.4*x;}
   ev.header.time=64;ev.value=900;events.event=block==3?&ev.header:nullptr;
   req(p->process(p,&proc)==CLAP_PROCESS_CONTINUE,"process");
   for(unsigned j=0;j<proc.frames_count;++j){
    if(block==3&&j==64)cutoff=900;
    const double a=refs[0].process(left[j],sr,cutoff),b=refs[1].process(right[j],sr,cutoff);
    req(std::isfinite(outL[j])&&std::isfinite(outR[j])&&std::abs(a-outL[j])<1e-9&&std::abs(b-outR[j])<1e-9,"reference sample mismatch");energy+=outL[j]*outL[j];
   }
  }
  req(energy>1e-5,"nonzero processing");events.event=nullptr;
  double current=0;req(params->get_value(p,info[2].id,&current)&&current==900,"automation readback");
  p->stop_processing(p);p->deactivate(p);
 }
 p->destroy(p);entry->deinit();
#if defined(_WIN32)
 FreeLibrary(lib);
#else
 dlclose(lib);
#endif
 std::cout<<"Generated mixed CLAP: seven stages, independent reference equations, stereo isolation, cutoff automation and three sample rates passed.\n";
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
