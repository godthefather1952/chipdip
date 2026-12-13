#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <numbers>
#include <stdexcept>
#include <string>
#include <string_view>
#include <vector>
#include <utility>
namespace chipdip {
inline double db(double x){return 20.0*std::log10(std::max(x,1e-12));}
inline double linear(double x){return std::pow(10.0,x/20.0);}
struct Stage{
 enum class Kind{gain,lowpass,saturation,highpass,compressor,limiter,gate,delay,tremolo,chorus,ambience,dc_blocker,stereo_width,stereo_balance,low_shelf,high_shelf,parametric_bell,notch,bandpass,allpass,resonant_lowpass,resonant_highpass,tilt_eq,lowpass_24,highpass_24,soft_clipper,hard_clipper,overdrive,tube_saturation,tape_saturation,waveshaper,bitcrusher,sample_rate_reducer,vibrato,flanger,phaser,ring_modulator,auto_filter,harmonic_tremolo,auto_pan,stereo_tremolo,rotary_speaker,ping_pong_delay,feedback_delay,pan,mono,polarity_invert,mid_side};
 Kind kind; double value,state=0,coefficient=0,envelope=0,phase=0,rate=0,attack=0,release=0;
 // New filters: normalized bilinear-transform coefficients, transposed direct form II.
 double b0=1,b1=0,b2=0,a1=0,a2=0,z1=0,z2=0;
 double b02=1,b12=0,b22=0,a12=0,a22=0,z12=0,z22=0;
 double gainDb=0,quality=0.7071067811865476;
 static bool isFrequency(std::string_view name) noexcept {
  return name=="lowpass"||name=="highpass"||name=="dc_blocker"||name=="low_shelf"||name=="high_shelf"||name=="parametric_bell"||name=="notch"||name=="bandpass"||name=="allpass"||name=="resonant_lowpass"||name=="resonant_highpass"||name=="tilt_eq"||name=="lowpass_24"||name=="highpass_24";
 }
 static bool hasEqGain(std::string_view name) noexcept {
  return name=="low_shelf"||name=="high_shelf"||name=="parametric_bell"||name=="tilt_eq";
 }
 static bool hasEqQ(std::string_view name) noexcept {
  return (hasEqGain(name)&&name!="tilt_eq")||name=="notch"||name=="bandpass"||name=="allpass"||name=="resonant_lowpass"||name=="resonant_highpass";
 }
 // BC09-03 memoryless/trusted distortion. value: ceiling dB (clippers), drive dB,
 // shaper amount, bit depth or hold rate Hz. Bounds are validated before mutation.
 static bool isDistortion(std::string_view name) noexcept {
  return name=="soft_clipper"||name=="hard_clipper"||name=="overdrive"||name=="tube_saturation"||name=="tape_saturation"||name=="waveshaper"||name=="bitcrusher"||name=="sample_rate_reducer";
 }
 // BC09-04 trusted modulation. value: LFO rate Hz (carrier Hz for ring_modulator). Fixed depths are
 // documented in packages/project-engine/BC09-04.md. Phase advances per sample from reset (phase 0).
 static bool isModulation(std::string_view name) noexcept {
  return name=="vibrato"||name=="flanger"||name=="phaser"||name=="ring_modulator"||name=="auto_filter"||name=="harmonic_tremolo"||name=="auto_pan"||name=="stereo_tremolo";
 }
 static Kind modulationKind(std::string_view name) noexcept {
  if(name=="vibrato")return Kind::vibrato;if(name=="flanger")return Kind::flanger;if(name=="phaser")return Kind::phaser;if(name=="ring_modulator")return Kind::ring_modulator;
  if(name=="auto_filter")return Kind::auto_filter;if(name=="harmonic_tremolo")return Kind::harmonic_tremolo;if(name=="auto_pan")return Kind::auto_pan;return Kind::stereo_tremolo;
 }
 static bool modulationRange(Kind k,double v) noexcept {
  switch(k){case Kind::vibrato:case Kind::harmonic_tremolo:case Kind::auto_pan:return v>=.1&&v<=10;case Kind::flanger:case Kind::phaser:return v>=.05&&v<=5;case Kind::ring_modulator:return v>=20&&v<=2000;
   case Kind::auto_filter:return v>=.05&&v<=10;case Kind::stereo_tremolo:return v>=.1&&v<=20;default:return false;}
 }
 // Stereo-aware stages: channel index and layout are set by the owning BlockChain module.
 size_t channel=0;bool stereo=false;
 std::array<double,4> apX{},apY{};double lowState=0;
 double readDelay(double samples) const noexcept {
  const double index=static_cast<double>(cursor)+static_cast<double>(buffer.size())-samples;
  const size_t whole=static_cast<size_t>(index),a=whole%buffer.size(),b=(a+1)%buffer.size();const double fraction=index-static_cast<double>(whole);
  return buffer[a]*(1-fraction)+buffer[b]*fraction;
 }
 static Kind distortionKind(std::string_view name) noexcept {
  if(name=="soft_clipper")return Kind::soft_clipper;if(name=="hard_clipper")return Kind::hard_clipper;if(name=="overdrive")return Kind::overdrive;if(name=="tube_saturation")return Kind::tube_saturation;
  if(name=="tape_saturation")return Kind::tape_saturation;if(name=="waveshaper")return Kind::waveshaper;if(name=="bitcrusher")return Kind::bitcrusher;return Kind::sample_rate_reducer;
 }
 bool setDistortion(double v) noexcept {
  if(!std::isfinite(v))return false;
  switch(kind){
   case Kind::soft_clipper:case Kind::hard_clipper:if(v<-24||v>0)return false;coefficient=linear(v);break;
   case Kind::overdrive:if(v<0||v>36)return false;coefficient=linear(v);break;
   case Kind::tube_saturation:case Kind::tape_saturation:if(v<0||v>24)return false;coefficient=linear(v);break;
   case Kind::waveshaper:if(v<0||v>.95)return false;coefficient=2*v/(1-v);break;
   case Kind::bitcrusher:if(v<1||v>16)return false;coefficient=std::exp2(1-v);break;
   case Kind::sample_rate_reducer:if(v<100||v>48000)return false;coefficient=std::min(rate,std::round(v));break; // whole-Hz increment, exact for integer rates
   default:return false;
  }
  value=v;return true;
 }
 // Analog numerator/denominator coefficients in descending powers of s,
 // bilinear transformed with a prewarped frequency. No state or history reset.
 void biquad(double n2,double n1,double n0,double d2,double d1,double d0,double k) noexcept {
  const double k2=k*k,inv=1/(d2+d1*k+d0*k2);
  b0=(n2+n1*k+n0*k2)*inv;b1=2*(n0*k2-n2)*inv;b2=(n2-n1*k+n0*k2)*inv;
  a1=2*(d0*k2-d2)*inv;a2=(d2-d1*k+d0*k2)*inv;
 }
 bool filter(double f) noexcept {
  const double lo=kind==Kind::dc_blocker?5:40,hi=kind==Kind::dc_blocker?100:18000;
  if(!std::isfinite(f)||f<lo||f>hi||f>=rate/2)return false;
  const double k=std::tan(std::numbers::pi*(f/rate));
  if(!(k>0)||!std::isfinite(k))return false;
  if(kind==Kind::dc_blocker){
   const double inv=1/(1+k);a1=(k-1)*inv;a2=b2=0;b0=inv;b1=-inv;
  }else if(kind==Kind::tilt_eq){
   const double A=std::pow(10.,gainDb/20.),den=1+A*k;
   b0=(A+k)/den;b1=(k-A)/den;a1=(A*k-1)/den;b2=a2=0;
  }else if(kind==Kind::resonant_lowpass||kind==Kind::resonant_highpass){
   if(kind==Kind::resonant_lowpass)biquad(0,0,1,1,1/quality,1,k);
   else biquad(1,0,0,1,1/quality,1,k);
  }else if(kind==Kind::lowpass_24||kind==Kind::highpass_24){
   // Fourth-order Butterworth analog poles: Q=1/(2*cos(pi/8)), 1/(2*cos(3*pi/8)).
   const bool lp=kind==Kind::lowpass_24;
   biquad(lp?0:1,0,lp?1:0,1,1.8477590650225735,1,k);
   const double x0=b0,x1=b1,x2=b2,y1=a1,y2=a2;
   biquad(lp?0:1,0,lp?1:0,1,.7653668647301795,1,k);
   b02=b0;b12=b1;b22=b2;a12=a1;a22=a2;b0=x0;b1=x1;b2=x2;a1=y1;a2=y2;
  }else if(kind==Kind::low_shelf||kind==Kind::high_shelf||kind==Kind::parametric_bell){
   const double A=std::pow(10.,gainDb/40.),d=std::sqrt(A)/quality;
   if(kind==Kind::low_shelf)biquad(A,A*d,A*A,A,d,1,k);
   else if(kind==Kind::high_shelf)biquad(A*A,A*d,A,1,d,A,k);
   else biquad(1,A/quality,1,1,1/(A*quality),1,k);
  }else{
   const double k2=k*k,d=k/quality,inv=1/(1+d+k2);
   a1=2*(k2-1)*inv;a2=(1-d+k2)*inv;
   if(kind==Kind::notch){b0=b2=(1+k2)*inv;b1=a1;}
   else if(kind==Kind::bandpass){b0=d*inv;b1=0;b2=-b0;}
   else{b0=a2;b1=a1;b2=1;}
  }
  return true;
 }
 bool setRealtimeEq(double f,double gain,double q) noexcept {
  if(!std::isfinite(gain)||gain<-18||gain>18||!std::isfinite(q)||q<.25||q>8)return false;
  const double oldGain=gainDb,oldQ=quality;gainDb=gain;quality=q;
  if(!filter(f)){gainDb=oldGain;quality=oldQ;return false;}
  value=f;return true;
 }
 std::vector<double> buffer,rotaryDrum; size_t cursor=0,delaySamples=0;
 double delayFeedback=.25,drumPhase=0,rotarySplit=0;
 // Explicit resource limit, not a sample-rate ceiling. Check before integer conversion/allocation.
 static constexpr size_t maxHistorySamples=8u*1024u*1024u;
 static size_t historySamples(const std::string& name,double sr){
  if(!std::isfinite(sr)||sr<=0)throw std::invalid_argument("invalid sample rate");
  double n=0;if(name=="delay"||name=="feedback_delay")n=std::ceil(sr*.1)+1;else if(name=="ping_pong_delay")n=std::ceil(sr)+1;else if(name=="rotary_speaker")n=2*(std::ceil(sr*.006)+2);else if(name=="chorus")n=std::ceil(sr*.025)+2;else if(name=="ambience")n=std::max(1.,std::round(sr*.037));else if(name=="vibrato")n=std::ceil(sr*.009)+2;else if(name=="flanger")n=std::ceil(sr*.006)+2;
  if(!std::isfinite(n)||n>maxHistorySamples)throw std::invalid_argument("DSP history resource limit");return static_cast<size_t>(n);
 }
 Stage(const std::string& name,double v,double sr):value(v),rate(sr){
  if(!std::isfinite(v)||!std::isfinite(sr)||sr<=0||(name!="gain"&&sr<8000))throw std::invalid_argument("invalid stage");
  if(name=="gain"&&v>=-36&&v<=12){kind=Kind::gain;coefficient=linear(v);}
  else if((name=="lowpass"||name=="highpass")&&v>=40&&v<=18000&&v<sr/2){kind=name=="lowpass"?Kind::lowpass:Kind::highpass;coefficient=1-std::exp(-2*std::numbers::pi*v/sr);}
  else if(name=="saturation"&&v>=1&&v<=8){kind=Kind::saturation;coefficient=1/std::tanh(v);}
  else if((name=="compressor"||name=="gate")&&v>=-60&&v<=0){kind=name=="compressor"?Kind::compressor:Kind::gate;coefficient=linear(v);attack=std::exp(-1/(.005*sr));release=std::exp(-1/(.05*sr));}
  else if(name=="limiter"&&v>=-24&&v<=0){kind=Kind::limiter;coefficient=linear(v);}
  else if(name=="delay"&&v>=1&&v<=100){kind=Kind::delay;buffer.assign(historySamples(name,sr),0);delaySamples=std::max<size_t>(1,std::lround(sr*v/1000));}
  else if(name=="feedback_delay"&&v>=1&&v<=100){kind=Kind::feedback_delay;buffer.assign(historySamples(name,sr),0);delaySamples=std::max<size_t>(1,std::lround(sr*v/1000));}
  else if(name=="ping_pong_delay"&&v>=10&&v<=1000&&sr<=768000){kind=Kind::ping_pong_delay;buffer.assign(historySamples(name,sr),0);delaySamples=std::max<size_t>(1,std::lround(sr*v/1000));}
  else if(name=="rotary_speaker"&&v>=.1&&v<=8&&sr<=768000){kind=Kind::rotary_speaker;buffer.assign(historySamples(name,sr)/2,0);rotaryDrum.assign(buffer.size(),0);coefficient=2*std::numbers::pi*v/sr;rotarySplit=-std::expm1(-2*std::numbers::pi*800/sr);}
  else if((name=="tremolo"||name=="chorus")&&v>=.1&&v<=10){kind=name=="tremolo"?Kind::tremolo:Kind::chorus;coefficient=2*std::numbers::pi*v/sr;if(kind==Kind::chorus)buffer.assign(historySamples(name,sr),0);}
  else if(name=="ambience"&&v>=0&&v<=.75){kind=Kind::ambience;buffer.assign(historySamples(name,sr),0);}
  else if(name=="stereo_width"&&v>=0&&v<=2)kind=Kind::stereo_width;
  else if(name=="stereo_balance"&&v>=-1&&v<=1)kind=Kind::stereo_balance;
  // Master Plan V4 catalog utilities (DSP-044/046/047): stereo matrices processed by BlockChain.
  else if(name=="pan"&&v>=-1&&v<=1)kind=Kind::pan;
  else if(name=="mono"&&v>=0&&v<=2)kind=Kind::mono;
  else if(name=="polarity_invert"&&v>=0&&v<=3)kind=Kind::polarity_invert;
  else if(name=="mid_side"&&v>=-18&&v<=18)kind=Kind::mid_side; // DSP-051: value = mid dB, gain = side dB
 else if(isDistortion(name)){kind=distortionKind(name);if(!setDistortion(v))throw std::invalid_argument("invalid distortion value");}
 else if(isModulation(name)&&modulationRange(modulationKind(name),v)){kind=modulationKind(name);coefficient=2*std::numbers::pi*v/sr;if(kind==Kind::vibrato||kind==Kind::flanger)buffer.assign(historySamples(name,sr),0);}
  else if(isFrequency(name)&&name!="lowpass"&&name!="highpass"){
   if(name=="dc_blocker")kind=Kind::dc_blocker;else if(name=="low_shelf")kind=Kind::low_shelf;else if(name=="high_shelf")kind=Kind::high_shelf;
   else if(name=="parametric_bell")kind=Kind::parametric_bell;else if(name=="notch")kind=Kind::notch;else if(name=="bandpass")kind=Kind::bandpass;else if(name=="resonant_lowpass")kind=Kind::resonant_lowpass;else if(name=="resonant_highpass")kind=Kind::resonant_highpass;else if(name=="tilt_eq")kind=Kind::tilt_eq;else if(name=="lowpass_24")kind=Kind::lowpass_24;else if(name=="highpass_24")kind=Kind::highpass_24;else kind=Kind::allpass;
   if(!filter(v))throw std::invalid_argument("invalid filter frequency");
  }
  else throw std::invalid_argument("unsupported stage or range");
 }
 // Update bounded parameters without allocation or resetting history.
 bool setRealtimeValue(double v) noexcept{
  if(!std::isfinite(v))return false;
  switch(kind){
   case Kind::gain:if(v<-36||v>12)return false;coefficient=linear(v);break;
   case Kind::lowpass:case Kind::highpass:if(v<40||v>18000||v>=rate/2)return false;coefficient=1-std::exp(-2*std::numbers::pi*v/rate);break;
   case Kind::saturation:if(v<1||v>8)return false;coefficient=1/std::tanh(v);break;
   case Kind::compressor:case Kind::gate:if(v<-60||v>0)return false;coefficient=linear(v);break;
   case Kind::limiter:if(v<-24||v>0)return false;coefficient=linear(v);break;
   case Kind::delay:case Kind::feedback_delay:if(v<1||v>100)return false;delaySamples=std::max<size_t>(1,std::lround(rate*v/1000));break;
   case Kind::ping_pong_delay:if(v<10||v>1000)return false;delaySamples=std::max<size_t>(1,std::lround(rate*v/1000));break;
   case Kind::rotary_speaker:if(v<.1||v>8)return false;coefficient=2*std::numbers::pi*v/rate;break;
   case Kind::tremolo:case Kind::chorus:if(v<.1||v>10)return false;coefficient=2*std::numbers::pi*v/rate;break;
   case Kind::ambience:if(v<0||v>.75)return false;break;
   case Kind::stereo_width:if(v<0||v>2)return false;break;
   case Kind::stereo_balance:case Kind::pan:if(v<-1||v>1)return false;break;
   case Kind::mono:if(v<0||v>2)return false;break;
   case Kind::polarity_invert:if(v<0||v>3)return false;break;
   case Kind::mid_side:if(v<-18||v>18)return false;break;
   case Kind::dc_blocker:case Kind::low_shelf:case Kind::high_shelf:case Kind::parametric_bell:case Kind::notch:case Kind::bandpass:case Kind::allpass:case Kind::resonant_lowpass:case Kind::resonant_highpass:case Kind::tilt_eq:case Kind::lowpass_24:case Kind::highpass_24:if(!filter(v))return false;break;
   case Kind::soft_clipper:case Kind::hard_clipper:case Kind::overdrive:case Kind::tube_saturation:case Kind::tape_saturation:case Kind::waveshaper:case Kind::bitcrusher:case Kind::sample_rate_reducer:return setDistortion(v);
   case Kind::vibrato:case Kind::flanger:case Kind::phaser:case Kind::ring_modulator:case Kind::auto_filter:case Kind::harmonic_tremolo:case Kind::auto_pan:case Kind::stereo_tremolo:if(!modulationRange(kind,v))return false;coefficient=2*std::numbers::pi*v/rate;break;
   default:return false;
  }
  value=v;return true;
 }
 void reset()noexcept{state=envelope=phase=z1=z2=z12=z22=lowState=0;apX.fill(0);apY.fill(0);cursor=0;std::fill(buffer.begin(),buffer.end(),0);std::fill(rotaryDrum.begin(),rotaryDrum.end(),0);drumPhase=0;}
 double follow(double x)noexcept{const double a=std::abs(x),c=a>envelope?attack:release;envelope=c*envelope+(1-c)*a;return envelope;}
 double advancePhase()noexcept{const double p=phase;phase+=coefficient;if(phase>=2*std::numbers::pi)phase-=2*std::numbers::pi;return p;}
 double delayed(double x,double feedback)noexcept{const double y=buffer[cursor];buffer[cursor]=x+y*feedback;cursor=(cursor+1)%buffer.size();return y;}
 double process(double x) noexcept{
  switch(kind){
   case Kind::gain:return x*coefficient;
   case Kind::lowpass:state+=coefficient*(x-state);return state;
   case Kind::highpass:state+=coefficient*(x-state);return x-state;
   case Kind::saturation:return std::tanh(x*value)*coefficient;
   case Kind::compressor:{const double e=follow(x);return x*(e>coefficient?std::pow(coefficient/e,.75):1);}
   case Kind::limiter:return std::clamp(x,-coefficient,coefficient);
   case Kind::gate:return follow(x)>=coefficient?x:0;
   case Kind::delay:{const auto tap=(cursor+buffer.size()-delaySamples)%buffer.size();const double y=buffer[tap];buffer[cursor]=x+.25*y;cursor=(cursor+1)%buffer.size();return .75*x+.25*y;}
   case Kind::feedback_delay:{const auto tap=(cursor+buffer.size()-delaySamples)%buffer.size();const double y=buffer[tap];buffer[cursor]=x+delayFeedback*y;cursor=(cursor+1)%buffer.size();return .75*x+.25*y;}
   case Kind::ping_pong_delay:{const double y=buffer[(cursor+buffer.size()-delaySamples)%buffer.size()];buffer[cursor]=x+delayFeedback*y;cursor=(cursor+1)%buffer.size();return y;}
   case Kind::rotary_speaker:{
    const double sign=stereo&&channel==1?-1.:1.,horn=sign*std::sin(advancePhase()),drum=sign*std::sin(drumPhase);
    drumPhase+=coefficient*.5;if(drumPhase>=2*std::numbers::pi)drumPhase-=2*std::numbers::pi;
    lowState+=rotarySplit*(x-lowState);
    const double high=readDelay(rate*(.0025+.00075*horn));
    const double index=double(cursor)+double(rotaryDrum.size())-rate*(.004+.0012*drum);
    const auto whole=static_cast<size_t>(index),a=whole%rotaryDrum.size(),b=(a+1)%rotaryDrum.size();const double f=index-whole;
    const double low=rotaryDrum[a]*(1-f)+rotaryDrum[b]*f;
    buffer[cursor]=x-lowState;rotaryDrum[cursor]=lowState;cursor=(cursor+1)%buffer.size();
    return high*(.75+.25*horn)+low*(.85+.15*drum);
   }
   case Kind::tremolo:return x*(.75+.25*std::sin(advancePhase()));
   case Kind::chorus:{
    const double samples=rate*(.015+.005*std::sin(advancePhase()));
    const double index=static_cast<double>(cursor)+buffer.size()-samples;
    const size_t whole=static_cast<size_t>(index),a=whole%buffer.size(),b=(a+1)%buffer.size();
    const double fraction=index-whole,y=buffer[a]*(1-fraction)+buffer[b]*fraction;
    buffer[cursor]=x;cursor=(cursor+1)%buffer.size();return .65*x+.35*y;
   }
   case Kind::ambience:return .8*x+.2*delayed(x,value);
   case Kind::dc_blocker:case Kind::low_shelf:case Kind::high_shelf:case Kind::parametric_bell:case Kind::notch:case Kind::bandpass:case Kind::allpass:case Kind::resonant_lowpass:case Kind::resonant_highpass:case Kind::tilt_eq:case Kind::lowpass_24:case Kind::highpass_24:{
    if(kind==Kind::tilt_eq&&gainDb==0){z1=z2=0;return x;}
    const double y=b0*x+z1;z1=b1*x-a1*y+z2;z2=b2*x-a2*y;
    if(kind==Kind::lowpass_24){const double v=b02*y+z12;z12=b12*y-a12*v+z22;z22=b22*y-a22*v;return v;}
    if(kind==Kind::highpass_24){const double v=b02*y+z12;z12=b12*y-a12*v+z22;z22=b22*y-a22*v;return v;}
    return y;
   }
   case Kind::soft_clipper:return coefficient*std::tanh(x/coefficient);
   case Kind::hard_clipper:return std::min(std::max(x,-coefficient),coefficient);
   case Kind::overdrive:{const double u=coefficient*x;return u>=0?std::tanh(u):std::tanh(1.5*u)/1.5;}
   case Kind::tube_saturation:{const double u=coefficient*x;return u>=0?std::tanh(u):std::tanh(u-.25*u*u);}
   case Kind::tape_saturation:{const double u=coefficient*x;return std::atan(1.5707963267948966*u)*.6366197723675814;}
   case Kind::waveshaper:return (1+coefficient)*x/(1+coefficient*std::abs(x));
   case Kind::bitcrusher:return std::round(x/coefficient)*coefficient;
   case Kind::sample_rate_reducer:phase+=coefficient;if(phase>=rate){phase-=rate;state=x;}return state;
   case Kind::vibrato:{const double d=rate*(.005+.003*std::sin(advancePhase()));const double y=readDelay(d);buffer[cursor]=x;cursor=(cursor+1)%buffer.size();return y;}
   case Kind::flanger:{const double d=rate*(.00275+.00225*std::sin(advancePhase()));const double y=readDelay(d);buffer[cursor]=x+.5*y;cursor=(cursor+1)%buffer.size();return .5*x+.5*y;}
   case Kind::phaser:{
    const double fc=1000*std::exp2(1.5*std::sin(advancePhase())),t=std::tan(std::numbers::pi*fc/rate),a=(t-1)/(t+1);double u=x;
    for(size_t k=0;k<4;++k){const double y=a*u+apX[k]-a*apY[k];apX[k]=u;apY[k]=y;u=y;}return .5*x+.5*u;
   }
   case Kind::ring_modulator:return x*std::sin(advancePhase());
   case Kind::auto_filter:{const double fc=1000*std::exp2(2*std::sin(advancePhase()));lowState+=(1-std::exp(-2*std::numbers::pi*fc/rate))*(x-lowState);return lowState;}
   case Kind::harmonic_tremolo:{const double s=std::sin(advancePhase());lowState+=(1-std::exp(-2*std::numbers::pi*800/rate))*(x-lowState);return lowState*(.75+.25*s)+(x-lowState)*(.75-.25*s);}
   case Kind::auto_pan:{const double theta=std::numbers::pi/4*(1+std::sin(advancePhase()));if(!stereo)return x;return x*std::numbers::sqrt2*(channel?std::sin(theta):std::cos(theta));}
   case Kind::stereo_tremolo:{const double s=std::sin(advancePhase());return x*(channel?.75-.25*s:.75+.25*s);}
   // Scalar mono interpretation: stereo-only stages are identity.
   case Kind::stereo_width:case Kind::stereo_balance:case Kind::pan:case Kind::mono:case Kind::mid_side:return x;
   case Kind::polarity_invert:{const long mode=std::lround(value);return mode==0?x:-x;} // mono: any inverting mode inverts the single channel
  }
  return 0;
 }
};
struct Metrics{
 double sum=0,peak=0;size_t n=0;
 void push(double x){sum+=x*x;peak=std::max(peak,std::abs(x));++n;}
 double rmsDb()const{return db(std::sqrt(sum/std::max<size_t>(1,n)));}
 double peakDb()const{return db(peak);}
};
}
