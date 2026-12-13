#include "dsp.hpp"
#include "block_chain.hpp"
#include <memory>
#include <cstdint>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <iomanip>
using namespace chipdip;
using Bytes=std::vector<unsigned char>;
static uint16_t u16(const Bytes& b,size_t i){return uint16_t(b.at(i))|uint16_t(b.at(i+1))<<8;}
static uint32_t u32(const Bytes& b,size_t i){return uint32_t(u16(b,i))|uint32_t(u16(b,i+2))<<16;}
static bool tag(const Bytes& b,size_t i,const char* s){return i+4<=b.size()&&std::equal(s,s+4,b.begin()+i);}
static void put16(std::ostream& o,uint16_t v){for(int i=0;i<2;++i)o.put(static_cast<char>((v>>(8*i))&255));}
static void put32(std::ostream& o,uint32_t v){put16(o,uint16_t(v));put16(o,uint16_t(v>>16));}
struct Wave{unsigned channels=0,rate=0;size_t offset=0,length=0;};
static Wave parse(const Bytes& b){
 if(b.size()<44||!tag(b,0,"RIFF")||!tag(b,8,"WAVE")||uint64_t(u32(b,4))+8!=b.size())throw std::runtime_error("invalid RIFF");
 Wave w;bool fmt=false,data=false;
 for(size_t p=12;p<b.size();){
  if(b.size()-p<8)throw std::runtime_error("truncated chunk");
  size_t n=u32(b,p+4),start=p+8;
  if(n>b.size()-start||n+(n%2)>b.size()-start)throw std::runtime_error("invalid chunk size");
  if(tag(b,p,"fmt ")){
   if(fmt||n<16||u16(b,start)!=1||u16(b,start+14)!=16)throw std::runtime_error("PCM16 only");
   fmt=true;w.channels=u16(b,start+2);w.rate=u32(b,start+4);
   if((w.channels!=1&&w.channels!=2)||(w.rate!=44100&&w.rate!=48000&&w.rate!=96000)||u16(b,start+12)!=w.channels*2||u32(b,start+8)!=w.rate*w.channels*2)throw std::runtime_error("unsupported WAV format");
  }else if(tag(b,p,"data")){
   if(data)throw std::runtime_error("duplicate data");data=true;w.offset=start;w.length=n;
  }
  p=start+n+n%2;
 }
 if(!fmt||!data||!w.length||w.length%(w.channels*2)||w.length/(w.channels*2)>30u*w.rate)throw std::runtime_error("WAV duration or data invalid");
 return w;
}
int main(int argc,char** argv){
 try{
  const bool combined=argc>3&&std::string_view(argv[3])=="--v2-catalog-graphic";const bool graphic=argc>3&&std::string_view(argv[3])=="--v2-graphic";const bool catalog=combined||(argc>3&&std::string_view(argv[3])=="--v2-catalog");const bool reverbMode=argc>3&&std::string_view(argv[3])=="--v2-reverb";const bool feedback=argc>3&&std::string_view(argv[3])=="--v2-feedback";const bool advanced=graphic||catalog||reverbMode||feedback||(argc>3&&std::string_view(argv[3])=="--v2-advanced");const bool dyn=advanced||(argc>3&&std::string_view(argv[3])=="--v2-dynamics");const bool extended=dyn||(argc>3&&std::string_view(argv[3] )=="--v2-eq");const bool v2mode=extended||(argc>3&&std::string_view(argv[3])=="--v2");const int first=v2mode?4:3,stride=combined?20:graphic?18:catalog?13:(reverbMode||feedback)?12:advanced?11:dyn?10:extended?5:v2mode?3:2;
  if(argc<first||(argc-first)%stride||(argc-first)/stride>16)throw std::runtime_error("usage: input.wav output.wav [kind value]...");
  const auto input=std::filesystem::u8path(argv[1]),output=std::filesystem::u8path(argv[2]);
  const auto size=std::filesystem::file_size(input);if(size>12u*1024*1024)throw std::runtime_error("WAV too large");
  std::ifstream in(input,std::ios::binary);if(!in)throw std::runtime_error("cannot read WAV");
  Bytes bytes(static_cast<size_t>(size));in.read(reinterpret_cast<char*>(bytes.data()),static_cast<std::streamsize>(bytes.size()));if(!in||in.peek()!=std::char_traits<char>::eof())throw std::runtime_error("changed input");
  auto w=parse(bytes);
  std::vector<std::vector<Stage>> channels(w.channels);
  auto parseNumber=[](const char* arg){size_t end=0;std::string s=arg;const double v=std::stod(s,&end);if(end!=s.size()||!std::isfinite(v))throw std::runtime_error("invalid number");return v;};
  std::vector<chipdip::v2::ModuleConfig> cfg;for(int i=first;i<argc;i+=stride){if(v2mode){cfg.push_back({argv[i],parseNumber(argv[i+1]),parseNumber(argv[i+2]),extended?parseNumber(argv[i+3]):chipdip::v2::eqGain.initial,extended?parseNumber(argv[i+4]):chipdip::v2::eqQ.initial,dyn?parseNumber(argv[i+5]):4,dyn?parseNumber(argv[i+6]):10,dyn?parseNumber(argv[i+7]):100,dyn?parseNumber(argv[i+8]):0,dyn?parseNumber(argv[i+9]):80,advanced?parseNumber(argv[i+10]):6000,(feedback||catalog)?parseNumber(argv[i+11]):.25,catalog?parseNumber(argv[i+12]):reverbMode?parseNumber(argv[i+11]):.35});if(graphic||combined)for(size_t k=0;k<7;++k)cfg.back().graphicBands[k]=parseNumber(argv[i+(combined?13:11)+k]);}else for(auto& chain:channels)chain.emplace_back(argv[i],parseNumber(argv[i+1]),w.rate);}
  std::unique_ptr<chipdip::v2::BlockChain> block;if(v2mode)block=std::make_unique<chipdip::v2::BlockChain>(cfg,w.channels,w.rate);
  std::ofstream o(output,std::ios::binary);if(!o)throw std::runtime_error("cannot write WAV");
  o.write("RIFF",4);put32(o,36+static_cast<uint32_t>(w.length));o.write("WAVEfmt ",8);put32(o,16);put16(o,1);put16(o,w.channels);put32(o,w.rate);put32(o,w.rate*w.channels*2);put16(o,w.channels*2);put16(o,16);o.write("data",4);put32(o,static_cast<uint32_t>(w.length));
  Metrics dry,wet;size_t clips=0,samples=w.length/2;
  constexpr size_t chunk=256;std::array<double,chunk> l{},r{};std::array<double*,2> audio{l.data(),r.data()};
  for(size_t at=0;at<samples/w.channels;at+=chunk){const auto n=std::min(chunk,samples/w.channels-at);
   for(size_t i=0;i<n;++i)for(size_t c=0;c<w.channels;++c){const unsigned raw=u16(bytes,w.offset+((at+i)*w.channels+c)*2);double x=(raw>=32768?static_cast<int>(raw)-65536:static_cast<int>(raw))/32768.0;dry.push(x);audio[c][i]=x;}
   if(block){if(!block->process(std::span(audio.data(),w.channels),n))throw std::runtime_error("block WAV failed");}
   else for(size_t i=0;i<n;++i)for(size_t c=0;c<w.channels;++c)for(auto& stage:channels[c])audio[c][i]=stage.process(audio[c][i]);
   for(size_t i=0;i<n;++i)for(size_t c=0;c<w.channels;++c){const double x=audio[c][i];if(!std::isfinite(x))throw std::runtime_error("nonfinite DSP");wet.push(x);if(x>32767.0/32768||x<-1)++clips;const long quant=std::lround(std::clamp(x,-1.0,32767.0/32768)*32768);put16(o,static_cast<uint16_t>(static_cast<int16_t>(quant)));}
  }
  o.close();if(!o)throw std::runtime_error("write failed");
  std::cout<<std::setprecision(9)<<"{\"sampleRate\":"<<w.rate<<",\"channels\":"<<w.channels<<",\"frames\":"<<samples/w.channels<<",\"inputRmsDb\":"<<dry.rmsDb()<<",\"outputRmsDb\":"<<wet.rmsDb()<<",\"outputPeakDb\":"<<wet.peakDb()<<",\"clippedSamples\":"<<clips<<"}\n";
  return 0;
 }catch(const std::exception&){std::cerr<<"Invalid WAV or DSP processing request\n";return 1;}
}
