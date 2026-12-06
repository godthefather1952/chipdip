#include "generated_project.hpp"
#include "dsp.hpp"
#include <iostream>
#include <array>
#include <cmath>
#include <vector>
#include <fstream>
#include <filesystem>
#include <cstdint>
#include <cstring>
#include <limits>
static uint32_t readLE(std::istream& in,int n){uint32_t v=0;for(int i=0;i<n;++i){int c=in.get();if(c<0)throw std::runtime_error("truncated WAV");v|=uint32_t(c)<<(8*i);}return v;}
static void writeLE(std::ostream& out,uint32_t v,int n){for(int i=0;i<n;++i)out.put(char((v>>(8*i))&255));}
static void tag(std::istream& in,const char* expected){char b[4];if(!in.read(b,4)||std::memcmp(b,expected,4))throw std::runtime_error("unsupported WAV header");}
static int wav(const char* src,const char* dst){
 namespace fs=std::filesystem;
 if(fs::exists(dst)||fs::is_symlink(dst))throw std::runtime_error("output already exists");
 std::ifstream in(src,std::ios::binary);if(!in)throw std::runtime_error("cannot open input");
 const auto length=fs::file_size(src);if(length>512ull*1024*1024||length<44)throw std::runtime_error("invalid WAV size");
 tag(in,"RIFF");auto riff=readLE(in,4);tag(in,"WAVE");if(uint64_t(riff)+8!=length)throw std::runtime_error("invalid RIFF length");
 uint32_t rate=0,channels=0,bytes=0;bool fmt=false;std::streampos data{};
 while(uint64_t(in.tellg())+8<=length){char id[4];in.read(id,4);auto n=readLE(in,4);auto start=in.tellg();if(uint64_t(start)+n+(n&1)>length)throw std::runtime_error("invalid chunk size");
 if(!std::memcmp(id,"fmt ",4)){if(fmt||n<16||readLE(in,2)!=1)throw std::runtime_error("PCM16 required");channels=readLE(in,2);rate=readLE(in,4);auto byteRate=readLE(in,4),align=readLE(in,2),bits=readLE(in,2);if((channels!=1&&channels!=2)||rate<8000||rate>192000||bits!=16||align!=channels*2||byteRate!=rate*align)throw std::runtime_error("unsupported PCM format");fmt=true;}
 else if(!std::memcmp(id,"data",4)){if(data!=std::streampos{})throw std::runtime_error("duplicate data");data=start;bytes=n;}
 in.seekg(start+std::streamoff(n+(n&1)));}
 if(!fmt||data==std::streampos{}||!bytes||bytes%(channels*2))throw std::runtime_error("missing or invalid PCM data");
 std::array<std::vector<chipdip::Stage>,2> chains;for(auto& chain:chains)for(const auto& p:generated::params)chain.emplace_back(p.kind,p.initial,rate);
 in.seekg(data);std::vector<int16_t> samples; samples.reserve(bytes/2);
 for(uint32_t i=0;i<bytes/2;++i){auto raw=readLE(in,2);double y=(raw>=32768?int(raw)-65536:int(raw))/32768.;for(auto& s:chains[i%channels])y=s.process(y);if(!std::isfinite(y))throw std::runtime_error("nonfinite output");samples.push_back(int16_t(std::lround(std::clamp(y,-1.,32767./32768.)*32768.)));}
 std::ofstream out(dst,std::ios::binary);if(!out)throw std::runtime_error("cannot create output");out.write("RIFF",4);writeLE(out,36+bytes,4);out.write("WAVEfmt ",8);writeLE(out,16,4);writeLE(out,1,2);writeLE(out,channels,2);writeLE(out,rate,4);writeLE(out,rate*channels*2,4);writeLE(out,channels*2,2);writeLE(out,16,2);out.write("data",4);writeLE(out,bytes,4);for(auto s:samples)writeLE(out,uint16_t(s),2);out.close();if(!out)throw std::runtime_error("output write failed");return 0;
}

int main(int argc,char** argv){
 if(argc==3){try{return wav(argv[1],argv[2]);}catch(const std::exception& e){std::cerr<<e.what()<<"\\n";return 1;}}
 if(argc!=2||std::string(argv[1])!="--self-test"){std::cerr<<"Usage: standalone input.wav output.wav or --self-test\n";return 2;}
 try{
 std::array<std::vector<chipdip::Stage>,2> chains;
 for(auto& chain:chains)for(const auto& p:generated::params)chain.emplace_back(p.kind,p.initial,48000);
 chipdip::Metrics input,output;
 for(int i=0;i<48000;++i){double sample=.1*std::sin(2*std::numbers::pi*1000*i/48000.);for(auto& chain:chains){double y=sample;for(auto& stage:chain)y=stage.process(y);if(!std::isfinite(y))return 1;input.push(sample);output.push(y);}}
 std::cout<<"Input RMS "<<input.rmsDb()<<" Output RMS "<<output.rmsDb()<<"\n";
 return output.n==96000?0:1;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
