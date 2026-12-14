#pragma once
#include "standalone_device.hpp"
#include <atomic>
#include <memory>
#include <string>
#include <utility>
#include <cstdlib>
#include <chrono>
namespace standalone {
class Session {
 struct State {
  Callback dsp;
  explicit State(const Values& values):dsp(48000,values){}
  std::array<std::atomic<float>,4> peaks{},rms{};
  void process(const float* in,float* out,unsigned n) noexcept {
   dsp.process(in,out,n);
   float p[4]{};double squares[4]{};
   for(unsigned i=0;i<n;++i)for(unsigned c=0;c<2;++c){
    const float x=in&&std::isfinite(in[2*i+c])?in[2*i+c]:0.f;
    const float y=std::isfinite(out[2*i+c])?out[2*i+c]:0.f;
    p[c]=std::max(p[c],std::abs(x));p[2+c]=std::max(p[2+c],std::abs(y));
    squares[c]+=double(x)*x;squares[2+c]+=double(y)*y;
   }
   // Four lock-free atomic stores per metric per audio block; no UI, heap or IO.
   for(unsigned i=0;i<4;++i){peaks[i].store(p[i],std::memory_order_relaxed);rms[i].store(n?float(std::sqrt(squares[i]/n)):0.f,std::memory_order_relaxed);}
  }
 };
 static_assert(std::atomic<float>::is_always_lock_free);
 ma_context context{};ma_device device{};
 bool contextReady=false,deviceReady=false,active=false,synthetic=false;
 std::unique_ptr<State> state;
 std::array<double,generated::params.size()> desired=[](){std::array<double,generated::params.size()> a{};for(unsigned i=0;i<a.size();++i)a[i]=generated::params[i].initial;return a;}();
 struct Entry{ma_device_id id;std::string name;};
 std::vector<Entry> inputs,outputs;
 static void callback(ma_device* d,void* out,const void* in,ma_uint32 n){
  static_cast<State*>(d->pUserData)->process(static_cast<const float*>(in),static_cast<float*>(out),n);
 }
public:
 Session()=default;
 Session(const Session&)=delete;Session& operator=(const Session&)=delete;
 ~Session(){stop();if(contextReady)ma_context_uninit(&context);}
 bool enumerate(){
  if(active)return false;
  inputs.clear();outputs.clear();
  if(!contextReady){if(ma_context_init(nullptr,0,nullptr,&context)!=MA_SUCCESS)return false;contextReady=true;}
  ma_device_info *p=nullptr,*c=nullptr;ma_uint32 np=0,nc=0;
  if(ma_context_get_devices(&context,&p,&np,&c,&nc)!=MA_SUCCESS)return false;
  for(unsigned i=0;i<nc;++i)inputs.push_back({c[i].id,c[i].name});
  for(unsigned i=0;i<np;++i)outputs.push_back({p[i].id,p[i].name});
  return true;
 }
 std::vector<std::string> names(bool capture)const{
  std::vector<std::string> result{"null-loopback"};
  for(const auto& e:capture?inputs:outputs)result.push_back(e.name);
  return result;
 }
 bool start(unsigned input,unsigned output){
  if(active||input>inputs.size()||output>outputs.size()||((input==0)!=(output==0)))return false;
  state=std::make_unique<State>(desired);synthetic=input==0;
  if(synthetic){active=true;return true;}
  if(!contextReady){state.reset();return false;}
  auto cfg=ma_device_config_init(ma_device_type_duplex);
  cfg.capture.pDeviceID=&inputs[input-1].id;cfg.playback.pDeviceID=&outputs[output-1].id;
  cfg.capture.format=cfg.playback.format=ma_format_f32;
  cfg.capture.channels=cfg.playback.channels=2;cfg.sampleRate=48000;
  cfg.dataCallback=callback;cfg.pUserData=state.get();
  if(ma_device_init(&context,&cfg,&device)!=MA_SUCCESS){state.reset();return false;}
  deviceReady=true;
  if(ma_device_start(&device)!=MA_SUCCESS){stop();return false;}
  active=true;return true;
 }
 void stop() noexcept{
  if(deviceReady){ma_device_uninit(&device);deviceReady=false;}
  active=false;synthetic=false;state.reset();
 }
 double read(unsigned i)const noexcept{return desired[i];}
 void set(unsigned i,double v)noexcept{if(i>=desired.size()||!std::isfinite(v)||v<generated::params[i].min||v>generated::params[i].max)return;desired[i]=v;if(state)state->dsp.set(i,v);}
 // Session file IO is UI-thread only, with audio stopped. Validate before applying.
 bool loadSnapshot(const std::filesystem::path& file) noexcept {
  if(active)return false;try{auto next=readState(file);desired=next;return true;}catch(...){return false;}
 }
 bool saveSnapshot(const std::filesystem::path& file)const noexcept {
  if(active)return false;try{
   namespace fs=std::filesystem;
   if(fs::is_symlink(file)||(fs::exists(file)&&!fs::is_regular_file(file)))return false;
   const auto temp=file.parent_path()/("snapshot-"+std::to_string(std::chrono::steady_clock::now().time_since_epoch().count())+".tmp");
   try{saveState(temp,desired);fs::rename(temp,file);}catch(...){std::error_code ec;fs::remove(temp,ec);return false;}return true;
  }catch(...){return false;}
 }
 size_t latencyFrames()const noexcept{return state?state->dsp.latencyFrames():0;}
 double latencySeconds()const noexcept{return double(latencyFrames())/48000.;}
 bool running()const noexcept{return active;}
 bool tick(const float* in,float* out,unsigned n) noexcept{
  if(!active||!synthetic||!out)return false;
  state->process(in,out,n);return true;
 }
 std::array<float,4> meters()const noexcept{
  std::array<float,4> p{};if(state)for(unsigned i=0;i<4;++i)p[i]=state->peaks[i].load(std::memory_order_relaxed);return p;
 }
 std::array<float,4> rmsMeters()const noexcept{
  std::array<float,4> p{};if(state)for(unsigned i=0;i<4;++i)p[i]=state->rms[i].load(std::memory_order_relaxed);return p;
 }
};
// A single explicit per-plugin quick-save slot. Test slots are temporary and isolated.
class SnapshotSlot {
 std::filesystem::path directory,file;bool temporary=false;
public:
 explicit SnapshotSlot(bool test=false){try{
  namespace fs=std::filesystem;
  if(test){directory=fs::temp_directory_path()/("chipdip-gui-state-"+std::to_string(std::chrono::steady_clock::now().time_since_epoch().count()));if(!fs::create_directory(directory)){directory.clear();return;}temporary=true;}
  else{
#ifdef _WIN32
   const auto* home=std::getenv("LOCALAPPDATA");
#else
   const auto* home=std::getenv("HOME");
#endif
   if(!home||!*home)return;
   directory=fs::u8path(home)/"CHIPDIP-Sessions"/generated::identity;
   fs::create_directories(directory);
  }
  file=directory/"session.state";
 }catch(...){file.clear();}}
 ~SnapshotSlot(){if(temporary){std::error_code ec;std::filesystem::remove_all(directory,ec);}}
 std::string save(Session& session)const{return !file.empty()&&session.saveSnapshot(file)?"Session saved":"Stop audio / save failed";}
 std::string load(Session& session)const{return !file.empty()&&session.loadSnapshot(file)?"Session loaded":"Stop audio / load failed";}
};
inline bool sessionTest(){
 Session s;std::array<float,512> in{},out{};
 if(s.names(true).at(0)!="null-loopback"||s.start(0,1)||!s.start(0,0)||s.start(0,0))return false;
 for(unsigned i=0;i<256;++i){in[2*i]=.1f;in[2*i+1]=-.2f;}
 for(int i=0;i<20;++i)if(!s.tick(in.data(),out.data(),256))return false;
 auto m=s.meters();if(std::abs(m[0]-.1f)>1e-6||std::abs(m[1]-.2f)>1e-6||std::abs(m[2]-.1f*chipdip::linear(-6))>1e-5||std::abs(m[3]-.2f*chipdip::linear(-6))>1e-5)return false;
 const auto rms=s.rmsMeters();for(unsigned i=0;i<4;++i)if(std::abs(rms[i]-m[i])>1e-5)return false;
 // Independent alternating zero/constant oracle: RMS differs from sample peak.
 for(unsigned i=0;i<256;++i){in[2*i]=i%2?.2f:0.f;in[2*i+1]=0.f;}
 if(!s.tick(in.data(),out.data(),256))return false;
 if(std::abs(s.rmsMeters()[0]-.2/std::sqrt(2.))>1e-6||s.rmsMeters()[1]!=0.f||std::abs(s.meters()[0]-.2f)>1e-6)return false;
 s.stop();if(s.running()||s.tick(in.data(),out.data(),256)||s.meters()!=std::array<float,4>{}||s.rmsMeters()!=std::array<float,4>{})return false;
 if(!s.start(0,0))return false;s.stop();return true;
}
}
