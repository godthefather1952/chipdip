// Fixed CI fixture only. Register the exported factory in-process, no installation.
#include "auv2_verify_path.hpp"
#include <AudioToolbox/AudioToolbox.h>
#include <CoreFoundation/CoreFoundation.h>
#include <array>
#include <string>
#include <cctype>
#include <cstring>
#include <regex>
static std::string baseName(std::string s){for(auto& c:s)c=char(std::tolower(static_cast<unsigned char>(c)));s=std::regex_replace(s,std::regex(R"(\s*\([^()]*\)\s*$)"),"");return std::regex_replace(s,std::regex(R"(\s+[0-9]+\s*$)"),"");}
#include <cmath>
#include <iostream>
#include <stdexcept>
static void check(bool ok,const char* msg){if(!ok)throw std::runtime_error(msg);}
static void status(OSStatus s,const char* msg){if(s!=noErr){std::cerr<<msg<<": "<<s<<"\n";throw std::runtime_error(msg);}}
static OSStatus input(void*,AudioUnitRenderActionFlags*,const AudioTimeStamp*,UInt32,UInt32 n,AudioBufferList* data){
 for(UInt32 b=0;b<data->mNumberBuffers;++b){auto* p=static_cast<float*>(data->mBuffers[b].mData);if(!p)return kAudio_ParamError;for(UInt32 i=0;i<n*data->mBuffers[b].mNumberChannels;++i)p[i]=.05f;}
 return noErr;
}
int main(int argc,char** argv){try{
 check(argc==2,"expected project parameter name");const auto expected=baseName(argv[1]);
 auto url=CFURLCreateFromFileSystemRepresentation(nullptr,reinterpret_cast<const UInt8*>(CHIPDIP_AUV2_VERIFY_PATH),sizeof(CHIPDIP_AUV2_VERIFY_PATH)-1,true);
 auto bundle=CFBundleCreate(nullptr,url);CFRelease(url);check(bundle&&CFBundleLoadExecutable(bundle),"load AU bundle");
 auto factory=reinterpret_cast<AudioComponentFactoryFunction>(CFBundleGetFunctionPointerForName(bundle,CFSTR("AUWrapperFactory")));check(factory,"factory");
 AudioComponentDescription desc{kAudioUnitType_Effect,0x41303031,0x43684470,0,0};
 auto component=AudioComponentRegister(&desc,CFSTR("CHIPDIP fixed fixture"),1,factory);check(component,"register AU");
 AudioUnit unit=nullptr;status(AudioComponentInstanceNew(component,&unit),"instantiate AU");
 AudioStreamBasicDescription fmt{};fmt.mSampleRate=48000;fmt.mFormatID=kAudioFormatLinearPCM;fmt.mFormatFlags=kAudioFormatFlagIsFloat|kAudioFormatFlagIsPacked|kAudioFormatFlagIsNonInterleaved;fmt.mBytesPerPacket=fmt.mBytesPerFrame=4;fmt.mFramesPerPacket=1;fmt.mChannelsPerFrame=2;fmt.mBitsPerChannel=32;
 for(auto scope:{kAudioUnitScope_Input,kAudioUnitScope_Output})status(AudioUnitSetProperty(unit,kAudioUnitProperty_StreamFormat,scope,0,&fmt,sizeof(fmt)),"stream format");
 AURenderCallbackStruct cb{input,nullptr};status(AudioUnitSetProperty(unit,kAudioUnitProperty_SetRenderCallback,kAudioUnitScope_Input,0,&cb,sizeof(cb)),"input callback");
 status(AudioUnitInitialize(unit),"initialize");
 UInt32 bytes=0;status(AudioUnitGetPropertyInfo(unit,kAudioUnitProperty_ParameterList,kAudioUnitScope_Global,0,&bytes,nullptr),"parameter list size");
 check(bytes>0&&bytes<=4096,"parameter count");std::array<AudioUnitParameterID,1024> ids{};status(AudioUnitGetProperty(unit,kAudioUnitProperty_ParameterList,kAudioUnitScope_Global,0,ids.data(),&bytes),"parameter list");
 AudioUnitParameterID gain=0;bool found=false;float gainMin=0,gainMax=0;AudioUnitParameterInfo info{};
 for(unsigned i=0;i<bytes/sizeof(ids[0]);++i){UInt32 size=sizeof(info);status(AudioUnitGetProperty(unit,kAudioUnitProperty_ParameterInfo,kAudioUnitScope_Global,ids[i],&info,&size),"parameter info");std::cout<<"AU parameter "<<ids[i]<<" name="<<info.name<<" min="<<info.minValue<<" max="<<info.maxValue<<" default="<<info.defaultValue<<" unit="<<info.unit<<"\n";std::string name(info.name,strnlen(info.name,sizeof(info.name)));if(info.cfNameString){char buf[256]{};if(CFStringGetCString(info.cfNameString,buf,sizeof(buf),kCFStringEncodingUTF8))name=buf;}for(auto& c:name)c=char(std::tolower(static_cast<unsigned char>(c)));std::cout<<"AU resolved name: "<<name<<'\n';if(baseName(name)==expected){check(!found,"ambiguous gain parameter");gain=ids[i];found=true;gainMin=info.minValue;gainMax=info.maxValue;}if((info.flags&kAudioUnitParameterFlag_CFNameRelease)&&info.cfNameString)CFRelease(info.cfNameString);}
 check(found,"gain parameter");
 double time=0;auto render=[&](float value){status(AudioUnitSetParameter(unit,gain,kAudioUnitScope_Global,0,value,0),"set gain");double sum=0;for(int block=0;block<32;++block){std::array<float,128> l{},r{};struct {UInt32 count;AudioBuffer buffers[2];} data{2,{{1,sizeof(l),l.data()},{1,sizeof(r),r.data()}}};AudioTimeStamp ts{};ts.mFlags=kAudioTimeStampSampleTimeValid;ts.mSampleTime=time;time+=128;AudioUnitRenderActionFlags flags=0;status(AudioUnitRender(unit,&flags,&ts,0,128,reinterpret_cast<AudioBufferList*>(&data)),"render");if(block==31)for(float v:l)sum+=v*v;}return std::sqrt(sum/128);};
 check((std::abs(gainMin+36)<.01&&std::abs(gainMax-12)<.01)||(std::abs(gainMin)<.01&&std::abs(gainMax-1)<.01),"gain range must be physical dB or normalized");double before=render(gainMin+(gainMax-gainMin)*.625f),after=render(gainMax),db=20*std::log10(after/before);std::cout<<"AU RMS "<<before<<" -> "<<after<<"; measured "<<db<<" dB\n";check(std::isfinite(db)&&std::abs(db-18)<.05,"18 dB gain change");
 status(AudioUnitUninitialize(unit),"uninitialize");status(AudioComponentInstanceDispose(unit),"dispose");return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
