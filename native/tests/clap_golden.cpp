// Test-only host for actual repository-generated CLAP binaries. The oracle is
// frozen BC08 scalar DSP, never the production block chain.
#define CLAP_EXPORT
#include <clap/clap.h>
#define chipdip bc08_clap_oracle
#include "../../tests/fixtures/bc09/legacy/dsp.hpp"
#undef chipdip
#include <array>
#include <bit>
#include <cmath>
#include <cstring>
#include <filesystem>
#include <iostream>
#include <fstream>
#include <iterator>
#include <stdexcept>
#if defined(_WIN32)
#define NOMINMAX
#include <windows.h>
#else
#include <dlfcn.h>
#endif
namespace{
void req(bool v,const char* msg){if(!v)throw std::runtime_error(msg);}
const void* CLAP_ABI ext(const clap_host_t*,const char*){return nullptr;}
void CLAP_ABI request(const clap_host_t*){}
struct Stream{std::vector<uint8_t> bytes;size_t offset=0;};
int64_t CLAP_ABI writeState(const clap_ostream_t* st,const void* data,uint64_t n){auto& s=*static_cast<Stream*>(st->ctx);n=std::min<uint64_t>(n,5);const auto* b=static_cast<const uint8_t*>(data);s.bytes.insert(s.bytes.end(),b,b+n);return n;}
int64_t CLAP_ABI readState(const clap_istream_t* st,void* data,uint64_t n){auto& s=*static_cast<Stream*>(st->ctx);n=std::min<uint64_t>({n,3,s.bytes.size()-s.offset});if(n)std::memcpy(data,s.bytes.data()+s.offset,n);s.offset+=n;return n;}
struct Input{clap_event_param_value_t event{};clap_input_events_t api{this,size,get};
 static uint32_t CLAP_ABI size(const clap_input_events_t*){return 1;}
 static const clap_event_header_t* CLAP_ABI get(const clap_input_events_t* e,uint32_t i){return i?nullptr:&static_cast<Input*>(e->ctx)->event.header;}
 Input(clap_id id,double value,uint32_t frame){event.header={sizeof(event),frame,CLAP_CORE_EVENT_SPACE_ID,CLAP_EVENT_PARAM_VALUE,0};event.param_id=id;event.note_id=event.port_index=event.channel=event.key=-1;event.value=value;}
};
void stateTest(const clap_plugin_t* p,const clap_plugin_params_t* params,const char* mode,const std::filesystem::path& dir,clap_id valueId,clap_id mixId){
 const std::string m=mode;const bool legacy=m=="save-v1";
 auto* state=static_cast<const clap_plugin_state_t*>(p->get_extension(p,CLAP_EXT_STATE));req(state&&params->count(p)==(legacy?1u:2u),"state interfaces");
 clap_param_info_t info{};req(params->get_info(p,0,&info)&&info.id==valueId,"legacy parameter ID");
 if(!legacy)req(params->get_info(p,1,&info)&&info.id==mixId&&info.min_value==0&&info.max_value==1&&info.default_value==.25,"mix metadata");
 auto save=[&](const char* file){Stream s;clap_ostream_t out{&s,writeState};req(state->save(p,&out),"save");std::ofstream f(dir/file,std::ios::binary|std::ios::trunc);req(bool(f.write(reinterpret_cast<const char*>(s.bytes.data()),s.bytes.size())),"state file");};
 auto load=[&](const char* file){std::ifstream f(dir/file,std::ios::binary);req(bool(f),"open state");Stream s;s.bytes.assign(std::istreambuf_iterator<char>(f),{});clap_istream_t in{&s,readState};req(state->load(p,&in),"load");};
 auto verify=[&](clap_id id,double v){double x=0;req(params->get_value(p,id,&x)&&x==v,"parameter restore");};
 if(legacy){Input e(valueId,-12,0);params->flush(p,&e.api,nullptr);save("clap-v1.state");}
 else if(m=="migrate"){load("clap-v1.state");verify(mixId,1);}
 else if(m=="roundtrip"){
  load("clap-v2.state");verify(mixId,.25);
  std::ifstream f(dir/"clap-v2.state",std::ios::binary);Stream future;future.bytes.assign(std::istreambuf_iterator<char>(f),{});req(future.bytes.size()==32,"state fixture size");
  future.bytes[4]=3;const uint8_t record[]={0x23,0x01,0,0,0,0,0,0,0,0,0xe0,0x3f};future.bytes.insert(future.bytes.end(),record,record+12);
  auto attempt=[&](Stream x){clap_istream_t in{&x,readState};return state->load(p,&in);};
  req(attempt(future),"future unknown ID rejected");verify(valueId,-12);verify(mixId,.25);
  auto duplicate=future;duplicate.bytes[4]=4;duplicate.bytes.insert(duplicate.bytes.end(),record,record+12);req(!attempt(duplicate),"duplicate unknown ID accepted");
  auto invalid=future;invalid.bytes[42]=0xf8;invalid.bytes[43]=0x7f;req(!attempt(invalid),"NaN unknown accepted");verify(mixId,.25);
  std::cout<<"PASS unknown CLAP record skipped; duplicate and NaN rejected\n";
 }
 else throw std::runtime_error("unknown mode");
 verify(valueId,-12);
 req(p->activate(p,48000,1,257)&&p->start_processing(p),"activate");
 std::array<double,257> l{},r{},ol{},orr{};l.fill(.125);r.fill(-.25);double* ip[]={l.data(),r.data()},*op[]={ol.data(),orr.data()};
 clap_audio_buffer_t in{},out{};in.data64=ip;out.data64=op;in.channel_count=out.channel_count=2;clap_process_t d{};d.frames_count=257;d.audio_inputs=&in;d.audio_outputs=&out;d.audio_inputs_count=d.audio_outputs_count=1;
 Input edit(mixId,.25,129);if(m=="migrate")d.in_events=&edit.api;
 req(p->process(p,&d)==CLAP_PROCESS_CONTINUE,"process");const double gain=std::pow(10.,-12./20.);
 for(size_t i=0;i<l.size();++i){const double mix=m=="roundtrip"||(m=="migrate"&&i>=129)?.25:1;const double a=mix==1?l[i]*gain:l[i]+(l[i]*gain-l[i])*mix,b=mix==1?r[i]*gain:r[i]+(r[i]*gain-r[i])*mix;req(ol[i]==a&&orr[i]==b,"state audio or timed mix mismatch");}
 p->stop_processing(p);p->deactivate(p);
 if(m=="migrate"){verify(mixId,.25);save("clap-v2.state");std::ifstream f(dir/"clap-v2.state",std::ios::binary);Stream bad;bad.bytes.assign(std::istreambuf_iterator<char>(f),{});req(!bad.bytes.empty(),"bad fixture");bad.bytes.pop_back();clap_istream_t in{&bad,readState};req(!state->load(p,&in),"truncated accepted");verify(mixId,.25);}
 if(m=="roundtrip")save("clap-v2-copy.state");std::cout<<"PASS native CLAP state "<<m<<"\n";
}
}
int main(int argc,char** argv){try{
 const bool stateMode=argc==8&&std::string(argv[3])=="--state";
 req(stateMode||(argc>=5&&(argc-3)%2==0),"usage: host binary identity kind value ... or --state mode dir value-id mix-id");
 const auto path=std::filesystem::u8path(argv[1]);
#if defined(_WIN32)
 auto lib=LoadLibraryW(path.c_str());req(lib!=nullptr,"load");auto* entry=reinterpret_cast<const clap_plugin_entry_t*>(GetProcAddress(lib,"clap_entry"));
#else
 auto lib=dlopen(path.c_str(),RTLD_NOW|RTLD_LOCAL);req(lib!=nullptr,"load");auto* entry=static_cast<const clap_plugin_entry_t*>(dlsym(lib,"clap_entry"));
#endif
 req(entry&&entry->init(argv[1]),"entry");
 auto* factory=static_cast<const clap_plugin_factory_t*>(entry->get_factory(CLAP_PLUGIN_FACTORY_ID));req(factory&&factory->get_plugin_count(factory)==1,"factory");
 auto* desc=factory->get_plugin_descriptor(factory,0);req(desc&&!std::strcmp(desc->id,argv[2]),"identity");
 clap_host_t host{CLAP_VERSION,nullptr,"BC09 golden","CHIPDIP","","0.1",ext,request,request,request};
 auto* p=factory->create_plugin(factory,&host,desc->id);req(p&&p->init(p),"init");
 auto* params=static_cast<const clap_plugin_params_t*>(p->get_extension(p,CLAP_EXT_PARAMS));
 if(stateMode){stateTest(p,params,argv[4],std::filesystem::u8path(argv[5]),static_cast<clap_id>(std::stoul(argv[6])),static_cast<clap_id>(std::stoul(argv[7])));}
 else{
 req(params&&params->count(p)==static_cast<unsigned>((argc-3)/2),"parameter count");
 for(int i=3;i<argc;i+=2){clap_param_info_t info{};req(params->get_info(p,(i-3)/2,&info)&&info.default_value==std::stod(argv[i+1]),"parameter default");}
 for(double sr:{44100.,48000.,96000.}){
  req(p->activate(p,sr,1,257)&&p->start_processing(p),"activate");p->reset(p);
  std::array<std::vector<bc08_clap_oracle::Stage>,2> reference;
  for(auto& chain:reference)for(int i=3;i<argc;i+=2)chain.emplace_back(argv[i],std::stod(argv[i+1]),sr);
  std::array<double,257> l{},r{},ol{},orr{};double* inPtr[]={l.data(),r.data()},*outPtr[]={ol.data(),orr.data()};
  clap_audio_buffer_t in{},out{};in.data64=inPtr;out.data64=outPtr;in.channel_count=out.channel_count=2;
  clap_process_t proc{};proc.audio_inputs=&in;proc.audio_outputs=&out;proc.audio_inputs_count=proc.audio_outputs_count=1;
  size_t offset=0;
  for(size_t block=0;block<100;++block){
   proc.frames_count=block%2?127:257;proc.steady_time=offset;
   for(size_t i=0;i<proc.frames_count;++i){const double t=offset+i;const double amp=block<2?0:block<10?.003:block<80?.35:0;l[i]=amp*std::sin(t*.13);r[i]=amp*.7*std::cos(t*.17);}
   req(p->process(p,&proc)==CLAP_PROCESS_CONTINUE,"process");
   for(size_t i=0;i<proc.frames_count;++i)for(size_t ch=0;ch<2;++ch){
    double expected=ch?r[i]:l[i];for(auto& stage:reference[ch])expected=stage.process(expected);
    const double actual=ch?orr[i]:ol[i];
    if(!std::isfinite(actual)||std::bit_cast<uint64_t>(actual)!=std::bit_cast<uint64_t>(expected)){std::cerr<<"GOLDEN_AUDIO_MISMATCH rate="<<sr<<" frame="<<offset+i<<" channel="<<ch<<" actual="<<actual<<" expected="<<expected<<"\n";return 42;}
   }
   offset+=proc.frames_count;
  }
  p->stop_processing(p);p->deactivate(p);
 }
 }
 p->destroy(p);entry->deinit();
#if defined(_WIN32)
 FreeLibrary(lib);
#else
 dlclose(lib);
#endif
 std::cout<<"PASS bit-identical exported CLAP "<<argv[2]<<" (3 rates, stereo, uneven blocks)\n";return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
