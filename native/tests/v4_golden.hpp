#pragma once
#include <array>
#include <bit>
#include <cmath>
#include <cstdint>
#include <filesystem>
#include <fstream>
#include <iterator>
#include <stdexcept>
#include <string>
#include <vector>
namespace v4test {
using Bytes=std::vector<uint8_t>;
inline void require(bool v,const char* m){if(!v)throw std::runtime_error(m);}
inline Bytes read(const std::filesystem::path& p){std::ifstream f(p,std::ios::binary);require(bool(f),"open V4 fixture");Bytes b(std::istreambuf_iterator<char>(f),{});require(!b.empty()&&b.size()<1024*1024,"V4 file bound");return b;}
inline void write(const std::filesystem::path& p,const Bytes& b){std::ofstream f(p,std::ios::binary|std::ios::trunc);require(bool(f.write(reinterpret_cast<const char*>(b.data()),b.size())),"write V4 fixture");}
inline uint32_t u32(const Bytes& b,size_t at){return uint32_t(b.at(at))|uint32_t(b.at(at+1))<<8|uint32_t(b.at(at+2))<<16|uint32_t(b.at(at+3))<<24;}
inline void put32(Bytes& b,size_t at,uint32_t x){for(size_t i=0;i<4;++i)b.at(at+i)=uint8_t(x>>(8*i));}
struct Control{uint32_t id;double min,max,plain;double normalized()const{return (plain-min)/(max-min);}};
struct Fixture{
 std::filesystem::path stem;unsigned version=0;bool eq=false;double scale=0;uint32_t missing=0;std::vector<Control> controls;
 explicit Fixture(const std::filesystem::path& file):stem(file){stem.replace_extension();std::ifstream f(file);size_t n=0;require(bool(f>>version>>n>>scale>>missing>>eq)&&version>=1&&version<=4&&n>0&&n<=96&&std::isfinite(scale),"V4 fixture header");controls.resize(n);for(auto& c:controls)require(bool(f>>c.id>>c.min>>c.max>>c.plain)&&c.min<c.max&&c.plain>=c.min&&c.plain<=c.max,"V4 control fixture");}
 std::filesystem::path file(const std::string& suffix)const{auto p=stem;p+=suffix;return p;}
 void checkState(const Bytes& b,uint32_t marker,bool bypass)const{
  const auto n=controls.size()+size_t(bypass);require(b.size()==8+12*n&&u32(b,0)==(0x34000000u|marker)&&u32(b,4)==n,"V4 saved envelope");
  for(const auto& c:controls){bool found=false;for(size_t at=8;at<b.size();at+=12)if(u32(b,at)==c.id){uint64_t bits=0;for(size_t j=0;j<8;++j)bits|=uint64_t(b.at(at+4+j))<<(8*j);const double expected=marker==0x564443?c.normalized():c.plain;require(std::abs(std::bit_cast<double>(bits)-expected)<1e-8,"V4 saved value");found=true;}require(found,"V4 missing saved ID");}
 }
 Bytes malformed(Bytes b)const{
  size_t pos=0;for(size_t at=8;at<b.size();at+=12)if(u32(b,at)==missing)pos=at;require(pos>=8,"V4 mutation target");
  const auto bits=std::bit_cast<uint64_t>(.75);for(size_t j=0;j<8;++j)b[12+j]=uint8_t(bits>>(8*j));
  b.erase(b.begin()+pos,b.begin()+pos+12);put32(b,4,u32(b,4)-1);return b;
 }
};
inline constexpr size_t rate=48000,latency=48,frames=24000;
inline double sample(size_t frame,size_t channel){return (channel?.025:.05)*std::sin(2*3.14159265358979323846*1000*frame/rate+(channel?.4:0));}
// Independent bilinear analog transfer recurrence, with startup history and exact delay.
// H(p)=(p² + A*p/Q + 1)/(p² + p/(A*Q) + 1); p=(1-z^-1)/(k*(1+z^-1)).
struct Reference{
 std::array<std::vector<double>,2> signal;
 explicit Reference(const Fixture& f){
  const double A=std::pow(10.,6./40),k=std::tan(3.14159265358979323846*1000/rate),Q=2.5,d=1+k/(A*Q)+k*k;
  const double b0=(1+A*k/Q+k*k)/d,b1=2*(k*k-1)/d,b2=(1-A*k/Q+k*k)/d,a1=b1,a2=(1-k/(A*Q)+k*k)/d;
  for(size_t c=0;c<2;++c){auto& y=signal[c];y.resize(frames);double x1=0,x2=0,y1=0,y2=0;for(size_t i=0;i+latency<frames;++i){
    const double x=sample(i,c)*f.scale/(f.eq?A*A:1);const double z=f.eq?b0*x+b1*x1+b2*x2-a1*y1-a2*y2:x;
    x2=x1;x1=x;y2=y1;y1=z;y[i+latency]=z;
  }}
 }
 void verify(size_t frame,size_t channel,double actual,double tol)const{require(std::isfinite(actual)&&std::abs(actual-signal.at(channel).at(frame))<tol,"V4 migrated/roundtrip audio mismatch");}
};
}
