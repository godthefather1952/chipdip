#include "analysis.hpp"
#include "block_chain.hpp"
#include <memory>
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
  const bool combined=argc>4&&std::string_view(argv[4])=="--v2-catalog-graphic";const bool graphic=argc>4&&std::string_view(argv[4])=="--v2-graphic";const bool catalog=combined||(argc>4&&std::string_view(argv[4])=="--v2-catalog");const bool reverbMode=argc>4&&std::string_view(argv[4])=="--v2-reverb";const bool feedback=argc>4&&std::string_view(argv[4])=="--v2-feedback";const bool advanced=graphic||catalog||reverbMode||feedback||(argc>4&&std::string_view(argv[4])=="--v2-advanced");const bool dyn=advanced||(argc>4&&std::string_view(argv[4])=="--v2-dynamics");const bool extended=dyn||(argc>4&&std::string_view(argv[4] )=="--v2-eq");const bool v2mode=extended||(argc>4&&std::string_view(argv[4])=="--v2");const int first=v2mode?5:4,stride=combined?20:graphic?18:catalog?13:(reverbMode||feedback)?12:advanced?11:dyn?10:extended?5:v2mode?3:2;
  if(argc<first||(argc-first)%stride||(argc-first)/stride>16)throw std::runtime_error("usage: render output.wav hz db [kind value]...");
  auto parse=[](const char* arg){size_t n=0;std::string s(arg);double x=std::stod(s,&n);if(n!=s.size()||!std::isfinite(x))throw std::runtime_error("invalid number");return x;};
  const double hz=parse(argv[2]),level=parse(argv[3]);
  constexpr int sr=48000,frames=96000;constexpr uint32_t bytes=frames*4;
  if(hz<20||hz>18000||level<-60||level>-6)throw std::runtime_error("invalid tone");
  std::vector<Stage> stages;std::vector<chipdip::v2::ModuleConfig> configs;
  for(int i=first;i<argc;i+=stride){if(v2mode){configs.push_back({argv[i],parse(argv[i+1]),parse(argv[i+2]),extended?parse(argv[i+3]):chipdip::v2::eqGain.initial,extended?parse(argv[i+4]):chipdip::v2::eqQ.initial,dyn?parse(argv[i+5]):4,dyn?parse(argv[i+6]):10,dyn?parse(argv[i+7]):100,dyn?parse(argv[i+8]):0,dyn?parse(argv[i+9]):80,advanced?parse(argv[i+10]):6000,(feedback||catalog)?parse(argv[i+11]):.25,catalog?parse(argv[i+12]):reverbMode?parse(argv[i+11]):.35});if(graphic||combined)for(size_t k=0;k<7;++k)configs.back().graphicBands[k]=parse(argv[i+(combined?13:11)+k]);}else stages.emplace_back(argv[i],parse(argv[i+1]),sr);}
  std::unique_ptr<chipdip::v2::BlockChain> chain;if(v2mode)chain=std::make_unique<chipdip::v2::BlockChain>(configs,1,sr);
  std::ofstream o(std::filesystem::u8path(argv[1]),std::ios::binary);if(!o)throw std::runtime_error("cannot write wave");
  o.write("RIFF",4);u32(o,36+bytes);o.write("WAVEfmt ",8);u32(o,16);u16(o,1);u16(o,2);u32(o,sr);u32(o,sr*4);u16(o,4);u16(o,16);o.write("data",4);u32(o,bytes);
  Metrics input,output;size_t clipped=0;
  const double amp=linear(level);
  for(int i=0;i<frames;++i){
   const double fade=std::min({1.0,i/480.0,(frames-1-i)/480.0});
   double x=amp*fade*std::sin(2*std::numbers::pi*hz*i/sr);input.push(x);
   if(chain){std::array<double*,1> ptr{&x};if(!chain->process(ptr,1))throw std::runtime_error("block render failed");}else for(auto& s:stages)x=s.process(x);
   if(!std::isfinite(x))throw std::runtime_error("nonfinite DSP");
   output.push(x);if(std::abs(x)>0.98)++clipped;
   const auto sample=static_cast<int16_t>(std::lround(std::clamp(x,-0.98,0.98)*32767));
   u16(o,static_cast<uint16_t>(sample));u16(o,static_cast<uint16_t>(sample));
  }
  o.close();if(!o)throw std::runtime_error("write failed");
  std::cout<<std::setprecision(9)<<"{\"sampleRate\":"<<sr<<",\"frames\":"<<frames<<",\"inputRmsDb\":"<<input.rmsDb()<<",\"outputRmsDb\":"<<output.rmsDb()<<",\"outputPeakDb\":"<<output.peakDb()<<",\"previewClippedFrames\":"<<clipped;
  if(!v2mode)writeAnalysis(std::cout,stages,level);
  else{
   const bool timeVarying=std::any_of(configs.begin(),configs.end(),[](const auto& c){return chipdip::reverb::kindFor(c.kind).has_value()||c.kind=="delay"||c.kind=="feedback_delay"||c.kind=="ping_pong_delay"||c.kind=="rotary_speaker"||c.kind=="chorus"||c.kind=="tremolo"||c.kind=="ambience";});
   writeAnalysisWith(std::cout,[&](double hz,double db){chipdip::v2::BlockChain probeChain(configs,1,sr);CoherentProbe capture(hz);const double amp=linear(db),w=2*std::numbers::pi*hz/sr;std::array<double,256> buf{};std::array<double*,1> ptr{buf.data()};for(int at=0;at<2*measurementFrames;at+=256){const int n=std::min(256,2*measurementFrames-at);for(int i=0;i<n;++i)buf[i]=amp*std::sin(w*(at+i));if(!probeChain.process(ptr,n))throw std::runtime_error("block probe failed");for(int i=0;i<n;++i)capture.push(buf[i],at+i);}return capture.finish();},level,timeVarying?"builtin-fixed-window-tone-v1":"builtin-steady-tone-v1");
  }
  std::cout<<"}"<<std::endl;
  return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
