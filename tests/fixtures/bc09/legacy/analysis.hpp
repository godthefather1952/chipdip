#pragma once
#include "dsp.hpp"
#include <array>
#include <iomanip>
#include <ostream>
namespace chipdip {
struct Probe { double fundamental=0,rms=0,phase=0; std::array<double,8> harmonics{}; };
constexpr int measurementRate=48000, measurementFrames=12000;
struct CoherentProbe {
 double hz,w,power=0;
 std::array<double,8> re{},im{};
 int count=0;
 explicit CoherentProbe(double frequency):hz(frequency),w(2*std::numbers::pi*frequency/measurementRate){}
 void push(double y,int frame){
  if(!std::isfinite(y))throw std::runtime_error("nonfinite probe");
  if(frame<measurementFrames)return;
  power+=y*y;++count;
  for(int k=1;k<=8 && k*hz<measurementRate/2;++k){
   re[k-1]+=y*std::sin(w*frame*k);im[k-1]+=y*std::cos(w*frame*k);
  }
 }
 Probe finish()const{
  if(count!=measurementFrames)throw std::runtime_error("incomplete probe");
  Probe p;p.rms=std::sqrt(power/count);
  for(int k=0;k<8;++k)p.harmonics[k]=2*std::hypot(re[k],im[k])/count;
  p.fundamental=p.harmonics[0];p.phase=std::atan2(im[0],re[0])*180/std::numbers::pi;
  return p;
 }
};
inline Probe probe(std::vector<Stage> chain,double hz,double level){
 const double amp=linear(level),w=2*std::numbers::pi*hz/measurementRate;
 for(auto& s:chain)s.reset();
 CoherentProbe capture(hz);
 for(int i=0;i<2*measurementFrames;++i){
  double y=amp*std::sin(w*i);for(auto& s:chain)y=s.process(y);capture.push(y,i);
 }
 return capture.finish();
}
inline double thd8(const Probe& p){
 double power=0;for(size_t i=1;i<p.harmonics.size();++i)power+=p.harmonics[i]*p.harmonics[i];
 return 100*std::sqrt(power)/std::max(p.fundamental,1e-12);
}
template<class Measure>
void writeAnalysisWith(std::ostream& o,Measure measure,double level,const char* protocol){
 constexpr std::array<int,18> frequencies={20,40,80,120,200,320,500,800,1000,1600,2500,4000,6000,8000,10000,12000,16000,18000};
 o<<",\"analysis\":{\"protocol\":\""<<protocol<<"\",\"sampleRate\":"<<measurementRate<<",\"settleFrames\":"<<measurementFrames<<",\"measurementFrames\":"<<measurementFrames<<",\"inputPeakDb\":"<<level<<",\"frequencyResponse\":[";
 bool first=true;
 for(int hz:frequencies){auto p=measure(hz,level);if(!first)o<<",";first=false;o<<"{\"hz\":"<<hz<<",\"fundamentalGainDb\":"<<db(p.fundamental/linear(level))<<",\"phaseDeg\":"<<p.phase<<"}";}
 auto h=measure(1000,level);
 o<<"],\"harmonicProbeHz\":1000,\"thdThrough8Percent\":"<<thd8(h)<<",\"harmonics\":[";
 for(size_t k=0;k<h.harmonics.size();++k){if(k)o<<",";o<<"{\"order\":"<<k+1<<",\"relativeDb\":"<<db(h.harmonics[k]/std::max(h.fundamental,1e-12))<<"}";}
 o<<"],\"levelResponse\":[";first=true;
 for(int input:{-60,-48,-36,-30,-24,-18,-12,-6}){auto p=measure(1000,input);if(!first)o<<",";first=false;o<<"{\"inputPeakDb\":"<<input<<",\"outputRmsDb\":"<<db(p.rms)<<"}";}
 o<<"]}";
}
inline void writeAnalysis(std::ostream& o,const std::vector<Stage>& chain,double level){
 const bool timeVarying=std::any_of(chain.begin(),chain.end(),[](const Stage& s){return s.kind==Stage::Kind::tremolo||s.kind==Stage::Kind::chorus||s.kind==Stage::Kind::delay||s.kind==Stage::Kind::ambience;});
 writeAnalysisWith(o,[&](double hz,double db){return probe(chain,hz,db);},level,timeVarying?"builtin-fixed-window-tone-v1":"builtin-steady-tone-v1");
}
}
