#ifdef _WIN32
#ifndef NOMINMAX
#define NOMINMAX
#endif
#endif
#include "generated_project.hpp"
#include "dsp.hpp"
#include "standalone_audio.hpp"
#ifdef CHIPDIP_PHYSICAL_AUDIO
#include "standalone_device.hpp"
#include "standalone_session.hpp"
#ifdef CHIPDIP_STANDALONE_X11
#include "standalone_window_x11.hpp"
#endif
#ifdef CHIPDIP_STANDALONE_WIN32
#include "standalone_window_win32.hpp"
#endif
#endif
#include <iostream>
#include <array>
#include <cmath>
#include <vector>
#include <fstream>
#include <filesystem>
#include <cstdint>
#include <cstring>
#include <limits>
#include <bit>
static uint32_t readLE(std::istream& in,int n){uint32_t v=0;for(int i=0;i<n;++i){int c=in.get();if(c<0)throw std::runtime_error("truncated WAV");v|=uint32_t(c)<<(8*i);}return v;}
static void writeLE(std::ostream& out,uint32_t v,int n){for(int i=0;i<n;++i)out.put(char((v>>(8*i))&255));}
static void tag(std::istream& in,const char* expected){char b[4];if(!in.read(b,4)||std::memcmp(b,expected,4))throw std::runtime_error("unsupported WAV header");}
// Native standalone portable state file, explicit CLI save/load. V1 saved
// project JSON remains supported by re-export; no prior standalone disk preset ABI.
static standalone::Values readState(const char* file){
 std::ifstream in(file,std::ios::binary);if(!in)throw std::runtime_error("cannot open state");
 const auto magic=readLE(in,4),count=readLE(in,4);const bool legacy=magic==0x31534443;
 constexpr size_t N=generated::params.size();
 if((!legacy&&(!generated::schemaV2||magic!=0x32534443))||count>1024)throw std::runtime_error("invalid state header");
 auto v=standalone::defaults();std::array<bool,N> seen{};std::array<uint32_t,1024> ids{};
 for(size_t i=0;i<N;++i)if(generated::params[i].mix)v[i]=1;
 for(size_t j=0;j<count;++j){
  const auto id=readLE(in,4);uint64_t bits=readLE(in,4);bits|=uint64_t(readLE(in,4))<<32;
  size_t i=0;while(i<N&&generated::params[i].id!=id)++i;
  const auto x=std::bit_cast<double>(bits);if(id==0xffffffffu||!std::isfinite(x)||std::find(ids.begin(),ids.begin()+j,id)!=ids.begin()+j)throw std::runtime_error("invalid or duplicate state record");ids[j]=id;
  if(i==N)continue;if((legacy&&generated::params[i].mix)||x<generated::params[i].min||x>generated::params[i].max)throw std::runtime_error("invalid state value");
  seen[i]=true;v[i]=x;
 }
 for(size_t i=0;i<N;++i)if(!seen[i]&&(!legacy||!generated::params[i].mix))throw std::runtime_error("missing state parameter");
 if(in.peek()!=EOF)throw std::runtime_error("trailing state data");return v;
}
static void saveState(const char* file,const standalone::Values& values){
 namespace fs=std::filesystem;if(fs::exists(file)||fs::is_symlink(file))throw std::runtime_error("state already exists");
 std::ofstream out(file,std::ios::binary);if(!out)throw std::runtime_error("cannot create state");
 writeLE(out,generated::schemaV2?0x32534443:0x31534443,4);writeLE(out,static_cast<uint32_t>(values.size()),4);
 for(size_t i=0;i<values.size();++i){writeLE(out,generated::params[i].id,4);const auto bits=std::bit_cast<uint64_t>(values[i]);writeLE(out,uint32_t(bits),4);writeLE(out,uint32_t(bits>>32),4);}
 out.close();if(!out)throw std::runtime_error("state write failed");
}
static int wav(const char* src,const char* dst,const standalone::Values& values=standalone::defaults()){
 namespace fs=std::filesystem;
 if(fs::exists(dst)||fs::is_symlink(dst))throw std::runtime_error("output already exists");
 std::ifstream in(src,std::ios::binary);if(!in)throw std::runtime_error("cannot open input");
 const auto length=fs::file_size(src);if(length>512ull*1024*1024||length<44)throw std::runtime_error("invalid WAV size");
 tag(in,"RIFF");auto riff=readLE(in,4);tag(in,"WAVE");if(uint64_t(riff)+8!=length)throw std::runtime_error("invalid RIFF length");
 uint32_t rate=0,channels=0,bytes=0,format=0,bits=0,width=0;bool fmt=false;std::streampos data{};
 while(uint64_t(in.tellg())+8<=length){char id[4];in.read(id,4);auto n=readLE(in,4);auto start=in.tellg();if(uint64_t(start)+n+(n&1)>length)throw std::runtime_error("invalid chunk size");
 if(!std::memcmp(id,"fmt ",4)){if(fmt||n<16)throw std::runtime_error("invalid format");format=readLE(in,2);channels=readLE(in,2);rate=readLE(in,4);auto byteRate=readLE(in,4),align=readLE(in,2);bits=readLE(in,2);width=bits/8;if((channels!=1&&channels!=2)||rate<8000||rate>192000||!((format==1&&(bits==16||bits==24))||(format==3&&bits==32))||align!=channels*width||byteRate!=rate*align)throw std::runtime_error("unsupported PCM format");fmt=true;}
 else if(!std::memcmp(id,"data",4)){if(data!=std::streampos{})throw std::runtime_error("duplicate data");data=start;bytes=n;}
 in.seekg(start+std::streamoff(n+(n&1)));}
 if(!fmt||data==std::streampos{}||!bytes||bytes%(channels*width))throw std::runtime_error("missing or invalid PCM data");
 chipdip::v2::BlockChain chain(standalone::configFrom(values),channels,rate);
 in.seekg(data);std::vector<uint32_t> samples;samples.reserve(bytes/width);
 constexpr unsigned block=257;std::array<double,block> l{},r{};std::array<double*,2> audio{l.data(),r.data()};
 const double scale=bits==24?8388608.:32768.;
 const uint32_t frames=bytes/(channels*width);
 for(uint32_t at=0;at<frames;){
  const auto n=std::min<uint32_t>(block,frames-at);
  for(uint32_t i=0;i<n;++i)for(uint32_t c=0;c<channels;++c){const auto raw=readLE(in,width);const double x=format==3?double(std::bit_cast<float>(raw)):(raw>=scale?double(raw)-2*scale:double(raw))/scale;audio[c][i]=x;}
  if(!chain.process(std::span(audio.data(),channels),n))throw std::runtime_error("invalid WAV input or block");
  for(uint32_t i=0;i<n;++i)for(uint32_t c=0;c<channels;++c){const double y=audio[c][i];if(!std::isfinite(y))throw std::runtime_error("nonfinite output");if(format==3){float v=static_cast<float>(y);if(!std::isfinite(v))throw std::runtime_error("float overflow");samples.push_back(std::bit_cast<uint32_t>(v));}else samples.push_back(uint32_t(int32_t(std::lround(std::clamp(y,-1.,1.-1./scale)*scale))));}
  at+=n;
 }
 std::ofstream out(dst,std::ios::binary);if(!out)throw std::runtime_error("cannot create output");out.write("RIFF",4);writeLE(out,36+bytes+(bytes&1),4);out.write("WAVEfmt ",8);writeLE(out,16,4);writeLE(out,format,2);writeLE(out,channels,2);writeLE(out,rate,4);writeLE(out,rate*channels*width,4);writeLE(out,channels*width,2);writeLE(out,bits,2);out.write("data",4);writeLE(out,bytes,4);for(auto s:samples)writeLE(out,s,width);if(bytes&1)out.put(0);out.close();if(!out)throw std::runtime_error("output write failed");return 0;
}

