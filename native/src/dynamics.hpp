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
enum class Kind {compressor,limiter,gate,expander,deesser,transient,upward};
struct Settings {
 double threshold=-18,ratio=4,attackMs=10,releaseMs=100,makeupDb=0,rangeDb=80,mix=1,frequency=6000;
 // D02 native opt-in fields; public registry/state and automation remain unchanged.
 double kneeDb=0,hysteresisDb=3,holdMs=0;
 bool splitBand=false;
};
inline bool bounded(double x,double lo,double hi)noexcept{return std::isfinite(x)&&x>=lo&&x<=hi;}
inline bool valid(Kind k,const Settings& s)noexcept{
 if(!bounded(s.kneeDb,0,24)||!bounded(s.hysteresisDb,0,24)||!bounded(s.holdMs,0,2000))return false;
 if(k==Kind::transient)return bounded(s.threshold,-18,18)&&bounded(s.makeupDb,-18,18)&&bounded(s.mix,0,1);
 if(k==Kind::upward)return bounded(s.threshold,-60,0)&&bounded(s.ratio,1,20)&&bounded(s.attackMs,.1,100)&&bounded(s.releaseMs,5,1000)&&bounded(s.rangeDb,0,24)&&bounded(s.mix,0,1);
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
 bool open=false;std::array<double,2> detectorLow{};double detectorPole=0,belowFrames=0,holdFrames=0;
 // A9 linked catalog dynamics; no per-channel allocation or delay.
 double fastEnv=0,slowEnv=0,liftDb=0,fastPole=0,slowPole=0;
 std::vector<std::array<double,2>> history;
 std::vector<Peak> queue;size_t write=0,head=0,used=0;uint64_t frame=0;
 void coefficients()noexcept{
  attack=std::exp(-1000./(rate*settings.attackMs));release=std::exp(-1000./(rate*settings.releaseMs));
  ceiling=amplitude(settings.threshold);makeup=amplitude(settings.makeupDb);detectorPole=std::exp(-2*3.14159265358979323846*settings.frequency/rate);holdFrames=std::ceil(rate*(settings.holdMs*.001));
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
  if(delay){history.resize(delay);queue.resize(delay+2);}fastPole=std::exp(-1000./rate);slowPole=std::exp(-1000./(30*rate));if(kind!=Kind::transient)coefficients();reset();
 }
 size_t latencyFrames()const noexcept{return delay;}
 bool set(Settings next)noexcept{if(!valid(kind,next))return false;if(kind==Kind::transient){settings=next;return true;}const bool update=next.attackMs!=settings.attackMs||next.releaseMs!=settings.releaseMs||next.threshold!=settings.threshold||next.makeupDb!=settings.makeupDb||next.frequency!=settings.frequency||next.holdMs!=settings.holdMs;settings=next;if(update)coefficients();return true;}
 void reset()noexcept{fastEnv=slowEnv=liftDb=0;reductionDb=0;limitGain=1;open=false;belowFrames=0;detectorLow={};write=head=used=0;frame=0;std::fill(history.begin(),history.end(),std::array<double,2>{});}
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
  if(kind==Kind::transient||kind==Kind::upward){
   double db=0;
   if(kind==Kind::transient){
    fastEnv=peak+(fastEnv-peak)*fastPole;slowEnv=peak+(slowEnv-peak)*slowPole;
    const double norm=std::max({fastEnv,slowEnv,1e-12});
    const double onset=std::max(0.,fastEnv-slowEnv)/norm,tail=std::max(0.,slowEnv-fastEnv)/norm;
    db=settings.threshold*onset+settings.makeupDb*tail;
   }else{
    // Immediate unity above threshold and below noise floor, including prior lift history.
    if(peak>=ceiling||peak<=1e-5||settings.ratio==1||settings.rangeDb==0)liftDb=0;
    else{
     const double level=20*std::log10(peak),floorWeight=std::clamp((level+100)/20,0.,1.);
     const double target=std::min(settings.rangeDb,(settings.threshold-level)*(1-1/settings.ratio))*floorWeight;
     const double c=target>liftDb?attack:release;
     liftDb=std::clamp(target+(liftDb-target)*c,0.,settings.rangeDb);
    }
    db=liftDb;
   }
   const double g=db==0?1.:amplitude(db),mix=settings.mix;std::array<double,2> out{};
   for(size_t c=0;c<channels;++c)out[c]=(db==0||mix==0)?in[c]:mix==1?in[c]*g:in[c]+(in[c]*g-in[c])*mix;
   return out;
  }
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
   if(kind==Kind::compressor){
    const double slope=(1-1/settings.ratio),delta=level-settings.threshold,k=settings.kneeDb;
    if(k==0||delta>=k*.5)target=-std::max(0.,delta)*slope;
    else if(delta> -k*.5){const double t=delta+k*.5;target=-slope*t*t/(2*k);}
   }
   else if(kind==Kind::deesser)target=-std::min(settings.rangeDb,std::max(0.,level-settings.threshold)*.75);
   else if(kind==Kind::expander)target=-std::min(settings.rangeDb,std::max(0.,settings.threshold-level)*(settings.ratio-1));
   else{
    if(level>=settings.threshold){open=true;belowFrames=0;}
    else if(settings.hysteresisDb==3&&settings.holdMs==0){
     if(level<settings.threshold-3)open=false;belowFrames=0;
    }else if(level<settings.threshold-settings.hysteresisDb){
     // Keep open for the first N consecutive frames below the closing threshold.
     if(open){if(belowFrames>=holdFrames)open=false;else ++belowFrames;}
    }else belowFrames=0;
    target=open?0:-settings.rangeDb;
   }
   const bool attacking=(kind==Kind::compressor||kind==Kind::deesser)?target<reductionDb:target>reductionDb;
   const double c=attacking?attack:release;reductionDb=target+(reductionDb-target)*c;
   gain=amplitude(reductionDb)*(kind==Kind::compressor?makeup:1.);
  }
  const double mix=settings.mix;std::array<double,2> out{};
  for(size_t ch=0;ch<channels;++ch){
   if(kind==Kind::deesser&&settings.splitBand){
    const double wet=gain==1?dry[ch]:detectorLow[ch]+(dry[ch]-detectorLow[ch])*gain;
    out[ch]=mix==0?dry[ch]:mix==1?wet:dry[ch]+(wet-dry[ch])*mix;
   }else out[ch]=mix==0?dry[ch]:mix==1?dry[ch]*gain:dry[ch]+(dry[ch]*gain-dry[ch])*mix;
  }
  return out;
 }
};
}
