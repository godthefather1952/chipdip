#include "../src/block_chain.hpp"
#include <cstdint>
#include <fstream>
#include <iostream>
#include <iomanip>
#include <filesystem>
using namespace chipdip;
void u16(std::ostream& o,uint16_t n){for(int i=0;i<2;++i)o.put(static_cast<char>((n>>(8*i))&255));}
void u32(std::ostream& o,uint32_t n){for(int i=0;i<4;++i)o.put(static_cast<char>((n>>(8*i))&255));}
int main(int argc,char** argv){
 try{
  if(argc<4||(argc-4)%3||argc>52)throw std::runtime_error("usage: block-render output.wav hz db [kind value mix]...");
  auto parse=[](const char* arg){size_t n=0;std::string s(arg);double x=std::stod(s,&n);if(n!=s.size()||!std::isfinite(x))throw std::runtime_error("invalid number");return x;};
  const double hz=parse(argv[2]),level=parse(argv[3]);
  constexpr int sr=48000,frames=96000;constexpr uint32_t bytes=frames*4;
  if(hz<20||hz>18000||level<-60||level>-6)throw std::runtime_error("invalid tone");
  std::vector<v2::ModuleConfig> config;for(int i=4;i<argc;i+=3)config.push_back({argv[i],parse(argv[i+1]),parse(argv[i+2])});
  v2::BlockChain chain(config,2,sr);
  std::ofstream o(std::filesystem::u8path(argv[1]),std::ios::binary);if(!o)throw std::runtime_error("cannot write wave");
  o.write("RIFF",4);u32(o,36+bytes);o.write("WAVEfmt ",8);u32(o,16);u16(o,1);u16(o,2);u32(o,sr);u32(o,sr*4);u16(o,4);u16(o,16);o.write("data",4);u32(o,bytes);
  const double amp=linear(level);
  std::array<double,257> l{},r{};std::array<double*,2> channels{l.data(),r.data()};
  for(int at=0;at<frames;at+=257){const int n=std::min(257,frames-at);
   for(int j=0;j<n;++j){const int i=at+j;const double fade=std::min({1.0,i/480.0,(frames-1-i)/480.0});l[j]=r[j]=amp*fade*std::sin(2*std::numbers::pi*hz*i/sr);}
   if(!chain.process(channels,n))throw std::runtime_error("block process failed");
   for(int j=0;j<n;++j)for(double x:{l[j],r[j]}){if(!std::isfinite(x))throw std::runtime_error("nonfinite DSP");u16(o,static_cast<uint16_t>(static_cast<int16_t>(std::lround(std::clamp(x,-0.98,0.98)*32767))));}
  }
  o.close();if(!o)throw std::runtime_error("write failed");
  return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
