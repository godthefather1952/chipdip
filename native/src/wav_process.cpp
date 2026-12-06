#include "dsp.hpp"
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
  if(argc<3||(argc-3)%2||argc>35)throw std::runtime_error("usage: input.wav output.wav [kind value]...");
  const auto input=std::filesystem::u8path(argv[1]),output=std::filesystem::u8path(argv[2]);
  const auto size=std::filesystem::file_size(input);if(size>12u*1024*1024)throw std::runtime_error("WAV too large");
  std::ifstream in(input,std::ios::binary);if(!in)throw std::runtime_error("cannot read WAV");
  Bytes bytes(static_cast<size_t>(size));in.read(reinterpret_cast<char*>(bytes.data()),static_cast<std::streamsize>(bytes.size()));if(!in||in.peek()!=std::char_traits<char>::eof())throw std::runtime_error("changed input");
  auto w=parse(bytes);
  std::vector<std::vector<Stage>> channels(w.channels);
  for(auto& chain:channels)for(int i=3;i<argc;i+=2){size_t end=0;std::string s=argv[i+1];const double v=std::stod(s,&end);if(end!=s.size())throw std::runtime_error("invalid number");chain.emplace_back(argv[i],v,w.rate);}
  std::ofstream o(output,std::ios::binary);if(!o)throw std::runtime_error("cannot write WAV");
  o.write("RIFF",4);put32(o,36+static_cast<uint32_t>(w.length));o.write("WAVEfmt ",8);put32(o,16);put16(o,1);put16(o,w.channels);put32(o,w.rate);put32(o,w.rate*w.channels*2);put16(o,w.channels*2);put16(o,16);o.write("data",4);put32(o,static_cast<uint32_t>(w.length));
  Metrics dry,wet;size_t clips=0,samples=w.length/2;
  for(size_t i=0;i<samples;++i){
   const unsigned raw=u16(bytes,w.offset+i*2);double x=(raw>=32768?static_cast<int>(raw)-65536:static_cast<int>(raw))/32768.0;dry.push(x);
   for(auto& stage:channels[i%w.channels])x=stage.process(x);
   if(!std::isfinite(x))throw std::runtime_error("nonfinite DSP");wet.push(x);if(x>32767.0/32768||x<-1)++clips;
   const long quant=std::lround(std::clamp(x,-1.0,32767.0/32768)*32768);put16(o,static_cast<uint16_t>(static_cast<int16_t>(quant)));
  }
  o.close();if(!o)throw std::runtime_error("write failed");
  std::cout<<std::setprecision(9)<<"{\"sampleRate\":"<<w.rate<<",\"channels\":"<<w.channels<<",\"frames\":"<<samples/w.channels<<",\"inputRmsDb\":"<<dry.rmsDb()<<",\"outputRmsDb\":"<<wet.rmsDb()<<",\"outputPeakDb\":"<<wet.peakDb()<<",\"clippedSamples\":"<<clips<<"}\n";
  return 0;
 }catch(const std::exception&){std::cerr<<"Invalid WAV or DSP processing request\n";return 1;}
}
