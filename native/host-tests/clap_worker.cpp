// Test-only isolated process. Fixed repository fixture path; never loads user paths.
#define CLAP_EXPORT
#include <clap/clap.h>
#include <clap/ext/thread-check.h>
#include "fixture_path.hpp"
#include "../src/analysis.hpp"
#include <sstream>
#include <algorithm>
#include <array>
#include <charconv>
#include <cmath>
#include <cstring>
#include <filesystem>
#include <iomanip>
#include <iostream>
#include <numbers>
#include <stdexcept>
#include <string>
#include <string_view>
#include <vector>
#if defined(_WIN32)
#define NOMINMAX
#include <windows.h>
#else
#include <dlfcn.h>
#endif
namespace {
void require(bool ok,const char* why){if(!ok)throw std::runtime_error(why);}
struct Library{
#if defined(_WIN32)
 HMODULE handle=nullptr;
#else
 void* handle=nullptr;
#endif
 explicit Library(const std::filesystem::path& p){
#if defined(_WIN32)
  handle=LoadLibraryW(p.c_str());
#else
  handle=dlopen(p.c_str(),RTLD_NOW|RTLD_LOCAL);
#endif
  require(handle!=nullptr,"fixture load failed");
 }
 ~Library(){
#if defined(_WIN32)
  if(handle)FreeLibrary(handle);
#else
  if(handle)dlclose(handle);
#endif
 }
 const clap_plugin_entry_t* entry()const{
#if defined(_WIN32)
  return reinterpret_cast<const clap_plugin_entry_t*>(GetProcAddress(handle,"clap_entry"));
#else
  return static_cast<const clap_plugin_entry_t*>(dlsym(handle,"clap_entry"));
#endif
 }
 Library(const Library&)=delete;Library& operator=(const Library&)=delete;
};
struct HostState{bool audio=false,unsupportedRequest=false;};
HostState& hostState(const clap_host_t* h){return *static_cast<HostState*>(h->host_data);}
bool CLAP_ABI isMain(const clap_host_t* h){return !hostState(h).audio;}
bool CLAP_ABI isAudio(const clap_host_t* h){return hostState(h).audio;}
const clap_host_thread_check_t threadCheck={isMain,isAudio};
const void* CLAP_ABI getExt(const clap_host_t*,const char* id){return id&&!std::strcmp(id,CLAP_EXT_THREAD_CHECK)?&threadCheck:nullptr;}
void CLAP_ABI request(const clap_host_t* h){hostState(h).unsupportedRequest=true;}
struct Session{
 const clap_plugin_entry_t* e=nullptr;
 const clap_plugin_t* p=nullptr;
 HostState state{};
 clap_host_t host{CLAP_VERSION,&state,"CHIPDIP Fixture Host","CHIPDIP","https://github.com/godthefather1952/chipdip","0.3",getExt,request,request,request};
 bool entryReady=false,active=false,processing=false;
 ~Session(){
  if(p){
   state.audio=true;if(processing)p->stop_processing(p);state.audio=false;
   if(active)p->deactivate(p);p->destroy(p);
  }
  if(entryReady)e->deinit();
 }
};
struct InputEvents{const clap_event_header_t* single=nullptr;};
uint32_t CLAP_ABI eventCount(const clap_input_events_t* e){return static_cast<InputEvents*>(e->ctx)->single?1u:0u;}
const clap_event_header_t* CLAP_ABI eventAt(const clap_input_events_t* e,uint32_t i){return i==0?static_cast<InputEvents*>(e->ctx)->single:nullptr;}
bool CLAP_ABI discard(const clap_output_events_t*,const clap_event_header_t*){return false;}
int parseInt(const char* raw){
 int v=0;std::string_view s(raw);auto r=std::from_chars(s.data(),s.data()+s.size(),v);require(r.ec==std::errc{}&&r.ptr==s.data()+s.size(),"invalid integer");return v;
}
void jsonString(std::ostream& out,std::string_view s){
 out<<'"';for(unsigned char c:s){if(c=='"'||c=='\\')out<<'\\'<<c;else if(c<32)out<<'?';else out<<c;}out<<'"';
}
double rmsDb(double sum,uint32_t n){return 20*std::log10(std::max(1e-12,std::sqrt(sum/n)));}
}
int main(int argc,char** argv){
 try{
  require(argc==5,"usage: worker sampleRate blockSize gainDb tone|silence|profile");
  const int rate=parseInt(argv[1]),block=parseInt(argv[2]),gain=parseInt(argv[3]);
  const std::string_view mode(argv[4]);
  require(rate==44100||rate==48000||rate==96000,"unsupported sample rate");
  require(block>=16&&block<=1024&&gain>=-24&&gain<=12,"request outside limits");
  require(mode=="tone"||mode=="silence"||mode=="profile","unsupported input mode");
  require(mode!="profile"||rate==chipdip::measurementRate,"profile requires 48 kHz");
  const auto fixture=std::filesystem::u8path(CHIPDIP_FIXTURE_PATH);
  Library library(fixture);Session s;
  s.e=library.entry();require(s.e&&clap_version_is_compatible(s.e->clap_version),"invalid CLAP entry");
  require(s.e->init(CHIPDIP_FIXTURE_PATH),"entry init failed");s.entryReady=true;
  const auto* factory=static_cast<const clap_plugin_factory_t*>(s.e->get_factory(CLAP_PLUGIN_FACTORY_ID));
  require(factory&&factory->get_plugin_count(factory)==1,"unexpected factory");
  const auto* desc=factory->get_plugin_descriptor(factory,0);
  require(desc&&desc->id&&std::string_view(desc->id)=="com.chipdip.test.gain","unexpected fixture ID");
  s.p=factory->create_plugin(factory,&s.host,desc->id);require(s.p!=nullptr,"instance creation failed");
  require(s.p->init(s.p),"plugin init failed");
  const auto* ports=static_cast<const clap_plugin_audio_ports_t*>(s.p->get_extension(s.p,CLAP_EXT_AUDIO_PORTS));
  const auto* params=static_cast<const clap_plugin_params_t*>(s.p->get_extension(s.p,CLAP_EXT_PARAMS));
  require(ports&&params,"missing required extensions");
  require(ports->count(s.p,true)==1&&ports->count(s.p,false)==1,"unsupported port layout");
  clap_audio_port_info_t inPort{},outPort{};
  require(ports->get(s.p,0,true,&inPort)&&ports->get(s.p,0,false,&outPort)&&inPort.channel_count==2&&outPort.channel_count==2,"unsupported channel layout");
  require(params->count(s.p)==1,"unexpected parameter count");
  clap_param_info_t info{};double before=0,after=0;
  require(params->get_info(s.p,0,&info)&&params->get_value(s.p,info.id,&before),"parameter discovery failed");
  require(std::isfinite(info.min_value)&&std::isfinite(info.max_value)&&std::isfinite(info.default_value)&&std::isfinite(before)&&gain>=info.min_value&&gain<=info.max_value,"invalid parameter range");
  clap_event_param_value_t ev{};
  ev.header.size=sizeof(ev);ev.header.space_id=CLAP_CORE_EVENT_SPACE_ID;ev.header.type=CLAP_EVENT_PARAM_VALUE;
  ev.param_id=info.id;ev.cookie=info.cookie;ev.note_id=ev.port_index=ev.channel=ev.key=-1;ev.value=gain;
  InputEvents events{&ev.header};clap_input_events_t inputEvents{&events,eventCount,eventAt};
  clap_output_events_t outputEvents{nullptr,discard};
  params->flush(s.p,&inputEvents,&outputEvents);events.single=nullptr;
  require(params->get_value(s.p,info.id,&after)&&std::isfinite(after),"parameter readback failed");
  require(s.p->activate(s.p,rate,1,static_cast<uint32_t>(block)),"activation failed");s.active=true;
  std::array<std::vector<float>,2> inputs{std::vector<float>(block),std::vector<float>(block)},outputs{std::vector<float>(block),std::vector<float>(block)};
  float* inPtrs[]={inputs[0].data(),inputs[1].data()},*outPtrs[]={outputs[0].data(),outputs[1].data()};
  clap_audio_buffer_t input{};input.data32=inPtrs;input.channel_count=2;
  clap_audio_buffer_t output{};output.data32=outPtrs;output.channel_count=2;
  clap_process_t process{};process.audio_inputs=&input;process.audio_outputs=&output;process.audio_inputs_count=process.audio_outputs_count=1;
  process.in_events=&inputEvents;process.out_events=&outputEvents;
  std::array<double,2> inPower{},outPower{};
  s.state.audio=true;require(s.p->start_processing(s.p),"start processing failed");s.processing=true;
  s.p->reset(s.p);
  for(int offset=0;offset<rate;offset+=block){
   const int count=std::min(block,rate-offset);process.frames_count=static_cast<uint32_t>(count);process.steady_time=offset;
   for(int i=0;i<count;++i){
    const float x=mode!="silence"?static_cast<float>(0.1*std::sin(2*std::numbers::pi*1000*(offset+i)/rate)):0.0f;
    inputs[0][i]=x;inputs[1][i]=x*0.5f;outputs[0][i]=outputs[1][i]=0;
   }
   require(s.p->process(s.p,&process)==CLAP_PROCESS_CONTINUE,"unexpected process status");
   for(unsigned c=0;c<2;++c)for(int i=0;i<count;++i){
    const double a=inputs[c][i],b=outputs[c][i];require(std::isfinite(b),"nonfinite output");
    inPower[c]+=a*a;outPower[c]+=b*b;
   }
  }
  std::ostringstream analysis;
  if(mode=="profile"){
   int64_t steady=rate;
   auto measure=[&](double hz,double level){
    chipdip::CoherentProbe capture(hz);
    const double amp=chipdip::linear(level),w=2*std::numbers::pi*hz/rate;
    s.p->reset(s.p);
    for(int offset=0;offset<2*chipdip::measurementFrames;offset+=block){
     const int count=std::min(block,2*chipdip::measurementFrames-offset);
     process.frames_count=static_cast<uint32_t>(count);process.steady_time=steady;steady+=count;
     output.constant_mask=0;
     for(int i=0;i<count;++i){
      const float x=static_cast<float>(amp*std::sin(w*(offset+i)));
      inputs[0][i]=x;inputs[1][i]=x*0.5f;outputs[0][i]=outputs[1][i]=0;
     }
     require(s.p->process(s.p,&process)==CLAP_PROCESS_CONTINUE,"profile process failed");
     for(int i=0;i<count;++i){
      require(std::isfinite(outputs[1][i]),"nonfinite right output");
      capture.push(outputs[0][i],offset+i);
     }
    }
    return capture.finish();
   };
   analysis<<std::setprecision(10);
   chipdip::writeAnalysisWith(analysis,measure,-18,"trusted-clap-steady-tone-v1");
  }
  s.p->stop_processing(s.p);s.processing=false;s.state.audio=false;s.p->deactivate(s.p);s.active=false;
  require(!s.state.unsupportedRequest,"unsupported host callback");
  std::cout<<std::setprecision(10)<<"{\"protocol\":\""<<(mode=="profile"?"trusted-clap-profile-v1":"trusted-clap-tone-v1")<<"\",\"source\":\"repository-fixture\",\"pluginId\":";
  jsonString(std::cout,desc->id);
  std::cout<<",\"sampleRate\":"<<rate<<",\"frames\":"<<rate<<",\"blockSize\":"<<block<<",\"channels\":2,\"mode\":";
  jsonString(std::cout,mode);
  std::cout<<",\"parameter\":{\"id\":"<<info.id<<",\"name\":";
  const auto* end=std::find(info.name,info.name+sizeof(info.name),'\0');
  jsonString(std::cout,std::string_view(info.name,static_cast<size_t>(end-info.name)));
  std::cout<<",\"min\":"<<info.min_value<<",\"max\":"<<info.max_value<<",\"default\":"<<info.default_value<<",\"before\":"<<before<<",\"after\":"<<after<<"},\"inputRmsDb\":["<<rmsDb(inPower[0],rate)<<","<<rmsDb(inPower[1],rate)<<"],\"outputRmsDb\":["<<rmsDb(outPower[0],rate)<<","<<rmsDb(outPower[1],rate)<<"]"<<analysis.str()<<"}\n";
  return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
