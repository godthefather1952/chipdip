#pragma once
// CHIPDIP-owned advanced dynamics algorithms, prepared before graph processing.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <limits>
#include <span>
#include <stdexcept>
#include <vector>
namespace chipdip::dynamics {
enum class Kind {compressor,limiter,gate,expander,deesser};
struct Settings {
 double threshold=-18,ratio=4,attackMs=10,releaseMs=100,makeupDb=0,rangeDb=80,mix=1,frequency=6000;
};
inline bool bounded(double x,double lo,double hi)noexcept{return std::isfinite(x)&&x>=lo&&x<=hi;}
inline bool valid(Kind k,const Settings& s)noexcept{
 const double lo=k==Kind::limiter?-24:((k==Kind::compressor||k==Kind::deesser)?-60:-80);
 return bounded(s.threshold,lo,0)&&bounded(s.ratio,1,k==Kind::expander?8:20)&&bounded(s.attackMs,.1,100)&&bounded(s.releaseMs,5,1000)&&bounded(s.makeupDb,-12,24)&&bounded(s.rangeDb,0,80)&&bounded(s.mix,0,1)&&bounded(s.frequency,2000,12000);
}
inline double amplitude(double db)noexcept{return std::pow(10.,db/20.);}
inline size_t latency(Kind kind,double rate){
 if(!std::isfinite(rate)||rate<8000)throw std::invalid_argument("invalid dynamics sample rate");
 if(kind!=Kind::limiter)return 0;
 const double n=std::ceil(rate*.001);if(n>65536)throw std::invalid_argument("lookahead history resource limit");
 return static_cast<size_t>(n);
}
class Processor {
 struct Peak{uint64_t index;double value;};
 Kind kind;double rate;size_t channels,delay;
 Settings settings;
 double attack=0,release=0,reductionDb=0,limitGain=1,ceiling=1,makeup=1;
 bool open=false;std::array<double,2> detectorLow{};double detectorPole=0;
 std::vector<std::array<double,2>> history;
 std::vector<Peak> queue;size_t write=0,head=0,used=0;uint64_t frame=0;
 void coefficients()noexcept{
  attack=std::exp(-1000./(rate*settings.attackMs));release=std::exp(-1000./(rate*settings.releaseMs));
  ceiling=amplitude(settings.threshold);makeup=amplitude(settings.makeupDb);detectorPole=std::exp(-2*3.14159265358979323846*settings.frequency/rate);
 }
 double windowPeak(double peak)noexcept{
  const auto capacity=queue.size();
  while(used&&frame-queue[head].index>delay){head=(head+1)%capacity;--used;}
  while(used&&queue[(head+used-1)%capacity].value<=peak)--used;
  queue[(head+used)%capacity]={frame,peak};++used;++frame;
  return queue[head].value;
 }
public:
 Processor(Kind k,double sr,size_t n,Settings s):kind(k),rate(sr),channels(n),delay(latency(k,sr)),settings(s){
  if((n!=1&&n!=2)||!valid(k,s))throw std::invalid_argument("invalid dynamics configuration");
  if(delay){history.resize(delay);queue.resize(delay+2);}coefficients();reset();
 }
 size_t latencyFrames()const noexcept{return delay;}
 bool set(Settings next)noexcept{if(!valid(kind,next))return false;const bool update=next.attackMs!=settings.attackMs||next.releaseMs!=settings.releaseMs||next.threshold!=settings.threshold||next.makeupDb!=settings.makeupDb||next.frequency!=settings.frequency;settings=next;if(update)coefficients();return true;}
 void reset()noexcept{reductionDb=0;limitGain=1;open=false;detectorLow={};write=head=used=0;frame=0;std::fill(history.begin(),history.end(),std::array<double,2>{});}
 // Validate the entire block before processing any samples. This is the native
 // slice entry point until the shared BlockChain automation adapter is wired.
 bool process(std::span<double*> audio,size_t frames)noexcept{
  if(audio.size()!=channels||frames>8192)return false;
  for(auto* p:audio)if(!p)return false;
  if(channels==2&&audio[0]==audio[1])return false;
  for(auto* p:audio)for(size_t i=0;i<frames;++i)if(!std::isfinite(p[i]))return false;
  for(size_t i=0;i<frames;++i){auto y=processFrame({audio[0][i],channels==2?audio[1][i]:0.});for(size_t c=0;c<channels;++c)audio[c][i]=y[c];}return true;
 }
 // Caller validates a full block before entering processFrame. Linked channels
 // share one gain; mono ignores right. No allocation, external detector or host call.
 std::array<double,2> processFrame(std::array<double,2> in)noexcept{
  double peak=channels==2?std::max(std::abs(in[0]),std::abs(in[1])):std::abs(in[0]);
  if(kind==Kind::deesser){std::array<double,2> filtered{};for(size_t ch=0;ch<channels;++ch){detectorLow[ch]+=(1-detectorPole)*(in[ch]-detectorLow[ch]);filtered[ch]=in[ch]-detectorLow[ch];}peak=channels==2?std::max(std::abs(filtered[0]),std::abs(filtered[1])):std::abs(filtered[0]);}
  auto dry=in;double gain=1;
  if(kind==Kind::limiter){
   dry=history[write];history[write]=in;write=(write+1)%delay;
   const double maxPeak=windowPeak(peak);
   const double target=maxPeak>ceiling?ceiling/maxPeak:1.;
   limitGain=target<limitGain?target:target+(limitGain-target)*release;
   gain=limitGain;
  }else{
   const double level=20*std::log10(std::max(peak,1e-30));double target=0;
   if(kind==Kind::compressor)target=-std::max(0.,level-settings.threshold)*(1-1/settings.ratio);
   else if(kind==Kind::deesser)target=-std::min(settings.rangeDb,std::max(0.,level-settings.threshold)*.75);
   else if(kind==Kind::expander)target=-std::min(settings.rangeDb,std::max(0.,settings.threshold-level)*(settings.ratio-1));
   else{
    if(level>=settings.threshold)open=true;
    else if(level<settings.threshold-3)open=false;
    target=open?0:-settings.rangeDb;
   }
   const bool attacking=(kind==Kind::compressor||kind==Kind::deesser)?target<reductionDb:target>reductionDb;
   const double c=attacking?attack:release;reductionDb=target+(reductionDb-target)*c;
   gain=amplitude(reductionDb)*(kind==Kind::compressor?makeup:1.);
  }
  const double mix=settings.mix;std::array<double,2> out{};
  for(size_t ch=0;ch<channels;++ch)out[ch]=mix==0?dry[ch]:mix==1?dry[ch]*gain:dry[ch]+(dry[ch]*gain-dry[ch])*mix;
  return out;
 }
};
}
