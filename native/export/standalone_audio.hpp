#pragma once
#include "generated_project.hpp"
#include "block_chain.hpp"
#include <array>
#include <atomic>
#include <vector>
#include <string_view>
#include <filesystem>
#include <fstream>
#include <bit>
namespace standalone {
struct Device {std::string_view id;unsigned channels;};
inline constexpr std::array<Device,1> devices{{{"null-loopback",2}}};
// Preserve v1 export ABI while routing the actual signal through the shared block engine.
using Values=std::array<double,generated::params.size()>;
inline Values defaults(){Values v{};for(size_t i=0;i<v.size();++i)v[i]=generated::params[i].initial;return v;}
inline uint32_t stateReadLE(std::istream& in,int n){uint32_t v=0;for(int i=0;i<n;++i){int c=in.get();if(c<0)throw std::runtime_error("truncated state");v|=uint32_t(c)<<(8*i);}return v;}
inline void stateWriteLE(std::ostream& out,uint32_t v,int n){for(int i=0;i<n;++i)out.put(char((v>>(8*i))&255));}
// Native standalone portable state file, explicit CLI save/load. V1 saved
// project JSON remains supported by re-export; no prior standalone disk preset ABI.
inline Values readState(const std::filesystem::path& file){
 std::ifstream in(file,std::ios::binary);if(!in)throw std::runtime_error("cannot open state");
 const auto magic=stateReadLE(in,4),count=stateReadLE(in,4);const bool legacy=magic==0x31534443,oldV2=magic==0x32534443,extended=magic==0x33534443,feedbackState=magic==0x35534443,dynamics=magic==0x34534443||(feedbackState&&generated::hasDynamics);
 constexpr size_t N=generated::params.size();
 if((feedbackState?!generated::hasFeedback:(dynamics?!generated::hasDynamics:(!legacy&&(!generated::schemaV2||(!oldV2&&!(extended&&(generated::extendedState||generated::hasDynamics)))))))||count>1024)throw std::runtime_error("invalid state header");
 auto v=standalone::defaults();std::array<bool,N> seen{};std::array<uint32_t,1024> ids{};
 for(size_t i=0;i<N;++i)v[i]=generated::params[i].migrationDefault;
 for(size_t j=0;j<count;++j){
  const auto id=stateReadLE(in,4);uint64_t bits=stateReadLE(in,4);bits|=uint64_t(stateReadLE(in,4))<<32;
  size_t i=0;while(i<N&&generated::params[i].id!=id)++i;
  const auto x=std::bit_cast<double>(bits);if(id==0xffffffffu||!std::isfinite(x)||std::find(ids.begin(),ids.begin()+j,id)!=ids.begin()+j)throw std::runtime_error("invalid or duplicate state record");ids[j]=id;
  if(i==N){if(feedbackState)throw std::runtime_error("unknown state parameter");continue;}if((!feedbackState&&generated::params[i].key==17)||(!dynamics&&generated::params[i].dynamics)||(legacy&&generated::params[i].key!=0)||(oldV2&&generated::params[i].key>1)||x<generated::params[i].min||x>generated::params[i].max)throw std::runtime_error("invalid state value");
  seen[i]=true;v[i]=x;
 }
 for(size_t i=0;i<N;++i)if(!seen[i]){
  if(feedbackState){throw std::runtime_error("missing state parameter");}const auto& p=generated::params[i];
  if(p.key==17){if(std::string_view(p.kind)=="delay")continue;throw std::runtime_error("missing state parameter");}
  if(!(!dynamics&&p.dynamics)&&!(legacy&&p.key!=0)&&!(oldV2&&p.key>1)){throw std::runtime_error("missing state parameter");}
 }
 if(in.peek()!=EOF)throw std::runtime_error("trailing state data");return v;
}
inline void saveState(const std::filesystem::path& file,const Values& values){
 namespace fs=std::filesystem;if(fs::exists(file)||fs::is_symlink(file))throw std::runtime_error("state already exists");
 std::ofstream out(file,std::ios::binary);if(!out)throw std::runtime_error("cannot create state");
 stateWriteLE(out,generated::hasFeedback?0x35534443:generated::hasDynamics?0x34534443:generated::extendedState?0x33534443:generated::schemaV2?0x32534443:0x31534443,4);stateWriteLE(out,static_cast<uint32_t>(values.size()),4);
 for(size_t i=0;i<values.size();++i){stateWriteLE(out,generated::params[i].id,4);const auto bits=std::bit_cast<uint64_t>(values[i]);stateWriteLE(out,uint32_t(bits),4);stateWriteLE(out,uint32_t(bits>>32),4);}
 out.close();if(!out)throw std::runtime_error("state write failed");
}
inline auto configFrom(const Values& values){
 std::array<chipdip::v2::ModuleConfig,generated::moduleCount> config{};
 for(size_t i=0;i<values.size();++i){const auto& p=generated::params[i];chipdip::v2::assignParameter(config[p.module],p.kind,static_cast<chipdip::v2::Parameter>(p.key),values[i]);}
 return config;
}
inline auto legacyConfig(){return configFrom(defaults());}
class Callback {
 static constexpr size_t N=generated::params.size(),block=256;
 chipdip::v2::BlockChain chain;
 std::array<std::atomic<double>,N> values{};
 std::array<double,N> submitted{};
 double rate;
 static_assert(std::atomic<double>::is_always_lock_free);
public:
 size_t latencyFrames()const noexcept{return chain.latencyFrames();}
 double read(unsigned i)const noexcept{return values[i].load(std::memory_order_relaxed);}
 void set(unsigned i,double v)noexcept{if(i<N&&std::isfinite(v)&&v>=generated::params[i].min&&v<=generated::params[i].max&&(generated::params[i].key!=0||!chipdip::Stage::isFrequency(generated::params[i].kind)||v<rate/2))values[i].store(v,std::memory_order_relaxed);}
 explicit Callback(double sr,const Values& initial=defaults()):chain(configFrom(initial),2,sr),rate(sr){for(size_t i=0;i<N;++i){submitted[i]=initial[i];values[i].store(submitted[i]);}}
 void process(const float* input,float* output,unsigned frames) noexcept {
  if(!output)return;
  std::array<double,block> l{},r{};std::array<double*,2> audio{l.data(),r.data()};
  std::array<chipdip::v2::Event,N> events{};std::array<size_t,N> indices{};size_t n=0;
  for(size_t j=0;j<N;++j){const double v=read(j);if(v!=submitted[j]){indices[n]=j;const auto& p=generated::params[j];events[n++]={0,p.module,static_cast<chipdip::v2::Parameter>(p.key),v};}}
  for(unsigned at=0;at<frames;){
   const auto count=std::min<unsigned>(block,frames-at);
   for(unsigned i=0;i<count;++i){l[i]=input?input[2*(at+i)]:0;r[i]=input?input[2*(at+i)+1]:0;}
   const bool ok=chain.process(audio,count,std::span<const chipdip::v2::Event>(events.data(),n));
   if(ok){for(size_t j=0;j<n;++j)submitted[indices[j]]=events[j].target;n=0;}
   for(unsigned i=0;i<count;++i){output[2*(at+i)]=ok&&std::isfinite(l[i])?float(std::clamp(l[i],-1.,1.)):0.f;output[2*(at+i)+1]=ok&&std::isfinite(r[i])?float(std::clamp(r[i],-1.,1.)):0.f;}
   at+=count;
  }
 }
};
// Independent scalar oracle: no Stage, linear(), or engine processing calls.
struct ReferenceStage {
 std::string kind; double v,rate,mix=1,history=0,env=0; unsigned long long tick=0; size_t pos=0; std::vector<double> memory;
 ReferenceStage(std::string k,double value,double sr):kind(std::move(k)),v(value),rate(sr){
  if(kind=="delay")memory.resize(size_t(std::ceil(rate/10))+1);
  if(kind=="chorus")memory.resize(size_t(std::ceil(rate/40))+2);
  if(kind=="ambience")memory.resize(std::max<size_t>(1,std::lround(rate*.037)));
 }
 double wet(double x){
  const double level=std::exp(v*std::log(10.)/20.);
  if(kind=="gain")return x*level;
  if(kind=="lowpass"||kind=="highpass"){const double pole=std::exp(-2*std::numbers::pi*v/rate);history=pole*history+(1-pole)*x;return kind=="lowpass"?history:x-history;}
  if(kind=="saturation")return std::tanh(v*x)/std::tanh(v);
  if(kind=="limiter")return std::max(-level,std::min(level,x));
  if(kind=="compressor"||kind=="gate"){const double magnitude=std::abs(x),tau=magnitude>env?.005:.05;env+=(1-std::exp(-1/(rate*tau)))*(magnitude-env);if(kind=="gate")return env>=level?x:0.;return env>level?x*std::pow(level/env,.75):x;}
  if(kind=="tremolo")return x*(.75+.25*std::sin(2*std::numbers::pi*v*double(tick++)/rate));
  if(kind=="delay"){const size_t offset=std::max<size_t>(1,std::lround(rate*v/1000));const double echo=memory[(pos+memory.size()-offset)%memory.size()];memory[pos]=x+echo/4;pos=(pos+1)%memory.size();return (3*x+echo)/4;}
  if(kind=="ambience"){const double echo=memory[pos];memory[pos]=x+v*echo;pos=(pos+1)%memory.size();return .8*x+.2*echo;}
  if(kind=="chorus"){const double delay=rate*(.015+.005*std::sin(2*std::numbers::pi*v*double(tick++)/rate));const double read=double(pos)+memory.size()-delay;const auto i=size_t(std::floor(read));const double fraction=read-i;const double echo=memory[i%memory.size()]+fraction*(memory[(i+1)%memory.size()]-memory[i%memory.size()]);memory[pos]=x;pos=(pos+1)%memory.size();return .65*x+.35*echo;}
  throw std::invalid_argument("Unsupported reference DSP kind");
 }
 double sample(double x){const double y=wet(x);return mix==1?y:mix==0?x:x+(y-x)*mix;}
};
inline bool loopback(std::string_view device){
 if(device!=devices[0].id)return false;
 Callback cb(48000);std::array<float,512> in{},out{};
 // Compare the interleaved callback against independent per-channel scalar chains
 // constructed from the actual generated project, not a fixed fixture.
 std::array<std::vector<ReferenceStage>,2> reference;
 for(auto& chain:reference)for(const auto& p:legacyConfig()){chain.emplace_back(p.kind,p.value,48000);chain.back().mix=p.mix;}
 for(unsigned block=0;block<20;++block){
  for(unsigned i=0;i<256;++i){in[2*i]=float(.1*std::sin(2*std::numbers::pi*1000*(block*256+i)/48000.));in[2*i+1]=float(.07*std::cos(2*std::numbers::pi*1730*(block*256+i)/48000.));}
  cb.process(in.data(),out.data(),256);
  for(unsigned i=0;i<512;++i){double expected=in[i];for(auto& stage:reference[i%2])expected=stage.sample(expected);
   if(!std::isfinite(expected)||!std::isfinite(out[i])||std::abs(out[i]-float(std::clamp(expected,-1.,1.)))>1e-7)return false;
  }
 }
 return true;
}
}
