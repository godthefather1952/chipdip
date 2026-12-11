#include "../../../native/src/block_chain.hpp"
#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <memory>
#include <vector>
using namespace chipdip::v2;
using Clock=std::chrono::steady_clock;
constexpr size_t measured=256,warmup=32;
static bool profile(int rate,size_t frames,bool dense){
 const std::vector<ModuleConfig> config=dense?std::vector<ModuleConfig>{{"gain",-6,1},{"lowpass",1500,1},{"highpass",100,1},{"studio_compressor",-18,1}}:std::vector<ModuleConfig>{{"gain",-6,1}};
 const size_t instances=dense?2:1;
 std::vector<std::unique_ptr<BlockChain>> chains;
 for(size_t j=0;j<instances;++j)chains.push_back(std::make_unique<BlockChain>(config,2,rate));
 std::array<std::array<double,1024>,2> left{},right{};
 std::array<std::array<double*,2>,2> audio{{{left[0].data(),right[0].data()},{left[1].data(),right[1].data()}}};
 std::array<Event,4> events{};
 std::array<int64_t,measured> durations{};
 const double factor=std::pow(10.,-6./20.);
 for(size_t i=0;i<warmup+measured;++i){
  for(size_t j=0;j<instances;++j)for(size_t k=0;k<frames;++k){
   left[j][k]=.2*std::sin((i*frames+k)*.073);
   right[j][k]=-.5*left[j][k];
  }
  events={{{0,0,Parameter::value,i%2?-3.:-6.},{frames/4,1,Parameter::value,i%2?2000.:1500.},{frames/2,2,Parameter::value,i%2?150.:100.},{3*frames/4,3,Parameter::value,i%2?-22.:-18.}}};
  const std::span<const Event> ev=dense?std::span<const Event>(events):std::span<const Event>{};
  bool ok=true;
  const auto start=Clock::now();
  for(size_t j=0;j<instances;++j)ok=chains[j]->process(audio[j],frames,ev)&&ok;
  const auto stop=Clock::now();
  if(!ok)return false;
  for(size_t j=0;j<instances;++j)for(size_t k=0;k<frames;++k){
   if(!std::isfinite(left[j][k])||!std::isfinite(right[j][k])||std::abs(left[j][k])>16||std::abs(right[j][k])>16)return false;
   if(!dense){const double x=.2*std::sin((i*frames+k)*.073);if(std::abs(left[j][k]-x*factor)>1e-12||std::abs(right[j][k]+.5*x*factor)>1e-12)return false;}
  }
  if(i>=warmup){auto ns=std::chrono::duration_cast<std::chrono::nanoseconds>(stop-start).count();if(ns<0)return false;durations[i-warmup]=ns;}
 }
 std::cout<<"R2_TRACE {\"rate\":"<<rate<<",\"frames\":"<<frames<<",\"instances\":"<<instances<<",\"workload\":\""<<(dense?"two-serial-dense-automation":"single-gain")<<"\",\"warmup\":"<<warmup<<",\"timingsNs\":[";
 for(size_t i=0;i<durations.size();++i){if(i)std::cout<<',';std::cout<<durations[i];}
 std::cout<<"]}\n";
 return true;
}
int main(){
 static_assert(Clock::is_steady);
 for(int rate:{48000,96000,192000})for(size_t frames:{16u,64u,256u,1024u})for(bool dense:{false,true})if(!profile(rate,frames,dense)){std::cerr<<"R2_NATIVE_PROFILE_INVALID\n";return 1;}
 return 0;
}
