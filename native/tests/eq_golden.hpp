#pragma once
// Independent steady-state analog bell transfer function, never production coefficients.
#include <array>
#include <bit>
#include <cmath>
#include <cstdint>
#include <filesystem>
#include <fstream>
#include <iterator>
#include <stdexcept>
#include <vector>
namespace eqtest {
constexpr double pi=3.14159265358979323846,rate=48000,frequency=1000,mix=.65,gain=12,q=3,defaultQ=.7071067811865476;
inline double signal(size_t i,double hz){return .08*std::cos(2*pi*hz*i/rate);}
inline double expected(size_t i,double hz,bool neutral){
 if(neutral)return signal(i,hz);
 const double A=std::pow(10.,gain/40.),t=std::tan(pi*hz/rate)/std::tan(pi*frequency/rate);
 const double nr=1-t*t,ni=A*t/q,dr=nr,di=t/(A*q),den=dr*dr+di*di;
 const double re=1-mix+mix*(nr*dr+ni*di)/den,im=mix*(ni*dr-nr*di)/den,w=2*pi*hz*i/rate;
 return .08*(re*std::cos(w)-im*std::sin(w));
}
inline void require(bool ok,const char* msg){if(!ok)throw std::runtime_error(msg);}
inline void put(std::vector<uint8_t>& b,uint64_t v,unsigned n){for(unsigned i=0;i<n;++i)b.push_back(static_cast<uint8_t>(v>>(8*i)));}
inline void record(std::vector<uint8_t>& b,uint32_t id,double value){put(b,id,4);put(b,std::bit_cast<uint64_t>(value),8);}
inline std::vector<uint8_t> legacy(uint32_t magic,const std::array<uint32_t,4>& ids,bool normalized){
 std::vector<uint8_t> b;put(b,magic,4);put(b,normalized?3:2,4);record(b,ids[0],normalized?(frequency-40)/(18000-40):frequency);record(b,ids[1],mix);if(normalized)record(b,0x7fffffffu,0);return b;
}
inline void write(const std::filesystem::path& p,const std::vector<uint8_t>& b){std::ofstream f(p,std::ios::binary|std::ios::trunc);require(bool(f.write(reinterpret_cast<const char*>(b.data()),b.size())),"write state fixture");}
inline std::vector<uint8_t> read(const std::filesystem::path& p){std::ifstream f(p,std::ios::binary);require(bool(f),"read state fixture");return std::vector<uint8_t>(std::istreambuf_iterator<char>(f),std::istreambuf_iterator<char>());}
inline std::array<uint32_t,4> parseIds(char** argv){return {static_cast<uint32_t>(std::stoul(argv[0])),static_cast<uint32_t>(std::stoul(argv[1])),static_cast<uint32_t>(std::stoul(argv[2])),static_cast<uint32_t>(std::stoul(argv[3]))};}
}
