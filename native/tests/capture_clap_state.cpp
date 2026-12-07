// Capture-only host. Never constructs or edits serialized records.
#include <clap/clap.h>
#include <dlfcn.h>
#include <fstream>
#include <iostream>
#include <cstring>
#include <stdexcept>
#include <vector>
#include <cstdint>
static void req(bool x,const char* m){if(!x)throw std::runtime_error(m);}
static const void* CLAP_ABI ext(const clap_host_t*,const char*){return nullptr;}
static void CLAP_ABI noop(const clap_host_t*){}
static int64_t CLAP_ABI write(const clap_ostream_t* s,const void* p,uint64_t n){auto& b=*static_cast<std::vector<uint8_t>*>(s->ctx);if(n>1024*1024-b.size())return -1;auto* q=static_cast<const uint8_t*>(p);b.insert(b.end(),q,q+n);return n;}
int main(int argc,char** argv){try{
 req(argc==4,"binary identity output");auto lib=dlopen(argv[1],RTLD_NOW|RTLD_LOCAL);req(lib,"dlopen");auto* e=static_cast<const clap_plugin_entry_t*>(dlsym(lib,"clap_entry"));req(e&&e->init(argv[1]),"entry");
 auto* f=static_cast<const clap_plugin_factory_t*>(e->get_factory(CLAP_PLUGIN_FACTORY_ID));req(f&&f->get_plugin_count(f)==1,"factory");auto* d=f->get_plugin_descriptor(f,0);req(d&&!std::strcmp(d->id,argv[2]),"identity");
 clap_host_t h{CLAP_VERSION,nullptr,"CHIPDIP historical capture","CHIPDIP","","1",ext,noop,noop,noop};
 auto* p=f->create_plugin(f,&h,d->id);req(p&&p->init(p),"plugin");auto* st=static_cast<const clap_plugin_state_t*>(p->get_extension(p,CLAP_EXT_STATE));req(st,"state extension");std::vector<uint8_t> b;clap_ostream_t out{&b,write};req(st->save(p,&out)&&!b.empty(),"host save");
 std::ofstream file(argv[3],std::ios::binary);req(bool(file.write(reinterpret_cast<const char*>(b.data()),b.size())),"write state");file.close();req(bool(file),"close state");p->destroy(p);e->deinit();dlclose(lib);return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
