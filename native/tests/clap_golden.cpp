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
}
int main(int argc,char** argv){try{
 req(argc>=5&&(argc-3)%2==0,"usage: host binary identity kind value ...");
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
 p->destroy(p);entry->deinit();
#if defined(_WIN32)
 FreeLibrary(lib);
#else
 dlclose(lib);
#endif
 std::cout<<"PASS bit-identical exported CLAP "<<argv[2]<<" (3 rates, stereo, uneven blocks)\n";return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
