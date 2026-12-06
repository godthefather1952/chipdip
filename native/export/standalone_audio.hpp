#pragma once
#include "generated_project.hpp"
#include "dsp.hpp"
#include <array>
#include <vector>
#include <string_view>
namespace standalone {
struct Device {std::string_view id;unsigned channels;};
inline constexpr std::array<Device,1> devices{{{"null-loopback",2}}};
class Callback {
 std::array<std::vector<chipdip::Stage>,2> chains;
public:
 explicit Callback(double rate){for(auto& c:chains)for(const auto& p:generated::params)c.emplace_back(p.kind,p.initial,rate);}
 void process(const float* input,float* output,unsigned frames) noexcept {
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
