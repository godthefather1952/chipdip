#include "generated_project.hpp"
#include "dsp.hpp"
#include <iostream>
#include <array>
#include <cmath>
#include <vector>
int main(int argc,char** argv){
 if(argc!=2||std::string(argv[1])!="--self-test"){std::cerr<<"Usage: standalone --self-test\n";return 2;}
 try{
 std::array<std::vector<chipdip::Stage>,2> chains;
 for(auto& chain:chains)for(const auto& p:generated::params)chain.emplace_back(p.kind,p.initial,48000);
 chipdip::Metrics input,output;
 for(int i=0;i<48000;++i){double sample=.1*std::sin(2*std::numbers::pi*1000*i/48000.);for(auto& chain:chains){double y=sample;for(auto& stage:chain)y=stage.process(y);if(!std::isfinite(y))return 1;input.push(sample);output.push(y);}}
 std::cout<<"Input RMS "<<input.rmsDb()<<" Output RMS "<<output.rmsDb()<<"\n";
 return output.n==96000?0:1;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