#ifdef CHIPDIP_STANDALONE_COCOA
namespace standalone {int windowCocoa(bool test);}
#endif
int main(int argc,char** argv){
 try{
  if(argc==3&&std::string_view(argv[1])=="--save-state"){saveState(argv[2],standalone::defaults());return 0;}
  if(argc==4&&std::string_view(argv[1])=="--migrate-state"){saveState(argv[3],readState(argv[2]));return 0;}
  if(argc==6&&std::string_view(argv[1])=="--edit-state"){
   auto v=readState(argv[2]);const auto id=std::stoul(argv[4]);size_t i=0;while(i<v.size()&&generated::params[i].id!=id)++i;
   size_t end=0;const double x=std::stod(argv[5],&end);if(i==v.size()||end!=std::strlen(argv[5])||!std::isfinite(x)||x<generated::params[i].min||x>generated::params[i].max)throw std::runtime_error("invalid state edit");v[i]=x;saveState(argv[3],v);return 0;
  }
  if(argc==5&&std::string_view(argv[1])=="--render-state")return wav(argv[3],argv[4],readState(argv[2]));
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}

#ifdef CHIPDIP_STANDALONE_COCOA
 if(argc==1||(argc==2&&std::string_view(argv[1])=="--gui"))return standalone::windowCocoa(false);
 if(argc==2&&std::string_view(argv[1])=="--gui-test")return standalone::windowCocoa(true);
#endif
#ifdef CHIPDIP_STANDALONE_WIN32
 if(argc==1||(argc==2&&std::string_view(argv[1])=="--gui"))return standalone::windowWin32(false);
 if(argc==2&&std::string_view(argv[1])=="--gui-test")return standalone::windowWin32(true);
#endif
#ifdef CHIPDIP_STANDALONE_X11
 if(argc==1||(argc==2&&std::string_view(argv[1])=="--gui"))return standalone::windowX11(false);
 if(argc==2&&std::string_view(argv[1])=="--gui-test")return standalone::windowX11(true);
#endif
#ifdef CHIPDIP_PHYSICAL_AUDIO
 if(argc==2&&std::string_view(argv[1])=="--session-test"){if(!standalone::sessionTest())return 1;std::cout<<"PASS persistent session, device selection, meters and restart\n";return 0;}
 if(argc==2&&std::string_view(argv[1])=="--physical-devices")return standalone::physicalDevices();
 if(argc==5&&std::string_view(argv[1])=="--stream"){try{int c=std::stoi(argv[2]),p=std::stoi(argv[3]),s=std::stoi(argv[4]);if(s<1||s>60)return 2;return standalone::physicalDevices(c,p,unsigned(s));}catch(...){return 2;}}
#endif
 if(argc==2&&std::string_view(argv[1])=="--list-devices"){for(auto d:standalone::devices)std::cout<<d.id<<"\\n";return 0;}
 if(argc==3&&std::string_view(argv[1])=="--loopback-test"){try{if(!standalone::loopback(argv[2]))return 1;std::cout<<"PASS null-loopback callback reference\\n";return 0;}catch(...){return 1;}}
 if(argc==3){try{return wav(argv[1],argv[2]);}catch(const std::exception& e){std::cerr<<e.what()<<"\\n";return 1;}}
 if(argc!=2||std::string(argv[1])!="--self-test"){std::cerr<<"Usage: standalone input.wav output.wav or --self-test\n";return 2;}
 try{
 chipdip::v2::BlockChain chain(standalone::legacyConfig(),2,48000);
 chipdip::Metrics input,output;
 std::array<double,257> l{},r{};std::array<double*,2> audio{l.data(),r.data()};
 for(int at=0;at<48000;at+=257){const int n=std::min(257,48000-at);
  for(int j=0;j<n;++j){const double sample=.1*std::sin(2*std::numbers::pi*1000*(at+j)/48000.);l[j]=r[j]=sample;input.push(sample);input.push(sample);}
  if(!chain.process(audio,n))return 1;
  for(int j=0;j<n;++j){if(!std::isfinite(l[j])||!std::isfinite(r[j]))return 1;output.push(l[j]);output.push(r[j]);}
 }
 std::cout<<"Input RMS "<<input.rmsDb()<<" Output RMS "<<output.rmsDb()<<"\n";
 return output.n==96000?0:1;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
