// CI-only independent AudioUnit host, with isolated frozen scalar oracle.
#include <AudioToolbox/AudioToolbox.h>
#include <CoreFoundation/CoreFoundation.h>
#define chipdip bc08_au_oracle
#include "legacy_dsp.hpp"
#undef chipdip
#include <array>
#include <cmath>
#include <cstring>
#include <iostream>
#include <stdexcept>
#include <vector>
namespace{
void check(bool v,const char* m){if(!v)throw std::runtime_error(m);}
void ok(OSStatus v,const char* m){if(v!=noErr){std::cerr<<m<<": "<<v<<"\n";throw std::runtime_error(m);}}
UInt32 code(const char* s){check(std::strlen(s)==4,"component code");UInt32 v=0;for(int i=0;i<4;++i)v=(v<<8)|static_cast<unsigned char>(s[i]);return v;}
struct Config{std::string kind;double initial,min,max;};
float sample(size_t frame,size_t ch){const auto t=double(frame);const double amp=frame<500?0:frame<1800?.003:frame<16000?.35:0;return float(amp*(ch?.7*std::cos(t*.17):std::sin(t*.13)));}
OSStatus input(void*,AudioUnitRenderActionFlags*,const AudioTimeStamp* time,UInt32,UInt32 n,AudioBufferList* data){
 if(!time||!(time->mFlags&kAudioTimeStampSampleTimeValid)||time->mSampleTime<0)return kAudio_ParamError;
 size_t ch=0;for(UInt32 b=0;b<data->mNumberBuffers;++b){auto& buffer=data->mBuffers[b];auto* p=static_cast<float*>(buffer.mData);if(!p||buffer.mDataByteSize<n*buffer.mNumberChannels*sizeof(float))return kAudio_ParamError;
  for(UInt32 i=0;i<n;++i)for(UInt32 c=0;c<buffer.mNumberChannels;++c)p[i*buffer.mNumberChannels+c]=sample(static_cast<size_t>(time->mSampleTime)+i,ch+c);
  ch+=buffer.mNumberChannels;
 }return noErr;
}
}
int main(int argc,char** argv){try{
 check(argc>=7&&(argc-3)%4==0,"usage: component subtype kind initial min max ...");
 std::vector<Config> cfg;for(int i=3;i<argc;i+=4)cfg.push_back({argv[i],std::stod(argv[i+1]),std::stod(argv[i+2]),std::stod(argv[i+3])});
 auto url=CFURLCreateFromFileSystemRepresentation(nullptr,reinterpret_cast<const UInt8*>(argv[1]),std::strlen(argv[1]),true);
 check(url,"component URL");auto bundle=CFBundleCreate(nullptr,url);CFRelease(url);
 check(bundle&&CFBundleLoadExecutable(bundle),"load component");
 auto factory=reinterpret_cast<AudioComponentFactoryFunction>(CFBundleGetFunctionPointerForName(bundle,CFSTR("AUWrapperFactory")));check(factory,"factory");
 AudioComponentDescription desc{kAudioUnitType_Effect,code(argv[2]),code("ChDp"),0,0};
 auto component=AudioComponentRegister(&desc,CFSTR("CHIPDIP BC09 golden fixture"),1,factory);check(component,"register exact factory");
 for(double sr:{44100.,48000.,96000.}){
  AudioUnit unit=nullptr;ok(AudioComponentInstanceNew(component,&unit),"instantiate");
  AudioStreamBasicDescription fmt{};fmt.mSampleRate=sr;fmt.mFormatID=kAudioFormatLinearPCM;fmt.mFormatFlags=kAudioFormatFlagIsFloat|kAudioFormatFlagIsPacked|kAudioFormatFlagIsNonInterleaved;fmt.mBytesPerPacket=fmt.mBytesPerFrame=4;fmt.mFramesPerPacket=1;fmt.mChannelsPerFrame=2;fmt.mBitsPerChannel=32;
  for(auto scope:{kAudioUnitScope_Input,kAudioUnitScope_Output})ok(AudioUnitSetProperty(unit,kAudioUnitProperty_StreamFormat,scope,0,&fmt,sizeof(fmt)),"stream format");
  UInt32 maxFrames=512;ok(AudioUnitSetProperty(unit,kAudioUnitProperty_MaximumFramesPerSlice,kAudioUnitScope_Global,0,&maxFrames,sizeof(maxFrames)),"max frames");
  AURenderCallbackStruct cb{input,nullptr};ok(AudioUnitSetProperty(unit,kAudioUnitProperty_SetRenderCallback,kAudioUnitScope_Input,0,&cb,sizeof(cb)),"input callback");
  ok(AudioUnitInitialize(unit),"initialize");
  std::array<std::vector<bc08_au_oracle::Stage>,2> reference;
  for(auto& chain:reference)for(const auto& q:cfg){const double n=(q.initial-q.min)/(q.max-q.min);chain.emplace_back(q.kind,std::clamp(q.min+(q.max-q.min)*n,q.min,q.max),sr);}
  size_t offset=0;double maxError=0;
  for(size_t b=0;b<120;++b){
   const UInt32 n=b%2?127:257;std::array<float,257> l{},r{};
   struct {UInt32 count;AudioBuffer buffers[2];} data{2,{{1,n*4,l.data()},{1,n*4,r.data()}}};
   AudioTimeStamp time{};time.mFlags=kAudioTimeStampSampleTimeValid;time.mSampleTime=offset;AudioUnitRenderActionFlags flags=0;
   ok(AudioUnitRender(unit,&flags,&time,0,n,reinterpret_cast<AudioBufferList*>(&data)),"render");
   for(size_t i=0;i<n;++i)for(size_t ch=0;ch<2;++ch){
    double expected=sample(offset+i,ch);for(auto& stage:reference[ch])expected=stage.process(expected);
    const double actual=ch?r[i]:l[i];const double err=std::abs(actual-float(expected));maxError=std::max(maxError,err);
    if(!std::isfinite(actual)||err>2e-6){std::cerr<<"GOLDEN_AUDIO_MISMATCH rate="<<sr<<" frame="<<offset+i<<" channel="<<ch<<" actual="<<actual<<" expected="<<expected<<" error="<<err<<"\n";return 42;}
   }
   offset+=n;
  }
  ok(AudioUnitUninitialize(unit),"uninitialize");ok(AudioComponentInstanceDispose(unit),"dispose");
  std::cout<<"PASS AUv2 golden rate="<<sr<<" max abs error="<<maxError<<"\n";
 }
 CFRelease(bundle);std::cout<<"PASS exported AUv2 golden "<<argv[2]<<"\n";return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
