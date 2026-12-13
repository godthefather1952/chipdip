#pragma once
#include "dsp.hpp"
#include "dynamics.hpp"
#include "catalog_reverb.hpp"
#include <optional>
#include "module_registry.hpp"
#include <array>
#include <span>
#include <cstdint>
namespace chipdip::v2 {
// Prepared control-thread objects. Planar mono/stereo,
// bounded sample-offset events; every registered parameter has its own timeline.
struct ModuleConfig { std::string kind; double value,mix=1,gain=eqGain.initial,q=eqQ.initial,ratio=4,attack=10,release=100,makeup=0,range=80,frequency=6000,feedback=.25,damping=.35; std::array<double,7> graphicBands{}; };
enum class Parameter : uint8_t { value,mix,gain,q,ratio,attack,release,makeup,range,frequency,graphic_band_125,graphic_band_250,graphic_band_500,graphic_band_1000,graphic_band_2000,graphic_band_4000,graphic_band_8000,feedback=17,damping=18,count };
inline constexpr bool graphicParameter(Parameter p)noexcept{return p>=Parameter::graphic_band_125&&p<=Parameter::graphic_band_8000;}
inline constexpr size_t graphicIndex(Parameter p)noexcept{return static_cast<unsigned>(p)-static_cast<unsigned>(Parameter::graphic_band_125);}
inline void assignParameter(ModuleConfig& c,std::string_view kind,Parameter p,double v){
 if(graphicParameter(p)){c.graphicBands[graphicIndex(p)]=v;return;}
 switch(p){case Parameter::value:c.kind=kind;c.value=v;break;case Parameter::mix:c.mix=v;break;case Parameter::gain:c.gain=v;break;case Parameter::q:c.q=v;break;case Parameter::ratio:c.ratio=v;break;case Parameter::attack:c.attack=v;break;case Parameter::release:c.release=v;break;case Parameter::makeup:c.makeup=v;break;case Parameter::range:c.range=v;break;case Parameter::frequency:c.frequency=v;break;case Parameter::feedback:c.feedback=v;break;case Parameter::damping:c.damping=v;break;default:throw std::invalid_argument("invalid parameter key");}
}
struct Event { size_t offset,module; Parameter parameter; double target; bool immediate=false; };
struct Ramp {
 double current,target,step=0; size_t left=0;
 explicit Ramp(double v):current(v),target(v){}
 void set(double v,size_t frames) noexcept {
  target=v;if(!frames||v==current){current=v;step=0;left=0;return;}
  left=frames;step=(v-current)/static_cast<double>(frames);
 }
 double next() noexcept {if(left){if(--left)current+=step;else current=target;}return current;}
};
inline std::optional<dynamics::Kind> dynamicsKind(std::string_view k)noexcept{
 if(k=="studio_compressor")return dynamics::Kind::compressor;if(k=="lookahead_limiter")return dynamics::Kind::limiter;if(k=="studio_gate")return dynamics::Kind::gate;if(k=="downward_expander")return dynamics::Kind::expander;if(k=="de_esser")return dynamics::Kind::deesser;if(k=="transient_shaper")return dynamics::Kind::transient;if(k=="upward_compressor")return dynamics::Kind::upward;return {};
}
inline dynamics::Settings dynamicsSettings(const ModuleConfig& c)noexcept{return {c.value,c.ratio,c.attack,c.release,c.kind=="transient_shaper"?c.gain:c.makeup,c.range,c.mix,c.frequency};}
inline size_t latencyForKind(std::string_view kind,double rate){if(kind=="lookahead_limiter")return dynamics::latency(dynamics::Kind::limiter,rate);return 0;}
class BlockChain {
 struct Module {
  ModuleSpec spec; Ramp value,mix,gain,q,ratio,attack,release,makeup,range,frequency,feedback,damping; std::vector<Stage> channels;std::optional<dynamics::Processor> dyn;std::optional<reverb::Processor> room;
  std::array<Ramp,7> graphic{Ramp(0),Ramp(0),Ramp(0),Ramp(0),Ramp(0),Ramp(0),Ramp(0)};
  Ramp& ramp(Parameter p) noexcept {if(graphicParameter(p))return graphic[graphicIndex(p)];switch(p){case Parameter::value:return value;case Parameter::mix:return mix;case Parameter::gain:return gain;case Parameter::q:return q;case Parameter::ratio:return ratio;case Parameter::attack:return attack;case Parameter::release:return release;case Parameter::makeup:return makeup;case Parameter::range:return range;case Parameter::frequency:return frequency;case Parameter::feedback:return feedback;case Parameter::damping:return damping;default:return value;}}
  void applyEq(Stage& s,double f,double g,double quality) noexcept {
   if(s.value!=f||s.gainDb!=g||s.quality!=quality)s.setRealtimeEq(f,g,quality);
  }
  // Delay automation crossfades two fixed taps. Rapid retargets coalesce until the current fade ends.
  double delayTarget,fadeTarget; size_t fadeLeft=0,fadeTotal=0;
  void request(double v) noexcept {delayTarget=v;}
  void beginDelay(size_t frames) noexcept {
   if(!fadeLeft&&delayTarget!=value.current){fadeTarget=delayTarget;fadeTotal=fadeLeft=std::max<size_t>(1,frames);}
  }
  double delayTap(const Stage& stage) const noexcept {
   if(!fadeLeft)return stage.buffer[(stage.cursor+stage.buffer.size()-stage.delaySamples)%stage.buffer.size()];
   const auto next=std::max<size_t>(1,std::lround(stage.rate*fadeTarget/1000));
   const auto a=(stage.cursor+stage.buffer.size()-stage.delaySamples)%stage.buffer.size();
   const auto b=(stage.cursor+stage.buffer.size()-next)%stage.buffer.size();
   const double w=static_cast<double>(fadeTotal-fadeLeft+1)/fadeTotal;
   const double y=stage.buffer[a]+(stage.buffer[b]-stage.buffer[a])*w;
   return y;
  }
  double delaySample(Stage& stage,double x) noexcept {
   if(!fadeLeft)return stage.process(x);
   const double y=delayTap(stage);stage.buffer[stage.cursor]=x+stage.delayFeedback*y;stage.cursor=(stage.cursor+1)%stage.buffer.size();return .75*x+.25*y;
  }
  static bool timed(std::string_view k)noexcept{return k=="delay"||k=="feedback_delay"||k=="ping_pong_delay";}
  // Legacy `delay` keeps its fixed .25 feedback and V1/V2 parameter list; only the new kinds expose slot 17.
  static bool feedbackKind(std::string_view k)noexcept{return k=="feedback_delay"||k=="ping_pong_delay";}
  std::array<double,2> pingPong(const std::array<double,2>& x,double fb)noexcept{
   std::array<double,2> tap{};for(size_t c=0;c<channels.size();++c)tap[c]=delayTap(channels[c]);
   for(size_t c=0;c<channels.size();++c){auto& s=channels[c];s.buffer[s.cursor]=x[c]+fb*tap[channels.size()==2?1-c:c];s.cursor=(s.cursor+1)%s.buffer.size();}
   return tap;
  }
  void endDelay() noexcept {if(fadeLeft&&!--fadeLeft){value.set(fadeTarget,0);for(auto& s:channels)s.setRealtimeValue(fadeTarget);}}
  Module(const ModuleConfig& c,const ModuleSpec& s,size_t n,double rate):spec(s),value(c.value),mix(c.mix),gain(c.gain),q(c.q),ratio(c.ratio),attack(c.attack),release(c.release),makeup(c.makeup),range(c.range),frequency(c.frequency),feedback(c.feedback),damping(c.damping),delayTarget(c.value),fadeTarget(c.value){
   if(c.kind=="graphic_eq"){
    // Fixed-center cascade reuses the existing original peaking-biquad implementation.
    // Prepared storage only. No new scalar Stage kind or duplicate filter implementation.
    channels.reserve(n*graphicCenters.size());
    for(size_t k=0;k<graphic.size();++k)graphic[k].set(c.graphicBands[k],0);
    for(size_t ch=0;ch<n;++ch)for(size_t k=0;k<graphicCenters.size();++k){
     channels.emplace_back("parametric_bell",graphicCenters[k],rate);
     if(!channels.back().setRealtimeEq(graphicCenters[k],k?c.graphicBands[k-1]:c.value,graphicQ))throw std::invalid_argument("invalid graphic band");
    }return;
   }
   if(auto k=dynamicsKind(c.kind)){dyn.emplace(*k,rate,n,dynamics::Settings{c.value,c.ratio,c.attack,c.release,c.makeup,c.range,c.mix,c.frequency});return;}
   if(auto k=dynamicsKind(c.kind)){dyn.emplace(*k,rate,n,dynamicsSettings(c));return;}
   if(auto k=reverb::kindFor(c.kind)){room.emplace(*k,rate,n);return;}
   channels.reserve(n);for(size_t i=0;i<n;++i){channels.emplace_back(c.kind,c.value,rate);channels.back().delayFeedback=c.feedback;channels.back().channel=i;channels.back().stereo=n==2;if(Stage::hasEqQ(c.kind)||Stage::hasEqGain(c.kind))applyEq(channels.back(),c.value,c.gain,c.q);}
  }
 };
 std::vector<Module> modules; size_t count; double rate;std::vector<std::array<double,2>> bypassHistory;size_t bypassCursor=0;
 static bool valid(double x,const ParameterSpec& p) noexcept {return std::isfinite(x)&&x>=p.min&&x<=p.max;}
 bool validValue(double x,const ModuleSpec& s) const noexcept {
  return valid(x,s.value)&&(!Stage::isFrequency(s.kind)||x<rate/2);
 }
 static const ParameterSpec* parameterSpec(const ModuleSpec& s,Parameter p) noexcept {
  if(graphicParameter(p))return s.kind=="graphic_eq"?&graphicBandGain:nullptr;
  switch(p){case Parameter::value:return &s.value;case Parameter::mix:return &s.mix;
   case Parameter::gain:return Stage::hasEqGain(s.kind)||s.kind=="transient_shaper"||s.kind=="mid_side"?&eqGain:nullptr;
   case Parameter::q:return Stage::hasEqQ(s.kind)?&eqQ:nullptr;
   case Parameter::ratio:return s.kind=="studio_compressor"||s.kind=="upward_compressor"?&dynRatio:s.kind=="downward_expander"?&expRatio:nullptr;
   case Parameter::attack:return dynamicsKind(s.kind)&&s.kind!="lookahead_limiter"&&s.kind!="transient_shaper"?&dynAttack:nullptr;
   case Parameter::release:return dynamicsKind(s.kind)&&s.kind!="transient_shaper"?&dynRelease:nullptr;
   case Parameter::makeup:return s.kind=="studio_compressor"?&dynMakeup:nullptr;
   case Parameter::range:return s.kind=="upward_compressor"?&upwardRange:s.kind=="studio_gate"||s.kind=="downward_expander"||s.kind=="de_esser"?&dynRange:nullptr;
   case Parameter::frequency:return s.kind=="de_esser"?&detectorFrequency:nullptr;
   case Parameter::feedback:return Module::feedbackKind(s.kind)?&delayFeedbackSpec:nullptr;
   case Parameter::damping:return reverb::kindFor(s.kind)?&reverbDamping:nullptr;
   default:return nullptr;}
 }
 size_t rampFrames(const ParameterSpec& s) const noexcept {const double n=rate*(s.smoothingMs/1000); // finite even at DBL_MAX for the registered ramps
  constexpr size_t limit=static_cast<size_t>(-1)/2;
  return n>=static_cast<double>(limit)?limit:static_cast<size_t>(std::round(n));}
public:
 static constexpr size_t maxFrames=8192,maxEvents=4096,maxModules=16;
 BlockChain(std::span<const ModuleConfig> config,size_t channels,double sr):count(channels),rate(sr){
  if(count<1||count>2||!std::isfinite(rate)||rate<=0||config.size()>maxModules)throw std::invalid_argument("invalid block configuration");
  size_t history=0,totalLatency=0,parameters=0;
  for(const auto& c:config){const size_t latency=latencyForKind(c.kind,rate);totalLatency+=latency;if(auto k=reverb::kindFor(c.kind)){const auto n=reverb::historySamples(*k,rate,count);if(n>Stage::maxHistorySamples-history)throw std::invalid_argument("block history resource limit");history+=n;}
   else{const size_t n=Stage::historySamples(c.kind,rate)+latency;if(n>(Stage::maxHistorySamples-history)/count)throw std::invalid_argument("block history resource limit");history+=n*count;}}
  if(totalLatency>(Stage::maxHistorySamples-history)/count)throw std::invalid_argument("bypass history resource limit");bypassHistory.resize(totalLatency);
  modules.reserve(config.size());
  for(const auto& c:config){auto s=std::find_if(registry.begin(),registry.end(),[&](const auto& x){return x.kind==c.kind;});
   if(s==registry.end()||!validValue(c.value,*s)||!valid(c.mix,s->mix)||!valid(c.gain,eqGain)||!valid(c.q,eqQ)||(!Stage::hasEqGain(c.kind)&&c.kind!="transient_shaper"&&c.kind!="mid_side"&&c.gain!=eqGain.initial)||(!Stage::hasEqQ(c.kind)&&c.q!=eqQ.initial))throw std::invalid_argument("invalid module configuration");
   if(!valid(c.feedback,delayFeedbackSpec)||(!Module::feedbackKind(c.kind)&&c.feedback!=.25))throw std::invalid_argument("invalid feedback");
   if(!valid(c.damping,reverbDamping)||(!reverb::kindFor(c.kind)&&c.damping!=reverbDamping.initial))throw std::invalid_argument("invalid reverb damping");
   if(c.kind=="graphic_eq"&&(rate<32000||rate>768000))throw std::invalid_argument("graphic EQ sample rate outside 32-768 kHz");
   for(double g:c.graphicBands)if(!valid(g,graphicBandGain)||(c.kind!="graphic_eq"&&g!=0))throw std::invalid_argument("invalid graphic band configuration");
   for(unsigned k=0;k<static_cast<unsigned>(Parameter::count);++k)if(parameterSpec(*s,static_cast<Parameter>(k)))++parameters;
   if(parameters>maxChainParameters)throw std::invalid_argument("chain exceeds 96 DSP parameters");
   if(auto kind=dynamicsKind(c.kind)){if(!dynamics::valid(*kind,dynamicsSettings(c)))throw std::invalid_argument("invalid dynamics parameters");}
   modules.emplace_back(c,*s,count,rate);
  }
 }
 // A7 graph preparation and event preflight share the exact BlockChain parameter rules.
 static size_t parameterCountForKind(std::string_view kind) noexcept {
  const auto s=std::find_if(registry.begin(),registry.end(),[&](const auto& x){return x.kind==kind;});
  if(s==registry.end())return 0;
  size_t n=0;for(unsigned k=0;k<static_cast<unsigned>(Parameter::count);++k)if(parameterSpec(*s,static_cast<Parameter>(k)))++n;return n;
 }
 bool acceptsEvent(const Event& e)const noexcept {
  if(e.module>=modules.size())return false;
  const auto& m=modules[e.module];
  if(e.parameter==Parameter::value)return validValue(e.target,m.spec);
  const auto* spec=parameterSpec(m.spec,e.parameter);return spec&&valid(e.target,*spec);
 }
 size_t latencyFrames()const noexcept{return bypassHistory.size();}
 void reset() noexcept {bypassCursor=0;std::fill(bypassHistory.begin(),bypassHistory.end(),std::array<double,2>{});for(auto& m:modules){for(auto& s:m.channels)s.reset();m.value.set(Module::timed(m.spec.kind)?m.delayTarget:m.value.target,0);m.fadeLeft=0;m.mix.set(m.mix.target,0);m.gain.set(m.gain.target,0);m.q.set(m.q.target,0);for(auto key:{Parameter::ratio,Parameter::attack,Parameter::release,Parameter::makeup,Parameter::range,Parameter::frequency,Parameter::feedback,Parameter::damping}){auto& r=m.ramp(key);r.set(r.target,0);}for(auto& g:m.graphic)g.set(g.target,0);if(m.spec.kind=="graphic_eq"){for(size_t ch=0;ch<count;++ch)for(size_t k=0;k<graphicCenters.size();++k)m.channels[ch*graphicCenters.size()+k].setRealtimeEq(graphicCenters[k],k?m.graphic[k-1].current:m.value.current,graphicQ);continue;}if(m.dyn){m.dyn->set({m.value.current,m.ratio.current,m.attack.current,m.release.current,m.spec.kind=="transient_shaper"?m.gain.current:m.makeup.current,m.range.current,m.mix.current,m.frequency.current});m.dyn->reset();}if(m.room)m.room->reset();for(auto& s:m.channels){if(Stage::hasEqQ(m.spec.kind)||Stage::hasEqGain(m.spec.kind))m.applyEq(s,m.value.current,m.gain.current,m.q.current);else s.setRealtimeValue(m.value.current);s.delayFeedback=m.feedback.current;}}}
 bool process(std::span<double*> audio,size_t frames,std::span<const Event> events={},std::span<const bool> bypass={}) noexcept {
  if(audio.size()!=count||frames>maxFrames||events.size()>maxEvents||(!bypass.empty()&&bypass.size()!=frames))return false;
  for(auto* p:audio)if(!p)return false;
  if(count==2&&audio[0]==audio[1])return false;
  size_t previous=0;
  for(const auto& e:events){
   if(e.offset>=frames||e.offset<previous||e.module>=modules.size())return false;
   const auto& m=modules[e.module];previous=e.offset;
   if(e.parameter==Parameter::value){if(!validValue(e.target,m.spec))return false;}
   else{const auto* spec=parameterSpec(m.spec,e.parameter);if(!spec||!valid(e.target,*spec))return false;}
  }
  // Reject bad input before any state or samples are changed.
  for(auto* p:audio)for(size_t i=0;i<frames;++i)if(!std::isfinite(p[i]))return false;
  size_t at=0;
  for(size_t i=0;i<frames;++i){
   std::array<double,2> dry{audio[0][i],count==2?audio[1][i]:0.};
   if(!bypassHistory.empty()){auto next=bypassHistory[bypassCursor];bypassHistory[bypassCursor]=dry;dry=next;bypassCursor=(bypassCursor+1)%bypassHistory.size();}
   while(at<events.size()&&events[at].offset==i){const auto& e=events[at++];auto& m=modules[e.module];
    if(e.parameter==Parameter::value&&Module::timed(m.spec.kind))m.request(e.target);else m.ramp(e.parameter).set(e.target,e.immediate?0:rampFrames(*parameterSpec(m.spec,e.parameter)));
   }
   for(auto& m:modules){
    const bool delay=Module::timed(m.spec.kind);if(delay)m.beginDelay(rampFrames(m.spec.value));
    const double value=m.value.next(),mix=m.mix.next(),gain=m.gain.next(),q=m.q.next(),feedback=m.feedback.next();
    if(m.spec.kind=="graphic_eq"){
     std::array<double,8> db{};db[0]=value;for(size_t k=1;k<db.size();++k)db[k]=m.graphic[k-1].next();
     const bool neutral=std::all_of(db.begin(),db.end(),[](double g){return g==0;});
     for(size_t ch=0;ch<count;++ch){
      const double x=audio[ch][i];double wet=x;
      for(size_t k=0;k<db.size();++k){auto& stage=m.channels[ch*db.size()+k];
       if(stage.gainDb!=db[k]){stage.setRealtimeEq(graphicCenters[k],db[k],graphicQ);if(db[k]==0)stage.reset();}
       if(db[k]!=0)wet=stage.process(wet);
      }
      audio[ch][i]=(neutral||mix==0)?x:mix==1?wet:x+(wet-x)*mix;
     }continue;
    }
    if(m.room){
     const reverb::Frame x{audio[0][i],count==2?audio[1][i]:0.};const auto wet=m.room->process(x,value,m.damping.next());
     for(size_t c=0;c<count;++c)audio[c][i]=mix==1?wet[c]:mix==0?x[c]:x[c]+(wet[c]-x[c])*mix;
     continue;
    }
    if(m.dyn){
     m.dyn->set({value,m.ratio.next(),m.attack.next(),m.release.next(),m.spec.kind=="transient_shaper"?gain:m.makeup.next(),m.range.next(),mix,m.frequency.next()});
     const auto y=m.dyn->processFrame({audio[0][i],count==2?audio[1][i]:0.});for(size_t c=0;c<count;++c)audio[c][i]=y[c];continue;
    }
    if(m.spec.kind=="stereo_width"||m.spec.kind=="stereo_balance"||m.spec.kind=="pan"||m.spec.kind=="mono"||m.spec.kind=="polarity_invert"||m.spec.kind=="mid_side"){
     // DSP-051 on a mono instance: the single channel is pure mid (side = 0).
     if(count==1&&m.spec.kind=="mid_side"){const double x=audio[0][i];if(value!=0&&mix!=0){const double w=x*std::pow(10.,value/20);audio[0][i]=mix==1?w:x+(w-x)*mix;}}
     if(count==1&&m.spec.kind=="polarity_invert"){const double x=audio[0][i];if(std::lround(value)!=0&&mix!=0)audio[0][i]=mix==1?-x:x-2*x*mix;}
     if(count==2){
      const double l=audio[0][i],r=audio[1][i];
      double wl=l,wr=r;
      if(m.spec.kind=="stereo_width"){const double mid=(l+r)*.5,side=(l-r)*.5;wl=mid+value*side;wr=mid-value*side;}
      else if(m.spec.kind=="stereo_balance"){wl=l*(1-std::max(0.,value));wr=r*(1+std::min(0.,value));}
      // DSP-044 pan: constant-power law, unity at centre, +3.01 dB on the favoured side at the endpoints.
      else if(m.spec.kind=="pan"){if(value<=-1){wl=l*std::numbers::sqrt2;wr=0;}else if(value>=1){wl=0;wr=r*std::numbers::sqrt2;}else{const double theta=std::numbers::pi/4*(value+1);wl=l*std::numbers::sqrt2*std::cos(theta);wr=r*std::numbers::sqrt2*std::sin(theta);}} // exact endpoints: attenuated side is exactly 0
      // DSP-046 mono: 0 = (L+R)/2 to both, 1 = left to both, 2 = right to both (selector rounded to nearest).
      else if(m.spec.kind=="mono"){const long mode=std::lround(value);wl=wr=mode==1?l:mode==2?r:(l+r)*.5;}
      // DSP-051 mid-side: encode M=(L+R)/2, S=(L-R)/2; independent mid (value) and side (gain) levels in dB; decode L=M'+S', R=M'-S'.
      else if(m.spec.kind=="mid_side"){const double Mg=std::pow(10.,value/20),Sg=std::pow(10.,gain/20),mid=(l+r)*.5,side=(l-r)*.5;wl=Mg*mid+Sg*side;wr=Mg*mid-Sg*side;}
      // DSP-047 polarity: 0 none, 1 left, 2 right, 3 both; exact sign inversion.
      else{const long mode=std::lround(value);wl=(mode==1||mode==3)?-l:l;wr=(mode==2||mode==3)?-r:r;}
      // Preserve exact identity at neutral and dry settings.
      const bool neutral=m.spec.kind=="stereo_width"?value==1:m.spec.kind=="mono"?false:m.spec.kind=="polarity_invert"?std::lround(value)==0:m.spec.kind=="mid_side"?value==0&&gain==0:value==0;
      if(mix!=0&&!neutral){audio[0][i]=mix==1?wl:l+(wl-l)*mix;audio[1][i]=mix==1?wr:r+(wr-r)*mix;}
     }
     continue;
    }
    if(m.spec.kind=="ping_pong_delay"){
     const std::array<double,2> x{audio[0][i],count==2?audio[1][i]:0.};const auto wet=m.pingPong(x,feedback);
     for(size_t c=0;c<count;++c)audio[c][i]=mix==0?x[c]:mix==1?wet[c]:x[c]+(wet[c]-x[c])*mix;
     m.endDelay();continue;
    }
    for(size_t ch=0;ch<count;++ch){
     auto& stage=m.channels[ch];if(Stage::hasEqQ(m.spec.kind)||Stage::hasEqGain(m.spec.kind))m.applyEq(stage,value,gain,q);else if(!delay&&stage.value!=value)stage.setRealtimeValue(value);
     stage.delayFeedback=feedback;
     const double x=audio[ch][i],wet=delay?m.delaySample(stage,x):stage.process(x);
     // Branch at unity to preserve legacy sample bits; keep state warm at zero.
     audio[ch][i]=mix==1?wet:mix==0?x:x+(wet-x)*mix;
    }
    if(delay)m.endDelay();
   }
   if(!bypass.empty()&&bypass[i])for(size_t c=0;c<count;++c)audio[c][i]=dry[c];
  }
  return true;
 }
};
}
