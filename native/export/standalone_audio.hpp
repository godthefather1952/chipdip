#pragma once
#include "generated_project.hpp"
#include "dsp.hpp"
#include <array>
#include <atomic>
#include <vector>
#include <string_view>
namespace standalone {
struct Device {std::string_view id;unsigned channels;};
inline constexpr std::array<Device,1> devices{{{"null-loopback",2}}};
class Callback {
 std::array<std::vector<chipdip::Stage>,2> chains;
 std::array<std::atomic<double>,generated::params.size()> values{};
 static_assert(std::atomic<double>::is_always_lock_free);
public:
 double read(unsigned i)const noexcept{return values[i].load(std::memory_order_relaxed);}
 void set(unsigned i,double v)noexcept{if(i<values.size()&&std::isfinite(v)&&v>=generated::params[i].min&&v<=generated::params[i].max)values[i].store(v,std::memory_order_relaxed);}
 explicit Callback(double rate){for(unsigned i=0;i<values.size();++i)values[i].store(generated::params[i].initial);for(auto& c:chains)for(const auto& p:generated::params)c.emplace_back(p.kind,p.initial,rate);}
 void process(const float* input,float* output,unsigned frames) noexcept {
  for(auto& c:chains)for(unsigned j=0;j<values.size();++j){auto v=read(j);if(c[j].value!=v)c[j].setRealtimeValue(v);}
  for(unsigned i=0;i<frames;++i)for(unsigned c=0;c<2;++c){double y=input?input[2*i+c]:0;for(auto& s:chains[c])y=s.process(y);output[2*i+c]=std::isfinite(y)?float(std::clamp(y,-1.,1.)):0.f;}
 }
};
inline bool loopback(std::string_view device){
 if(device!=devices[0].id)return false;
 Callback cb(48000);std::array<float,512> in{},out{};
 std::array<double,2> state{};const double a=1-std::exp(-2*std::numbers::pi*3000/48000);
 for(unsigned block=0;block<20;++block){for(unsigned i=0;i<256;++i){in[2*i]=float(.1*std::sin(2*std::numbers::pi*1000*(block*256+i)/48000.));in[2*i+1]=-in[2*i];}
 cb.process(in.data(),out.data(),256);
 for(unsigned i=0;i<512;++i){unsigned c=i%2;state[c]+=a*(in[i]*chipdip::linear(-6)-state[c]);if(std::abs(out[i]-state[c])>1e-7)return false;}}
 return true;
}
}
