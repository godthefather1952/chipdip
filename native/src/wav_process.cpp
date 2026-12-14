#include "dsp.hpp"
#include "block_chain.hpp"
#include <memory>
#include <bit>
#ifndef NOMINMAX
#define NOMINMAX
#endif
#define MA_NO_DEVICE_IO
#define MA_NO_ENGINE
#define MA_NO_RESOURCE_MANAGER
#define MA_NO_NODE_GRAPH
#define MINIAUDIO_IMPLEMENTATION
#include "../vendor/miniaudio/miniaudio.h"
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
// Preserve the legacy CLI limits; expanded audition is opt-in.
static constexpr size_t legacyBytes=12u*1024*1024,importBytes=64u*1024*1024;
static constexpr unsigned importSeconds=120;
static bool supportedRate(unsigned r,bool expanded){return r==44100||r==48000||r==96000||(expanded&&(r==88200||r==176400||r==192000));}
struct Wave{unsigned channels=0,rate=0,format=1,bits=16;size_t offset=0,length=0;size_t frameBytes()const{return channels*(bits/8);}};
static Wave parse(const Bytes& b,bool expanded=false,bool source=false){
 if(b.size()<44||!tag(b,0,"RIFF")||!tag(b,8,"WAVE")||uint64_t(u32(b,4))+8!=b.size())throw std::runtime_error("invalid RIFF");
 Wave w;bool fmt=false,data=false;
 for(size_t p=12;p<b.size();){
  if(b.size()-p<8)throw std::runtime_error("truncated chunk");
  size_t n=u32(b,p+4),start=p+8;
  if(n>b.size()-start||n+(n%2)>b.size()-start)throw std::runtime_error("invalid chunk size");
  if(tag(b,p,"fmt ")){
   if(fmt||n<16)throw std::runtime_error("invalid format");
   fmt=true;w.channels=u16(b,start+2);w.rate=u32(b,start+4);w.format=u16(b,start);w.bits=u16(b,start+14);
   const bool basic=w.format==1&&w.bits==16,floating=w.format==3&&w.bits==32,integerSource=w.format==1&&(w.bits==8||w.bits==24||w.bits==32);
   if(!basic&&!(expanded&&floating)&&!(source&&integerSource))throw std::runtime_error("unsupported WAV encoding");
   if((w.channels!=1&&w.channels!=2)||!supportedRate(w.rate,expanded)||u16(b,start+12)!=w.frameBytes()||u32(b,start+8)!=w.rate*w.frameBytes())throw std::runtime_error("unsupported WAV format");
  }else if(tag(b,p,"data")){
   if(data)throw std::runtime_error("duplicate data");data=true;w.offset=start;w.length=n;
  }
  p=start+n+n%2;
 }
 if(!fmt||!data||!w.length||w.length%w.frameBytes()||w.length/w.frameBytes()>(expanded?importSeconds:30u)*w.rate)throw std::runtime_error("WAV duration or data invalid");
 return w;
}
static Bytes readBytes(const std::filesystem::path& input,size_t max){
 const auto size=std::filesystem::file_size(input);if(!size||size>max)throw std::runtime_error("audio size");
 std::ifstream in(input,std::ios::binary);if(!in)throw std::runtime_error("cannot read audio");
 Bytes bytes(static_cast<size_t>(size));in.read(reinterpret_cast<char*>(bytes.data()),static_cast<std::streamsize>(bytes.size()));if(!in||in.peek()!=std::char_traits<char>::eof())throw std::runtime_error("changed input");return bytes;
}
static void header(std::ostream& o,const Wave& w,size_t length){
 o.write("RIFF",4);put32(o,36+static_cast<uint32_t>(length));o.write("WAVEfmt ",8);put32(o,16);put16(o,w.format);put16(o,w.channels);put32(o,w.rate);put32(o,w.rate*w.frameBytes());put16(o,w.frameBytes());put16(o,w.bits);o.write("data",4);put32(o,static_cast<uint32_t>(length));
}
static int decodeImport(const std::filesystem::path& input,const std::filesystem::path& output){
 auto bytes=readBytes(input,importBytes);
 if(tag(bytes,0,"RIFF")){
  const auto w=parse(bytes,true,true);
  if(w.format==1&&w.bits==16){
   std::ofstream o(output,std::ios::binary);o.write(reinterpret_cast<const char*>(bytes.data()),static_cast<std::streamsize>(bytes.size()));o.close();if(!o)throw std::runtime_error("write failed");return 0;
  }
 }
 ma_decoder decoder{};auto config=ma_decoder_config_init(ma_format_f32,0,0);
 if(ma_decoder_init_memory(bytes.data(),bytes.size(),&config,&decoder)!=MA_SUCCESS)throw std::runtime_error("unsupported audio encoding");
 struct Guard{ma_decoder* d;~Guard(){ma_decoder_uninit(d);}} guard{&decoder};
 ma_format format{};ma_uint32 channels=0,rate=0;
 if(ma_decoder_get_data_format(&decoder,&format,&channels,&rate,nullptr,0)!=MA_SUCCESS||format!=ma_format_f32||(channels!=1&&channels!=2)||!supportedRate(rate,true))throw std::runtime_error("unsupported decoded format");
 const size_t maxFrames=std::min<size_t>(size_t(rate)*importSeconds,(importBytes-44)/(channels*sizeof(float)));
 std::vector<float> samples;std::array<float,2048*2> chunk{};
 for(;;){ma_uint64 got=0;const auto r=ma_decoder_read_pcm_frames(&decoder,chunk.data(),2048,&got);
  if(got>2048||got>maxFrames-samples.size()/channels||(r!=MA_SUCCESS&&r!=MA_AT_END))throw std::runtime_error("audio duration, size or decode failure");
  for(size_t i=0;i<got*channels;++i)if(!std::isfinite(chunk[i]))throw std::runtime_error("invalid decoded sample");
  for(size_t i=0;i<got*channels;++i)samples.push_back(std::clamp(chunk[i],-1.0f,1.0f));
  if(r==MA_AT_END||!got)break;
 }
 if(samples.empty())throw std::runtime_error("empty audio");
 Wave w;w.channels=channels;w.rate=rate;w.format=3;w.bits=32;
 std::ofstream o(output,std::ios::binary);header(o,w,samples.size()*sizeof(float));for(float v:samples)put32(o,std::bit_cast<uint32_t>(v));o.close();if(!o)throw std::runtime_error("write failed");return 0;
}
int main(int argc,char** argv){
 try{
  if(argc==4&&std::string_view(argv[1])=="--decode-import")return decodeImport(std::filesystem::u8path(argv[2]),std::filesystem::u8path(argv[3]));
  const bool expanded=argc>1&&std::string_view(argv[1])=="--playground";if(expanded){--argc;++argv;}
  const bool combined=argc>3&&std::string_view(argv[3])=="--v2-catalog-graphic";const bool graphic=argc>3&&std::string_view(argv[3])=="--v2-graphic";const bool catalog=combined||(argc>3&&std::string_view(argv[3])=="--v2-catalog");const bool reverbMode=argc>3&&std::string_view(argv[3])=="--v2-reverb";const bool feedback=argc>3&&std::string_view(argv[3])=="--v2-feedback";const bool advanced=graphic||catalog||reverbMode||feedback||(argc>3&&std::string_view(argv[3])=="--v2-advanced");const bool dyn=advanced||(argc>3&&std::string_view(argv[3])=="--v2-dynamics");const bool extended=dyn||(argc>3&&std::string_view(argv[3] )=="--v2-eq");const bool v2mode=extended||(argc>3&&std::string_view(argv[3])=="--v2");const int first=v2mode?4:3,stride=combined?20:graphic?18:catalog?13:(reverbMode||feedback)?12:advanced?11:dyn?10:extended?5:v2mode?3:2;
  if(argc<first||(argc-first)%stride||(argc-first)/stride>16)throw std::runtime_error("usage: input.wav output.wav [kind value]...");
  const auto input=std::filesystem::u8path(argv[1]),output=std::filesystem::u8path(argv[2]);
  auto bytes=readBytes(input,expanded?importBytes:legacyBytes);auto w=parse(bytes,expanded);
  std::vector<std::vector<Stage>> channels(w.channels);
  auto parseNumber=[](const char* arg){size_t end=0;std::string s=arg;const double v=std::stod(s,&end);if(end!=s.size()||!std::isfinite(v))throw std::runtime_error("invalid number");return v;};
  std::vector<chipdip::v2::ModuleConfig> cfg;for(int i=first;i<argc;i+=stride){if(v2mode){cfg.push_back({argv[i],parseNumber(argv[i+1]),parseNumber(argv[i+2]),extended?parseNumber(argv[i+3]):chipdip::v2::eqGain.initial,extended?parseNumber(argv[i+4]):chipdip::v2::eqQ.initial,dyn?parseNumber(argv[i+5]):4,dyn?parseNumber(argv[i+6]):10,dyn?parseNumber(argv[i+7]):100,dyn?parseNumber(argv[i+8]):0,dyn?parseNumber(argv[i+9]):80,advanced?parseNumber(argv[i+10]):6000,(feedback||catalog)?parseNumber(argv[i+11]):.25,catalog?parseNumber(argv[i+12]):reverbMode?parseNumber(argv[i+11]):.35});if(graphic||combined)for(size_t k=0;k<7;++k)cfg.back().graphicBands[k]=parseNumber(argv[i+(combined?13:11)+k]);}else for(auto& chain:channels)chain.emplace_back(argv[i],parseNumber(argv[i+1]),w.rate);}
  std::unique_ptr<chipdip::v2::BlockChain> block;if(v2mode)block=std::make_unique<chipdip::v2::BlockChain>(cfg,w.channels,w.rate);
  std::ofstream o(output,std::ios::binary);if(!o)throw std::runtime_error("cannot write WAV");
  header(o,w,w.length);
  Metrics dry,wet;size_t clips=0,samples=w.length/(w.bits/8);
  constexpr size_t chunk=256;std::array<double,chunk> l{},r{};std::array<double*,2> audio{l.data(),r.data()};
  for(size_t at=0;at<samples/w.channels;at+=chunk){const auto n=std::min(chunk,samples/w.channels-at);
   for(size_t i=0;i<n;++i)for(size_t c=0;c<w.channels;++c){const size_t offset=w.offset+((at+i)*w.channels+c)*(w.bits/8);double x;
    if(w.format==3){x=std::bit_cast<float>(u32(bytes,offset));if(!std::isfinite(x)||std::abs(x)>1)throw std::runtime_error("invalid float PCM");}
    else{const unsigned raw=u16(bytes,offset);x=(raw>=32768?static_cast<int>(raw)-65536:static_cast<int>(raw))/32768.0;}dry.push(x);audio[c][i]=x;}
   if(block){if(!block->process(std::span(audio.data(),w.channels),n))throw std::runtime_error("block WAV failed");}
   else for(size_t i=0;i<n;++i)for(size_t c=0;c<w.channels;++c)for(auto& stage:channels[c])audio[c][i]=stage.process(audio[c][i]);
   for(size_t i=0;i<n;++i)for(size_t c=0;c<w.channels;++c){const double x=audio[c][i];if(!std::isfinite(x))throw std::runtime_error("nonfinite DSP");wet.push(x);if(w.format==3){if(x>1||x<-1)++clips;put32(o,std::bit_cast<uint32_t>(static_cast<float>(std::clamp(x,-1.0,1.0))));}
    else{if(x>32767.0/32768||x<-1)++clips;const long quant=std::lround(std::clamp(x,-1.0,32767.0/32768)*32768);put16(o,static_cast<uint16_t>(static_cast<int16_t>(quant)));}}
  }
  o.close();if(!o)throw std::runtime_error("write failed");
  std::cout<<std::setprecision(9)<<"{\"sampleRate\":"<<w.rate<<",\"channels\":"<<w.channels<<",\"frames\":"<<samples/w.channels<<",\"inputRmsDb\":"<<dry.rmsDb()<<",\"outputRmsDb\":"<<wet.rmsDb()<<",\"outputPeakDb\":"<<wet.peakDb()<<",\"clippedSamples\":"<<clips;
  if(expanded)std::cout<<",\"latencyFrames\":"<<(block?block->latencyFrames():0);
  std::cout<<"}\n";
  return 0;
 }catch(const std::exception&){std::cerr<<"Invalid WAV or DSP processing request\n";return 1;}
}
