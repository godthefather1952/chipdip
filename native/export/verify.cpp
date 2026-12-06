// Independent host checks only the build-generated repository-owned plugin path.
#define CLAP_EXPORT
#include <clap/clap.h>
#include "export_path.hpp"
#include <algorithm>
#include <array>
#include <cmath>
#include <cstring>
#include <filesystem>
#include <iostream>
#include <stdexcept>
#include <vector>
#if defined(_WIN32)
#define NOMINMAX
#include <windows.h>
#else
#include <dlfcn.h>
#endif
namespace{
void require(bool v,const char* msg){if(!v)throw std::runtime_error(msg);}
const void* CLAP_ABI ext(const clap_host_t*,const char*){return nullptr;}
void CLAP_ABI request(const clap_host_t*){}
struct Events{const clap_event_header_t* h=nullptr;};
uint32_t CLAP_ABI count(const clap_input_events_t* e){return static_cast<Events*>(e->ctx)->h?1:0;}
const clap_event_header_t* CLAP_ABI get(const clap_input_events_t* e,uint32_t i){return i?nullptr:static_cast<Events*>(e->ctx)->h;}
bool CLAP_ABI drop(const clap_output_events_t*,const clap_event_header_t*){return false;}
struct Stream{std::vector<uint8_t> bytes;size_t offset=0;};
int64_t CLAP_ABI write(const clap_ostream_t* st,const void* data,uint64_t n){
 auto& s=*static_cast<Stream*>(st->ctx);n=std::min<uint64_t>(n,5);auto b=static_cast<const uint8_t*>(data);s.bytes.insert(s.bytes.end(),b,b+n);return n;
}
int64_t CLAP_ABI read(const clap_istream_t* st,void* data,uint64_t n){
 auto& s=*static_cast<Stream*>(st->ctx);n=std::min<uint64_t>({n,3,s.bytes.size()-s.offset});std::memcpy(data,s.bytes.data()+s.offset,n);s.offset+=n;return n;
}
void requireAudioClose(double a,double b){require(std::isfinite(a)&&std::abs(a-b)<1e-6,"audio mismatch");}
}
int main(){
 try{
  const auto path=std::filesystem::u8path(CHIPDIP_EXPORT_PATH);
#if defined(_WIN32)
  auto lib=LoadLibraryW(path.c_str());require(lib,"load failed");auto* entry=reinterpret_cast<const clap_plugin_entry_t*>(GetProcAddress(lib,"clap_entry"));
#else
  auto lib=dlopen(path.c_str(),RTLD_NOW|RTLD_LOCAL);require(lib,"load failed");auto* entry=static_cast<const clap_plugin_entry_t*>(dlsym(lib,"clap_entry"));
#endif
  require(entry&&clap_version_is_compatible(entry->clap_version)&&entry->init(CHIPDIP_EXPORT_PATH),"entry");
  auto* factory=static_cast<const clap_plugin_factory_t*>(entry->get_factory(CLAP_PLUGIN_FACTORY_ID));require(factory&&factory->get_plugin_count(factory)==1,"factory");
  auto* desc=factory->get_plugin_descriptor(factory,0);require(desc&&!std::strcmp(desc->id,"com.chipdip.export.gainchain"),"descriptor");
  clap_host_t host{CLAP_VERSION,nullptr,"Export test host","CHIPDIP","","0.1",ext,request,request,request};
  const auto* p=factory->create_plugin(factory,&host,desc->id);require(p&&p->init(p),"init");
  auto* params=static_cast<const clap_plugin_params_t*>(p->get_extension(p,CLAP_EXT_PARAMS));auto* state=static_cast<const clap_plugin_state_t*>(p->get_extension(p,CLAP_EXT_STATE));
  auto* ports=static_cast<const clap_plugin_audio_ports_t*>(p->get_extension(p,CLAP_EXT_AUDIO_PORTS));
  require(params&&state&&ports&&params->count(p)==2&&ports->count(p,true)==1&&ports->count(p,false)==1,"extensions");
  clap_param_info_t first{},second{};require(params->get_info(p,0,&first)&&params->get_info(p,1,&second)&&first.id!=second.id,"params");
  requireAudioClose(first.default_value,-6);requireAudioClose(second.default_value,3);
  clap_event_param_value_t ev{};ev.header.size=sizeof(ev);ev.header.space_id=CLAP_CORE_EVENT_SPACE_ID;ev.header.type=CLAP_EVENT_PARAM_VALUE;ev.param_id=first.id;ev.note_id=ev.port_index=ev.channel=ev.key=-1;ev.value=-12;
  Events events{};clap_input_events_t ins{&events,count,get};clap_output_events_t outs{nullptr,drop};
  Stream stream;clap_ostream_t output{&stream,write};require(state->save(p,&output),"save");
  events.h=&ev.header;params->flush(p,&ins,&outs);events.h=nullptr;
  double value=0;require(params->get_value(p,first.id,&value),"read value");requireAudioClose(value,-12);
  clap_istream_t input{&stream,read};require(state->load(p,&input),"load");require(params->get_value(p,first.id,&value),"restored value");requireAudioClose(value,-6);
  Stream corrupt=stream;corrupt.bytes.pop_back();corrupt.offset=0;clap_istream_t bad{&corrupt,read};require(!state->load(p,&bad),"reject truncated state");require(params->get_value(p,first.id,&value),"unchanged");requireAudioClose(value,-6);
  for(double rate:{44100.,48000.,96000.}){
   require(p->activate(p,rate,1,256)&&p->start_processing(p),"activate");p->reset(p);
   std::array<float,256> a{},b{},c{},d{};a.fill(.1f);b.fill(-.05f);
   float* i[]={a.data(),b.data()},*o[]={c.data(),d.data()};
   clap_audio_buffer_t in{},out{};in.data32=i;out.data32=o;in.channel_count=out.channel_count=2;
   clap_process_t proc{};proc.audio_inputs=&in;proc.audio_outputs=&out;proc.audio_inputs_count=proc.audio_outputs_count=1;proc.frames_count=127;proc.in_events=&ins;proc.out_events=&outs;
   ev.header.time=64;events.h=&ev.header;require(p->process(p,&proc)==CLAP_PROCESS_CONTINUE,"process");
   for(unsigned j=0;j<127;++j){const double k=std::pow(10.,(j<64?-3.:-9.)/20.);requireAudioClose(c[j],.1*k);requireAudioClose(d[j],-.05*k);}
   events.h=nullptr;double da[16]{},db[16]{};double* di[]={da,db};in.data32=out.data32=nullptr;in.data64=out.data64=di;proc.frames_count=16;
   require(p->process(p,&proc)==CLAP_PROCESS_CONTINUE,"in-place 64-bit silence");for(int j=0;j<16;++j){requireAudioClose(da[j],0);requireAudioClose(db[j],0);}
   p->stop_processing(p);p->deactivate(p);stream.offset=0;require(state->load(p,&input),"reset state");
  }
  p->destroy(p);entry->deinit();
#if defined(_WIN32)
  FreeLibrary(lib);
#else
  dlclose(lib);
#endif
  std::cout<<"Generated CLAP: dynamic load, two independent parameters, sample-accurate automation, stereo gain, rates, in-place double precision silence, partial stream state restoration passed.\n";
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
