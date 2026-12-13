// Actual shared stereo BlockChain benchmark, outside real-time host scheduling.
#include "block_chain.hpp"
#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <iostream>
#include <stdexcept>
#include <string>
using namespace chipdip::v2;
int main(){
 try{
  constexpr size_t block=257,blocks=1024;constexpr double budget=1000.;
  for(const std::string kind:{"pan","mono","polarity_invert","mid_side"})for(double rate:{48000.,192000.}){
   const double value=kind=="pan"?.4:kind=="mid_side"?-6.:kind=="mono"?1.:3.;
   const ModuleConfig cfg{kind,value,.65,kind=="mid_side"?9.:0.};BlockChain chain(std::span(&cfg,1),2,rate);
   std::array<double,block> L{},R{};std::array<double*,2> p{L.data(),R.data()};
   auto run=[&](size_t n){for(size_t i=0;i<n;++i){
    L.fill(.08);R.fill(-.03);
    if(!chain.process(std::span(p),block)||!std::isfinite(L.back())||!std::isfinite(R.back()))throw std::runtime_error("benchmark processing failed");
   }};
   run(32);std::array<double,5> times{};
   for(double& t:times){const auto start=std::chrono::steady_clock::now();run(blocks);const auto end=std::chrono::steady_clock::now();t=std::chrono::duration<double,std::nano>(end-start).count()/double(block*blocks);}
   std::sort(times.begin(),times.end());const double median=times[2];
   std::cout<<"CATALOG_UTILITY_BENCHMARK "<<kind<<" rate="<<rate<<" ns/stereo-frame="<<median<<" estimated-core-percent="<<median*rate/1e7<<" budget="<<budget<<std::endl;
   if(!std::isfinite(median)||median<=0||median>budget)throw std::runtime_error(kind+" exceeded catalog utility benchmark budget");
  }
  return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<'\n';return 1;}
}
