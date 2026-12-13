#include "../src/block_chain.hpp"
#include <cstdlib>
#include <new>
#include <iostream>
#include <limits>
#ifdef _WIN32
#include <malloc.h>
#endif
namespace { thread_local bool armed=false; thread_local size_t hits=0; void count() noexcept {if(armed)++hits;} }
#ifdef CHIPDIP_WRAP_C_ALLOC
extern "C" {
void* __real_malloc(size_t);void* __real_calloc(size_t,size_t);void* __real_realloc(void*,size_t);
void* __real_aligned_alloc(size_t,size_t);int __real_posix_memalign(void**,size_t,size_t);
void* __wrap_malloc(size_t n){count();return __real_malloc(n);}
void* __wrap_calloc(size_t a,size_t b){count();return __real_calloc(a,b);}
void* __wrap_realloc(void* p,size_t n){count();return __real_realloc(p,n);}
void* __wrap_aligned_alloc(size_t a,size_t n){count();return __real_aligned_alloc(a,n);}
int __wrap_posix_memalign(void** p,size_t a,size_t n){count();return __real_posix_memalign(p,a,n);}
}
#endif
void* operator new(size_t n){count();if(auto p=std::malloc(n?n:1))return p;throw std::bad_alloc();}
void* operator new[](size_t n){return ::operator new(n);}
void operator delete(void* p) noexcept {std::free(p);}
void operator delete[](void* p) noexcept {std::free(p);}
void operator delete(void* p,size_t) noexcept {std::free(p);}
void operator delete[](void* p,size_t) noexcept {std::free(p);}
void* operator new(size_t n,std::align_val_t align){
 count();const size_t a=static_cast<size_t>(align);
#ifdef _WIN32
 auto p=_aligned_malloc(n?n:1,a);
#else
 void* p=nullptr;if(posix_memalign(&p,a,n?n:1)!=0)p=nullptr;
#endif
 if(p)return p;throw std::bad_alloc();
}
void* operator new[](size_t n,std::align_val_t a){return ::operator new(n,a);}
void operator delete(void* p,std::align_val_t) noexcept {
#ifdef _WIN32
 _aligned_free(p);
#else
 std::free(p);
#endif
}
void operator delete[](void* p,std::align_val_t a) noexcept {::operator delete(p,a);}
void operator delete(void* p,size_t,std::align_val_t a) noexcept {::operator delete(p,a);}
void operator delete[](void* p,size_t,std::align_val_t a) noexcept {::operator delete(p,a);}
int main(){
 using namespace chipdip::v2;
 // Prove the hook cannot pass vacuously; indirect volatile calls defeat allocation elision.
 auto* (*volatile alloc)(size_t)=static_cast<void*(*)(size_t)>(&::operator new);
 armed=true;auto p=alloc(32);armed=false;::operator delete(p);if(!hits)return 1;std::cout<<"PASS operator new positive control\n";
#ifdef CHIPDIP_WRAP_C_ALLOC
 hits=0;void* (*volatile cAlloc)(size_t)=&std::malloc;
 armed=true;p=cAlloc(32);armed=false;std::free(p);if(!hits)return 2;std::cout<<"PASS C malloc positive control\n";
#endif
 for(size_t start=0;start<registry.size();start+=BlockChain::maxModules){
 std::vector<ModuleConfig> cfg;for(size_t i=start;i<std::min(registry.size(),start+BlockChain::maxModules);++i){auto& s=registry[i];cfg.push_back({std::string(s.kind),s.value.initial,1});if(s.kind=="upward_compressor")cfg.back().range=12;}
 for(double sr:{44100.,48000.,96000.,192000.})for(size_t n:{1u,2u}){
  BlockChain chain(cfg,n,sr);std::array<double,1024> l{},r{};std::array<double*,2> channels{l.data(),r.data()};
  std::array<Event,maxChainParameters> events{};size_t j=0;
  for(size_t i=0;i<cfg.size();++i){events[j++]={0,i,Parameter::value,registry[start+i].value.min};events[j++]={17,i,Parameter::mix,.5};if(chipdip::Stage::hasEqGain(cfg[i].kind)||cfg[i].kind=="transient_shaper")events[j++]={31,i,Parameter::gain,-12};if(chipdip::Stage::hasEqQ(cfg[i].kind))events[j++]={43,i,Parameter::q,3};if(dynamicsKind(cfg[i].kind)&&cfg[i].kind!="transient_shaper")events[j++]={51,i,Parameter::release,20};if(cfg[i].kind=="feedback_delay"||cfg[i].kind=="ping_pong_delay")events[j++]={55,i,Parameter::feedback,.8};if(chipdip::reverb::kindFor(cfg[i].kind))events[j++]={55,i,Parameter::damping,.8};if(cfg[i].kind=="upward_compressor"){events[j++]={59,i,Parameter::ratio,3};events[j++]={61,i,Parameter::attack,3};events[j++]={63,i,Parameter::range,8};}if(cfg[i].kind=="graphic_eq")for(unsigned k=0;k<7;++k)events[j++]={55,i,static_cast<Parameter>(static_cast<unsigned>(Parameter::graphic_band_125)+k),k%2?6.:-6.};}
  std::sort(events.begin(),events.begin()+j,[](auto a,auto b){return a.offset<b.offset;});
  for(int i=0;i<20;++i){
   l.fill(.1);r.fill(-.1);hits=0;armed=true;
   const bool ok=chain.process(std::span(channels.data(),n),l.size(),std::span<const Event>(events.data(),j));armed=false;
   if(!ok||hits){std::cerr<<"RT allocation count "<<hits<<"\n";return 3;}
  }
 }
 }
 {
  std::array<ModuleConfig,16> cfg;for(auto& c:cfg)c={"studio_compressor",-18,1};
  BlockChain chain(cfg,2,48000);if(chain.latencyFrames()!=0)return 4;
  std::array<double,128> l{},r{};std::array<double*,2> audio{l.data(),r.data()};std::array<Event,96> events{};size_t e=0;
  for(size_t i=0;i<cfg.size();++i){events[e++]={0,i,Parameter::value,-20,true};events[e++]={0,i,Parameter::mix,.5,true};events[e++]={0,i,Parameter::ratio,2,true};events[e++]={0,i,Parameter::attack,5,true};events[e++]={0,i,Parameter::release,80,true};events[e++]={0,i,Parameter::makeup,1,true};}
  l.fill(.02);r.fill(-.01);hits=0;armed=true;const bool ok=chain.process(audio,l.size(),events);armed=false;
  if(!ok||hits||e!=maxChainParameters||!std::all_of(l.begin(),l.end(),[](double x){return std::isfinite(x);}))return 4;
  std::cout<<"PASS 96 DSP parameters, all native timelines, zero process allocations\n";
 }
 std::cout<<"PASS zero allocations in process; C++ new hooks active"
#ifdef CHIPDIP_WRAP_C_ALLOC
 <<" and C allocation linker wrappers active"
#endif
 <<"\n";
}
