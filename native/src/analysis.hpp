#pragma once
#include "dsp.hpp"
#include <array>
#include <iomanip>
#include <ostream>
namespace chipdip {
struct Probe { double fundamental=0,rms=0,phase=0; std::array<double,8> harmonics{}; };
inline Probe probe(std::vector<Stage> chain,double hz,double level){
 constexpr int sr=48000,n=12000;
 const double amp=linear(level),w=2*std::numbers::pi*hz/sr;
 for(auto& s:chain)s.state=0;
 std::array<double,8> re{},im{}; double power=0;
 for(int i=0;i<2*n;++i){
  double y=amp*std::sin(w*i);
  for(auto& s:chain)y=s.process(y);
  if(!std::isfinite(y))throw std::runtime_error("nonfinite probe");
  if(i<n)continue;
  power+=y*y;
  for(int k=1;k<=8 && k*hz<sr/2;++k){re[k-1]+=y*std::sin(w*i*k);im[k-1]+=y*std::cos(w*i*k);}
 }
 Probe p;p.rms=std::sqrt(power/n);
 for(int k=0;k<8;++k)p.harmonics[k]=2*std::hypot(re[k],im[k])/n;
 p.fundamental=p.harmonics[0];p.phase=std::atan2(im[0],re[0])*180/std::numbers::pi;
 return p;
}
inline double thd8(const Probe& p){
 double power=0;for(size_t i=1;i<p.harmonics.size();++i)power+=p.harmonics[i]*p.harmonics[i];
 return 100*std::sqrt(power)/std::max(p.fundamental,1e-12);
}
inline void writeAnalysis(std::ostream& o,const std::vector<Stage>& chain,double level){
 constexpr std::array<int,18> frequencies={20,40,80,120,200,320,500,800,1000,1600,2500,4000,6000,8000,10000,12000,16000,18000};
 o<<",\"analysis\":{\"protocol\":\"builtin-steady-tone-v1\",\"sampleRate\":48000,\"settleFrames\":12000,\"measurementFrames\":12000,\"inputPeakDb\":"<<level<<",\"frequencyResponse\":[";
 bool first=true;
 for(int hz:frequencies){auto p=probe(chain,hz,level);if(!first)o<<",";first=false;o<<"{\"hz\":"<<hz<<",\"fundamentalGainDb\":"<<db(p.fundamental/linear(level))<<",\"phaseDeg\":"<<p.phase<<"}";}
 auto h=probe(chain,1000,level);
 o<<"],\"harmonicProbeHz\":1000,\"thdThrough8Percent\":"<<thd8(h)<<",\"harmonics\":[";
 for(size_t k=0;k<h.harmonics.size();++k){if(k)o<<",";o<<"{\"order\":"<<k+1<<",\"relativeDb\":"<<db(h.harmonics[k]/std::max(h.fundamental,1e-12))<<"}";}
 o<<"],\"levelResponse\":[";first=true;
 for(int input:{-60,-48,-36,-30,-24,-18,-12,-6}){auto p=probe(chain,1000,input);if(!first)o<<",";first=false;o<<"{\"inputPeakDb\":"<<input<<",\"outputRmsDb\":"<<db(p.rms)<<"}";}
 o<<"]}";
}
}
