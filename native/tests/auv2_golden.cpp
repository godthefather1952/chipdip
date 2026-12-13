// CI-only independent AudioUnit host, with isolated frozen scalar oracle.
#include <AudioToolbox/AudioToolbox.h>
#include <CoreFoundation/CoreFoundation.h>
#define chipdip bc08_au_oracle
#include "legacy_dsp.hpp"
#undef chipdip
#include "eq_golden.hpp"
#include "batch1_vectors.hpp"
#include "v4_golden.hpp"
#include <array>
#include <cmath>
#include <cstring>
#include <iostream>
#include <filesystem>
#include <fstream>
#include <iterator>
#include <limits>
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

void stateTest(AudioComponent component,const std::string& mode,const std::filesystem::path& dir,AudioUnitParameterID valueId,AudioUnitParameterID mixId){
 const bool legacy=mode=="save-v1";
 AudioUnit unit=nullptr;ok(AudioComponentInstanceNew(component,&unit),"instantiate");
 AudioStreamBasicDescription fmt{};fmt.mSampleRate=48000;fmt.mFormatID=kAudioFormatLinearPCM;fmt.mFormatFlags=kAudioFormatFlagIsFloat|kAudioFormatFlagIsPacked|kAudioFormatFlagIsNonInterleaved;fmt.mBytesPerPacket=fmt.mBytesPerFrame=4;fmt.mFramesPerPacket=1;fmt.mChannelsPerFrame=2;fmt.mBitsPerChannel=32;
 for(auto scope:{kAudioUnitScope_Input,kAudioUnitScope_Output})ok(AudioUnitSetProperty(unit,kAudioUnitProperty_StreamFormat,scope,0,&fmt,sizeof(fmt)),"stream format");
 AURenderCallbackStruct cb{input,nullptr};ok(AudioUnitSetProperty(unit,kAudioUnitProperty_SetRenderCallback,kAudioUnitScope_Input,0,&cb,sizeof(cb)),"input callback");
 auto save=[&](const char* file){CFPropertyListRef state=nullptr;UInt32 n=sizeof(state);ok(AudioUnitGetProperty(unit,kAudioUnitProperty_ClassInfo,kAudioUnitScope_Global,0,&state,&n),"get class info");check(state,"class info");CFDataRef bytes=CFPropertyListCreateData(nullptr,state,kCFPropertyListBinaryFormat_v1_0,0,nullptr);CFRelease(state);check(bytes,"encode class info");std::ofstream f(dir/file,std::ios::binary|std::ios::trunc);check(bool(f.write(reinterpret_cast<const char*>(CFDataGetBytePtr(bytes)),CFDataGetLength(bytes))),"state file");CFRelease(bytes);};
 auto restore=[&](const char* file){std::ifstream f(dir/file,std::ios::binary);check(bool(f),"open state");std::vector<UInt8> bytes(std::istreambuf_iterator<char>(f),{});check(!bytes.empty()&&bytes.size()<1024*1024,"state bound");auto data=CFDataCreate(nullptr,bytes.data(),bytes.size());check(data,"state bytes");auto plist=CFPropertyListCreateWithData(nullptr,data,kCFPropertyListImmutable,nullptr,nullptr);CFRelease(data);check(plist,"decode class info");ok(AudioUnitSetProperty(unit,kAudioUnitProperty_ClassInfo,kAudioUnitScope_Global,0,&plist,sizeof(plist)),"restore class info");CFRelease(plist);};
 if(mode=="migrate")restore("au-v1.plist");else if(mode=="roundtrip")restore("au-v2.plist");else check(legacy,"mode");
 ok(AudioUnitInitialize(unit),"initialize");
 UInt32 n=0;ok(AudioUnitGetPropertyInfo(unit,kAudioUnitProperty_ParameterList,kAudioUnitScope_Global,0,&n,nullptr),"parameter list size");check(n>0&&n<=4096,"parameter list bound");std::vector<AudioUnitParameterID> ids(n/sizeof(AudioUnitParameterID));ok(AudioUnitGetProperty(unit,kAudioUnitProperty_ParameterList,kAudioUnitScope_Global,0,ids.data(),&n),"parameter list");
 auto param=[&](AudioUnitParameterID id){check(std::find(ids.begin(),ids.end(),id)!=ids.end(),"stable AU parameter ID");AudioUnitParameterInfo info{};UInt32 n=sizeof(info);ok(AudioUnitGetProperty(unit,kAudioUnitProperty_ParameterInfo,kAudioUnitScope_Global,id,&info,&n),"parameter info");if((info.flags&kAudioUnitParameterFlag_CFNameRelease)&&info.cfNameString)CFRelease(info.cfNameString);return info;};
 const auto gain=param(valueId);check((std::abs(gain.minValue+36)<.01&&std::abs(gain.maxValue-12)<.01)||(gain.minValue==0&&gain.maxValue==1),"gain range");
 if(!legacy){const auto mix=param(mixId);check(mix.minValue==0&&mix.maxValue==1,"mix range");}
 auto setGain=[&](){ok(AudioUnitSetParameter(unit,valueId,kAudioUnitScope_Global,0,gain.minValue+(gain.maxValue-gain.minValue)*.5f,0),"set gain");};
 if(legacy)setGain();
 auto readMix=[&](){AudioUnitParameterValue v=0;ok(AudioUnitGetParameter(unit,mixId,kAudioUnitScope_Global,0,&v),"read mix");return v;};
 if(mode=="migrate")check(std::abs(readMix()-1)<1e-6,"legacy mix unity");
 if(mode=="roundtrip")check(std::abs(readMix()-.25)<1e-6,"V2 mix restore");
 size_t offset=0;
 auto render=[&](double mix){
  for(int b=0;b<32;++b){constexpr UInt32 n=257;std::array<float,n> l{},r{};struct {UInt32 count;AudioBuffer buffers[2];} data{2,{{1,n*4,l.data()},{1,n*4,r.data()}}};AudioTimeStamp time{};time.mFlags=kAudioTimeStampSampleTimeValid;time.mSampleTime=offset;AudioUnitRenderActionFlags flags=0;ok(AudioUnitRender(unit,&flags,&time,0,n,reinterpret_cast<AudioBufferList*>(&data)),"render");
   if(b>=4)for(size_t i=0;i<n;++i)for(size_t ch=0;ch<2;++ch){const double x=sample(offset+i,ch),y=x+(x*std::pow(10.,-12./20.)-x)*mix;check(std::abs((ch?r[i]:l[i])-y)<2e-6,"AU restored audio mismatch");}
   offset+=n;
  }
 };
 render(mode=="roundtrip"?.25:1);
 if(legacy)save("au-v1.plist");
 if(mode=="migrate"){ok(AudioUnitSetParameter(unit,mixId,kAudioUnitScope_Global,0,.25,0),"edit mix");render(.25);check(std::abs(readMix()-.25)<1e-6,"mix after render");save("au-v2.plist");}
 if(mode=="roundtrip")save("au-v2-copy.plist");
 ok(AudioUnitUninitialize(unit),"uninitialize");ok(AudioComponentInstanceDispose(unit),"dispose");std::cout<<"PASS native AUv2 state "<<mode<<"\n";
}
struct EqInput{double hz=1000;};
OSStatus eqInput(void* ctx,AudioUnitRenderActionFlags*,const AudioTimeStamp* time,UInt32,UInt32 n,AudioBufferList* data){
 if(!ctx||!time||!(time->mFlags&kAudioTimeStampSampleTimeValid)||time->mSampleTime<0)return kAudio_ParamError;
 size_t ch=0;for(UInt32 b=0;b<data->mNumberBuffers;++b){auto& buffer=data->mBuffers[b];auto* p=static_cast<float*>(buffer.mData);if(!p||buffer.mDataByteSize<n*buffer.mNumberChannels*sizeof(float))return kAudio_ParamError;
  for(UInt32 i=0;i<n;++i)for(UInt32 c=0;c<buffer.mNumberChannels;++c)p[i*buffer.mNumberChannels+c]=float((ch+c?-1.:1.)*eqtest::signal(static_cast<size_t>(time->mSampleTime)+i,static_cast<EqInput*>(ctx)->hz));ch+=buffer.mNumberChannels;}
 return noErr;
}
void eqStateTest(AudioComponent component,const std::string& mode,const std::filesystem::path& dir,const std::array<uint32_t,4>& ids){
 using namespace eqtest;
 const bool old=mode=="save-v2",migrate=mode=="migrate";check(old||migrate||mode=="roundtrip","EQ state mode");
 AudioUnit unit=nullptr;ok(AudioComponentInstanceNew(component,&unit),"EQ instantiate");
 AudioStreamBasicDescription fmt{};fmt.mSampleRate=rate;fmt.mFormatID=kAudioFormatLinearPCM;fmt.mFormatFlags=kAudioFormatFlagIsFloat|kAudioFormatFlagIsPacked|kAudioFormatFlagIsNonInterleaved;fmt.mBytesPerPacket=fmt.mBytesPerFrame=4;fmt.mFramesPerPacket=1;fmt.mChannelsPerFrame=2;fmt.mBitsPerChannel=32;
 for(auto scope:{kAudioUnitScope_Input,kAudioUnitScope_Output})ok(AudioUnitSetProperty(unit,kAudioUnitProperty_StreamFormat,scope,0,&fmt,sizeof(fmt)),"EQ stream format");
 UInt32 maxFrames=512;ok(AudioUnitSetProperty(unit,kAudioUnitProperty_MaximumFramesPerSlice,kAudioUnitScope_Global,0,&maxFrames,sizeof(maxFrames)),"EQ max frames");
 EqInput ctx;AURenderCallbackStruct cb{eqInput,&ctx};ok(AudioUnitSetProperty(unit,kAudioUnitProperty_SetRenderCallback,kAudioUnitScope_Input,0,&cb,sizeof(cb)),"EQ callback");
 auto save=[&](const char* name){CFPropertyListRef state=nullptr;UInt32 n=sizeof(state);ok(AudioUnitGetProperty(unit,kAudioUnitProperty_ClassInfo,kAudioUnitScope_Global,0,&state,&n),"EQ class info");check(state,"EQ state");
  CFDataRef bytes=CFPropertyListCreateData(nullptr,state,kCFPropertyListBinaryFormat_v1_0,0,nullptr);CFRelease(state);check(bytes,"EQ encode");std::vector<uint8_t> b(CFDataGetBytePtr(bytes),CFDataGetBytePtr(bytes)+CFDataGetLength(bytes));CFRelease(bytes);eqtest::write(dir/name,b);};
 auto restore=[&](const char* name){const auto b=eqtest::read(dir/name);check(!b.empty()&&b.size()<1024*1024,"EQ state bound");auto data=CFDataCreate(nullptr,b.data(),b.size());check(data,"EQ data");auto plist=CFPropertyListCreateWithData(nullptr,data,kCFPropertyListImmutable,nullptr,nullptr);CFRelease(data);check(plist,"EQ decode");ok(AudioUnitSetProperty(unit,kAudioUnitProperty_ClassInfo,kAudioUnitScope_Global,0,&plist,sizeof(plist)),"EQ class-info restore");CFRelease(plist);};
 if(!old)restore(migrate?"au-eq-v2.plist":"au-eq-v3.plist");
 ok(AudioUnitInitialize(unit),"EQ initialize");
 UInt32 n=0;ok(AudioUnitGetPropertyInfo(unit,kAudioUnitProperty_ParameterList,kAudioUnitScope_Global,0,&n,nullptr),"EQ list size");check(n>0&&n<=4096&&n%sizeof(AudioUnitParameterID)==0,"EQ list bound");
 std::vector<AudioUnitParameterID> listed(n/sizeof(AudioUnitParameterID));ok(AudioUnitGetProperty(unit,kAudioUnitProperty_ParameterList,kAudioUnitScope_Global,0,listed.data(),&n),"EQ list");
 const std::array<double,4> mins{40,0,-18,.25},maxs{18000,1,18,8};std::array<AudioUnitParameterInfo,4> info{};
 for(size_t i=0;i<(old?2u:4u);++i){check(std::find(listed.begin(),listed.end(),ids[i])!=listed.end(),"EQ stable AU ID");UInt32 z=sizeof(info[i]);ok(AudioUnitGetProperty(unit,kAudioUnitProperty_ParameterInfo,kAudioUnitScope_Global,ids[i],&info[i],&z),"EQ info");
  check((std::abs(info[i].minValue-mins[i])<1e-5&&std::abs(info[i].maxValue-maxs[i])<1e-5)||(info[i].minValue==0&&info[i].maxValue==1),"EQ AU range");
  if((info[i].flags&kAudioUnitParameterFlag_CFNameRelease)&&info[i].cfNameString)CFRelease(info[i].cfNameString);}
 if(old)for(size_t i=2;i<4;++i)check(std::find(listed.begin(),listed.end(),ids[i])==listed.end(),"legacy fixture unexpectedly has new ID");
 auto set=[&](size_t i,double v){const double normalized=(v-mins[i])/(maxs[i]-mins[i]);const auto x=info[i].minValue+(info[i].maxValue-info[i].minValue)*normalized;ok(AudioUnitSetParameter(unit,ids[i],kAudioUnitScope_Global,0,float(x),0),"EQ set");};
 auto verify=[&](size_t i,double v){AudioUnitParameterValue x=0;ok(AudioUnitGetParameter(unit,ids[i],kAudioUnitScope_Global,0,&x),"EQ read");const double plain=mins[i]+(maxs[i]-mins[i])*(x-info[i].minValue)/(info[i].maxValue-info[i].minValue);check(std::abs(plain-v)<.002,"EQ AU restored value");};
 if(old){set(0,frequency);set(1,mix);}else{verify(0,frequency);verify(1,mix);verify(2,migrate?0:gain);verify(3,migrate?defaultQ:q);}
 size_t offset=0;
 auto render=[&](double hz,bool neutral){ctx.hz=hz;const size_t start=offset;for(size_t b=0;b<80;++b){constexpr UInt32 count=257;std::array<float,count> l{},r{};struct{UInt32 count;AudioBuffer buffers[2];} data{2,{{1,count*4,l.data()},{1,count*4,r.data()}}};AudioTimeStamp time{};time.mFlags=kAudioTimeStampSampleTimeValid;time.mSampleTime=offset;AudioUnitRenderActionFlags flags=0;
  ok(AudioUnitRender(unit,&flags,&time,0,count,reinterpret_cast<AudioBufferList*>(&data)),"EQ render");
  if(offset-start>=12000)for(size_t i=0;i<count;++i){const double e=expected(offset+i,hz,neutral);check(std::abs(l[i]-e)<3e-6&&std::abs(r[i]+e)<3e-6,"EQ GOLDEN_AUDIO_MISMATCH");}offset+=count;}};
 if(old){render(1000,true);save("au-eq-v2.plist");}
 else{if(migrate){render(1000,true);set(2,gain);set(3,q);}render(700,false);render(1000,false);verify(2,gain);verify(3,q);if(migrate)save("au-eq-v3.plist");else{
   save("au-eq-v3-copy.plist");
   const auto bytes=eqtest::read(dir/"au-eq-v3-copy.plist");auto data=CFDataCreate(nullptr,bytes.data(),bytes.size());check(data,"EQ V3 data");
   auto plist=CFPropertyListCreateWithData(nullptr,data,kCFPropertyListMutableContainersAndLeaves,nullptr,nullptr);CFRelease(data);check(plist&&CFGetTypeID(plist)==CFDictionaryGetTypeID(),"EQ V3 dictionary");
   auto dict=static_cast<CFMutableDictionaryRef>(const_cast<void*>(plist));auto raw=static_cast<CFDataRef>(CFDictionaryGetValue(dict,CFSTR("Processor State")));check(raw&&CFGetTypeID(raw)==CFDataGetTypeID(),"AU processor state");
   std::vector<uint8_t> bad(CFDataGetBytePtr(raw),CFDataGetBytePtr(raw)+CFDataGetLength(raw));
   auto u32=[&](size_t at){return uint32_t(bad.at(at))|uint32_t(bad.at(at+1))<<8|uint32_t(bad.at(at+2))<<16|uint32_t(bad.at(at+3))<<24;};
   check(bad.size()==68&&u32(0)==0x33564443&&u32(4)==5,"AU V3 exact record envelope");size_t pos=0,gainPos=0;for(size_t i=8;i<bad.size();i+=12){if(u32(i)==ids[3])pos=i;if(u32(i)==ids[2])gainPos=i;}
   check(pos!=0&&gainPos!=0,"AU V3 Q and gain records");
   // A different valid gain must not leak into the live processor from a rejected record set.
   const auto changedGain=std::bit_cast<uint64_t>(.25);for(size_t i=0;i<8;++i)bad[gainPos+4+i]=static_cast<uint8_t>(changedGain>>(i*8));
   bad.erase(bad.begin()+pos,bad.begin()+pos+12);bad[4]=4;
   auto broken=CFDataCreate(nullptr,bad.data(),bad.size());check(broken,"AU malformed payload");CFDictionarySetValue(dict,CFSTR("Processor State"),broken);CFRelease(broken);
   const auto status=AudioUnitSetProperty(unit,kAudioUnitProperty_ClassInfo,kAudioUnitScope_Global,0,&plist,sizeof(plist));CFRelease(plist);
   check(status!=noErr,"AU ClassInfo incorrectly accepted incomplete V3 processor state");verify(0,frequency);verify(1,mix);verify(2,gain);verify(3,q);render(700,false);std::cout<<"PASS AU ClassInfo incomplete V3 rejected without changing audio\n";
  }}
 ok(AudioUnitUninitialize(unit),"EQ uninitialize");ok(AudioComponentInstanceDispose(unit),"EQ dispose");
 std::cout<<"PASS AUv2 EQ "<<mode<<" independent response and state\n";
}
OSStatus batchInput(void* ctx,AudioUnitRenderActionFlags*,const AudioTimeStamp* time,UInt32,UInt32 n,AudioBufferList* data){
 if(!ctx||!time||!(time->mFlags&kAudioTimeStampSampleTimeValid)||time->mSampleTime<0)return kAudio_ParamError;
 const auto& row=*static_cast<const batch1::Row*>(ctx);size_t ch=0;
 for(UInt32 b=0;b<data->mNumberBuffers;++b){auto& buffer=data->mBuffers[b];auto* p=static_cast<float*>(buffer.mData);if(!p||buffer.mDataByteSize<n*buffer.mNumberChannels*sizeof(float))return kAudio_ParamError;
  for(UInt32 i=0;i<n;++i)for(UInt32 c=0;c<buffer.mNumberChannels;++c)p[i*buffer.mNumberChannels+c]=float(row.sample(static_cast<size_t>(time->mSampleTime)+i,ch+c));ch+=buffer.mNumberChannels;}return noErr;
}
AudioUnit openBatchUnit(AudioComponent component,const batch1::Row& row){
 AudioUnit unit=nullptr;ok(AudioComponentInstanceNew(component,&unit),"batch instantiate");
 AudioStreamBasicDescription fmt{};fmt.mSampleRate=row.rate;fmt.mFormatID=kAudioFormatLinearPCM;fmt.mFormatFlags=kAudioFormatFlagIsFloat|kAudioFormatFlagIsPacked|kAudioFormatFlagIsNonInterleaved;fmt.mBytesPerPacket=fmt.mBytesPerFrame=4;fmt.mFramesPerPacket=1;fmt.mChannelsPerFrame=2;fmt.mBitsPerChannel=32;
 for(auto scope:{kAudioUnitScope_Input,kAudioUnitScope_Output})ok(AudioUnitSetProperty(unit,kAudioUnitProperty_StreamFormat,scope,0,&fmt,sizeof(fmt)),"batch format");
 UInt32 maxFrames=512;ok(AudioUnitSetProperty(unit,kAudioUnitProperty_MaximumFramesPerSlice,kAudioUnitScope_Global,0,&maxFrames,sizeof(maxFrames)),"batch maximum frames");
 AURenderCallbackStruct cb{batchInput,const_cast<batch1::Row*>(&row)};ok(AudioUnitSetProperty(unit,kAudioUnitProperty_SetRenderCallback,kAudioUnitScope_Input,0,&cb,sizeof(cb)),"batch callback");ok(AudioUnitInitialize(unit),"batch initialize");
 return unit;
}
// AU parameter value for a fixture plain value (AU may expose plain or normalized ranges).
float auValue(AudioUnit unit,const batch1::Parameter& q,double plain){
 AudioUnitParameterInfo info{};UInt32 n=sizeof(info);ok(AudioUnitGetProperty(unit,kAudioUnitProperty_ParameterInfo,kAudioUnitScope_Global,q.id,&info,&n),"batch info");
 if((info.flags&kAudioUnitParameterFlag_CFNameRelease)&&info.cfNameString)CFRelease(info.cfNameString);
 check((std::abs(info.minValue-q.min)<1e-6&&std::abs(info.maxValue-q.max)<1e-6)||(info.minValue==0&&info.maxValue==1),"batch range");
 const double normalized=(plain-q.min)/(q.max-q.min);return float(info.minValue+(info.maxValue-info.minValue)*normalized);
}
void renderBatch(AudioUnit unit,const batch1::Row& row){
 for(size_t at=0;at<row.frames();){const UInt32 n=static_cast<UInt32>(std::min<size_t>(at%2?113:257,row.frames()-at));std::array<float,257> l{},r{};struct{UInt32 count;AudioBuffer buffers[2];} data{2,{{1,n*4,l.data()},{1,n*4,r.data()}}};AudioTimeStamp time{};time.mFlags=kAudioTimeStampSampleTimeValid;time.mSampleTime=at;AudioUnitRenderActionFlags flags=0;
  ok(AudioUnitRender(unit,&flags,&time,0,n,reinterpret_cast<AudioBufferList*>(&data)),"batch render");
  for(size_t i=0;i<n;++i){row.verify(at+i,0,l[i],3e-6);row.verify(at+i,1,r[i],3e-6);}at+=n;
 }
}
void closeBatchUnit(AudioUnit unit){ok(AudioUnitUninitialize(unit),"batch uninitialize");ok(AudioComponentInstanceDispose(unit),"batch dispose");}
// BC09-03 ClassInfo lifecycle: non-default value/mix saved by one instance, restored into a fresh instance,
// parameters/payload/audio verified; malformed and partially valid processor payloads rejected atomically.
void distortionState(AudioComponent component,const batch1::Fixture& f){
 const bool graphic=f.kind=="graphic_eq";const bool fb=f.kind=="feedback_delay"||f.kind=="ping_pong_delay";const bool a9=f.kind=="transient_shaper"||f.kind=="upward_compressor";const bool reverb=batch1::isReverb(f.kind);const size_t n=graphic?9:a9?(f.kind=="transient_shaper"?3:6):(reverb||fb)?3:2;check(f.params.size()==n,"batch state parameters");const auto& row=f.stateRow();
 auto plist=[](AudioUnit u){CFPropertyListRef state=nullptr;UInt32 n=sizeof(state);ok(AudioUnitGetProperty(u,kAudioUnitProperty_ClassInfo,kAudioUnitScope_Global,0,&state,&n),"distortion class info");check(state&&CFGetTypeID(state)==CFDictionaryGetTypeID(),"distortion dictionary");return state;};
 auto payload=[](CFPropertyListRef state){auto raw=static_cast<CFDataRef>(CFDictionaryGetValue(static_cast<CFDictionaryRef>(state),CFSTR("Processor State")));check(raw&&CFGetTypeID(raw)==CFDataGetTypeID(),"distortion processor payload");return std::vector<uint8_t>(CFDataGetBytePtr(raw),CFDataGetBytePtr(raw)+CFDataGetLength(raw));};
 auto current=[&](AudioUnit u){auto st=plist(u);auto b=payload(st);CFRelease(st);return b;};
 auto replaced=[&](AudioUnit u,const std::vector<uint8_t>& bytes){auto original=plist(u);auto copy=CFPropertyListCreateDeepCopy(nullptr,original,kCFPropertyListMutableContainersAndLeaves);CFRelease(original);check(copy,"distortion mutable preset");auto data=CFDataCreate(nullptr,bytes.data(),static_cast<CFIndex>(bytes.size()));check(data,"distortion data");CFDictionarySetValue(static_cast<CFMutableDictionaryRef>(const_cast<void*>(copy)),CFSTR("Processor State"),data);CFRelease(data);return copy;};
 auto load=[](AudioUnit u,CFPropertyListRef state){const auto code=AudioUnitSetProperty(u,kAudioUnitProperty_ClassInfo,kAudioUnitScope_Global,0,&state,sizeof(state));CFRelease(state);return code;};
 AudioUnit a=openBatchUnit(component,row);
 for(const auto& q:f.params)ok(AudioUnitSetParameter(a,q.id,kAudioUnitScope_Global,0,auValue(a,q,row.plain(q.key)),0),"distortion edit");
 auto saved=plist(a);const auto bytes=payload(saved);
 check(bytes.size()==8+(n+1)*12&&bytes[0]==0x43&&bytes[1]==0x44&&bytes[2]==0x56&&bytes[3]==(fb?0x35:a9?0x34:(reverb||graphic)?0x33:0x32)&&bytes[4]==n+1,"distortion AU processor payload layout");
 AudioUnit b=openBatchUnit(component,row);ok(load(b,saved),"distortion fresh ClassInfo restore");
 for(const auto& q:f.params){AudioUnitParameterValue v=0;ok(AudioUnitGetParameter(b,q.id,kAudioUnitScope_Global,0,&v),"distortion restored parameter");const float e=auValue(b,q,row.plain(q.key));check(std::abs(v-e)<=1e-5f*std::max(1.f,std::abs(e)),"distortion restored AU value");}
 check(current(b)==bytes,"distortion fresh re-save");
 const double nan=std::numeric_limits<double>::quiet_NaN(),high=1.5,other=0;
 auto truncated=bytes;truncated.pop_back();auto range=bytes;std::memcpy(range.data()+12,&high,8);auto bad=bytes;std::memcpy(bad.data()+24,&nan,8);auto partial=bytes;std::memcpy(partial.data()+12,&other,8);std::memcpy(partial.data()+24,&nan,8);
 for(const auto& m:{truncated,range,bad,partial}){check(load(b,replaced(b,m))!=noErr,"malformed distortion ClassInfo accepted");check(current(b)==bytes,"rejected distortion ClassInfo changed state");}
 if(a9){
  for(size_t i=0;i<n;++i){uint32_t id=0;std::memcpy(&id,bytes.data()+8+i*12,4);check(id==f.params[i].id,"A9 AU stable ID");}
  auto duplicate=bytes;duplicate.insert(duplicate.end(),bytes.begin()+8,bytes.begin()+20);duplicate[4]=static_cast<uint8_t>(n+2);
  auto missing=bytes;missing.erase(missing.begin()+8+(n-1)*12,missing.begin()+8+n*12);missing[4]=static_cast<uint8_t>(n);
  for(const auto& invalid:{duplicate,missing}){check(load(b,replaced(b,invalid))!=noErr&&current(b)==bytes,"A9 invalid ClassInfo accepted or changed");}
 }
 if(reverb){auto missing=bytes;missing.erase(missing.begin()+8+2*12,missing.begin()+8+3*12);missing[4]=3;check(load(b,replaced(b,missing))!=noErr&&current(b)==bytes,"missing damping accepted");}
 renderBatch(b,row);closeBatchUnit(b);closeBatchUnit(a);
 std::cout<<"PASS AUv2 "<<f.kind<<" ClassInfo fresh-instance restore, audio and atomic rejection\n";
}
void batchTest(AudioComponent component,batch1::Fixture f){
 for(auto& row:f.rows){
  AudioUnit unit=openBatchUnit(component,row);
  UInt32 bytes=0;ok(AudioUnitGetPropertyInfo(unit,kAudioUnitProperty_ParameterList,kAudioUnitScope_Global,0,&bytes,nullptr),"batch list size");check(bytes>0&&bytes<=4096&&bytes%sizeof(AudioUnitParameterID)==0,"batch list bound");std::vector<AudioUnitParameterID> ids(bytes/sizeof(AudioUnitParameterID));ok(AudioUnitGetProperty(unit,kAudioUnitProperty_ParameterList,kAudioUnitScope_Global,0,ids.data(),&bytes),"batch list");
  for(const auto& q:f.params){check(std::find(ids.begin(),ids.end(),q.id)!=ids.end(),"batch ID");ok(AudioUnitSetParameter(unit,q.id,kAudioUnitScope_Global,0,auValue(unit,q,row.plain(q.key)),0),"batch edit");}
  renderBatch(unit,row);closeBatchUnit(unit);
 }
 if(!f.rows.empty()&&(f.rows.front().distortion||f.rows.front().modulation||f.rows.front().utility||f.rows.front().graphic()||f.rows.front().a9()))distortionState(component,f);
 f.passed();
}
OSStatus impulseInput(void* context,AudioUnitRenderActionFlags*,const AudioTimeStamp* time,UInt32,UInt32 n,AudioBufferList* data){
 if(!context||!time||!(time->mFlags&kAudioTimeStampSampleTimeValid))return kAudio_ParamError;const bool capacity=*static_cast<bool*>(context);
 size_t ch=0;for(UInt32 b=0;b<data->mNumberBuffers;++b){auto& buffer=data->mBuffers[b];auto* p=static_cast<float*>(buffer.mData);if(!p||buffer.mDataByteSize<n*buffer.mNumberChannels*4)return kAudio_ParamError;
  for(UInt32 i=0;i<n;++i)for(UInt32 c=0;c<buffer.mNumberChannels;++c)p[i*buffer.mNumberChannels+c]=capacity?(ch+c?-.01f:.02f):(time->mSampleTime+i==0?(ch+c?-.4f:.8f):0);
  ch+=buffer.mNumberChannels;}return noErr;
}
void latencyTest(AudioComponent component,bool capacity){
 for(double sr:{44100.,48000.,96000.})for(bool bypass:{false,true}){
  if(capacity&&bypass)continue;
  AudioUnit unit=nullptr;ok(AudioComponentInstanceNew(component,&unit),"latency instantiate");AudioStreamBasicDescription fmt{};fmt.mSampleRate=sr;fmt.mFormatID=kAudioFormatLinearPCM;fmt.mFormatFlags=kAudioFormatFlagIsFloat|kAudioFormatFlagIsPacked|kAudioFormatFlagIsNonInterleaved;fmt.mBytesPerPacket=fmt.mBytesPerFrame=4;fmt.mFramesPerPacket=1;fmt.mChannelsPerFrame=2;fmt.mBitsPerChannel=32;
  for(auto scope:{kAudioUnitScope_Input,kAudioUnitScope_Output})ok(AudioUnitSetProperty(unit,kAudioUnitProperty_StreamFormat,scope,0,&fmt,sizeof(fmt)),"latency stream");
  AURenderCallbackStruct cb{impulseInput,&capacity};ok(AudioUnitSetProperty(unit,kAudioUnitProperty_SetRenderCallback,kAudioUnitScope_Input,0,&cb,sizeof(cb)),"latency callback");ok(AudioUnitInitialize(unit),"latency initialize");
  Float64 seconds=0;UInt32 bytes=sizeof(seconds);ok(AudioUnitGetProperty(unit,kAudioUnitProperty_Latency,kAudioUnitScope_Global,0,&seconds,&bytes),"AU host latency property");const size_t L=capacity?0:2*static_cast<size_t>(std::ceil(sr/1000.));check(std::abs(seconds*sr-L)<1e-7,"AU reported latency seconds");
  UInt32 listBytes=0;ok(AudioUnitGetPropertyInfo(unit,kAudioUnitProperty_ParameterList,kAudioUnitScope_Global,0,&listBytes,nullptr),"AU parameter count");check(listBytes==(capacity?96u:6u)*sizeof(AudioUnitParameterID),"actual AU parameter capacity");
  if(capacity){std::vector<AudioUnitParameterID> ids(96);ok(AudioUnitGetProperty(unit,kAudioUnitProperty_ParameterList,kAudioUnitScope_Global,0,ids.data(),&listBytes),"96 AU IDs");for(auto id:ids){AudioUnitParameterInfo info{};UInt32 size=sizeof(info);ok(AudioUnitGetProperty(unit,kAudioUnitProperty_ParameterInfo,kAudioUnitScope_Global,id,&info,&size),"96 AU metadata");ok(AudioUnitSetParameter(unit,id,kAudioUnitScope_Global,0,info.maxValue,0),"96 AU edits");if((info.flags&kAudioUnitParameterFlag_CFNameRelease)&&info.cfNameString)CFRelease(info.cfNameString);}}
  for(size_t at=0;at<L+150;){const UInt32 n=static_cast<UInt32>(std::min<size_t>(37,L+150-at));if(bypass&&at==37){UInt32 on=1;ok(AudioUnitSetProperty(unit,kAudioUnitProperty_BypassEffect,kAudioUnitScope_Global,0,&on,sizeof(on)),"AU host bypass");}
   std::array<float,257> l{},r{};struct{UInt32 count;AudioBuffer buffers[2];} data{2,{{1,n*4,l.data()},{1,n*4,r.data()}}};AudioTimeStamp time{};time.mFlags=kAudioTimeStampSampleTimeValid;time.mSampleTime=at;AudioUnitRenderActionFlags flags=0;ok(AudioUnitRender(unit,&flags,&time,0,n,reinterpret_cast<AudioBufferList*>(&data)),"AU impulse render");
   for(size_t i=0;i<n;++i){if(capacity){check(std::isfinite(l[i])&&std::isfinite(r[i]),"capacity finite");continue;}const double e=at+i==L?(bypass?.8:std::pow(10.,-12./20.)):0;check(std::abs(l[i]-e)<3e-6&&std::abs(r[i]+e*.5)<3e-6,"AU wet/bypass impulse latency");}at+=n;
  }
  ok(AudioUnitUninitialize(unit),"stop");ok(AudioComponentInstanceDispose(unit),"dispose");
 }
 std::cout<<"PASS AUv2 "<<(capacity?"96 DSP parameters and host edits":"reported latency and aligned bypass impulse")<<"\n";
}
OSStatus v4Input(void*,AudioUnitRenderActionFlags*,const AudioTimeStamp* time,UInt32,UInt32 n,AudioBufferList* data){
 if(!time||!(time->mFlags&kAudioTimeStampSampleTimeValid)||time->mSampleTime<0)return kAudio_ParamError;size_t ch=0;
 for(UInt32 b=0;b<data->mNumberBuffers;++b){auto& buffer=data->mBuffers[b];auto* p=static_cast<float*>(buffer.mData);if(!p||buffer.mDataByteSize<n*buffer.mNumberChannels*4)return kAudio_ParamError;for(UInt32 i=0;i<n;++i)for(UInt32 c=0;c<buffer.mNumberChannels;++c)p[i*buffer.mNumberChannels+c]=float(v4test::sample(static_cast<size_t>(time->mSampleTime)+i,ch+c));ch+=buffer.mNumberChannels;}return noErr;
}
void v4StateTest(AudioComponent component,const v4test::Fixture& f,bool roundtrip){
 const v4test::Reference reference(f);
 AudioUnit unit=nullptr;ok(AudioComponentInstanceNew(component,&unit),"V4 instantiate");AudioStreamBasicDescription fmt{};fmt.mSampleRate=v4test::rate;fmt.mFormatID=kAudioFormatLinearPCM;fmt.mFormatFlags=kAudioFormatFlagIsFloat|kAudioFormatFlagIsPacked|kAudioFormatFlagIsNonInterleaved;fmt.mBytesPerPacket=fmt.mBytesPerFrame=4;fmt.mFramesPerPacket=1;fmt.mChannelsPerFrame=2;fmt.mBitsPerChannel=32;
 for(auto scope:{kAudioUnitScope_Input,kAudioUnitScope_Output})ok(AudioUnitSetProperty(unit,kAudioUnitProperty_StreamFormat,scope,0,&fmt,sizeof(fmt)),"V4 stream");
 UInt32 maxFrames=512;ok(AudioUnitSetProperty(unit,kAudioUnitProperty_MaximumFramesPerSlice,kAudioUnitScope_Global,0,&maxFrames,sizeof(maxFrames)),"V4 frames");AURenderCallbackStruct cb{v4Input,nullptr};ok(AudioUnitSetProperty(unit,kAudioUnitProperty_SetRenderCallback,kAudioUnitScope_Input,0,&cb,sizeof(cb)),"V4 callback");
 auto plist=[&](){CFPropertyListRef state=nullptr;UInt32 n=sizeof(state);ok(AudioUnitGetProperty(unit,kAudioUnitProperty_ClassInfo,kAudioUnitScope_Global,0,&state,&n),"V4 class info");check(state&&CFGetTypeID(state)==CFDictionaryGetTypeID(),"V4 dictionary");return state;};
 auto payload=[&](CFPropertyListRef state){auto dict=static_cast<CFDictionaryRef>(state);auto raw=static_cast<CFDataRef>(CFDictionaryGetValue(dict,CFSTR("Processor State")));check(raw&&CFGetTypeID(raw)==CFDataGetTypeID(),"V4 processor payload");return v4test::Bytes(CFDataGetBytePtr(raw),CFDataGetBytePtr(raw)+CFDataGetLength(raw));};
 auto replace=[&](const v4test::Bytes& bytes){auto original=plist();auto copy=CFPropertyListCreateDeepCopy(nullptr,original,kCFPropertyListMutableContainersAndLeaves);CFRelease(original);check(copy,"V4 mutable preset");auto dict=static_cast<CFMutableDictionaryRef>(const_cast<void*>(copy));auto data=CFDataCreate(nullptr,bytes.data(),bytes.size());check(data,"V4 data");CFDictionarySetValue(dict,CFSTR("Processor State"),data);CFRelease(data);return copy;};
 auto load=[&](CFPropertyListRef state){const auto code=AudioUnitSetProperty(unit,kAudioUnitProperty_ClassInfo,kAudioUnitScope_Global,0,&state,sizeof(state));CFRelease(state);return code;};
 if(roundtrip){const auto bytes=v4test::read(f.file(".saved.plist"));auto data=CFDataCreate(nullptr,bytes.data(),bytes.size());check(data,"V4 plist bytes");auto state=CFPropertyListCreateWithData(nullptr,data,kCFPropertyListImmutable,nullptr,nullptr);CFRelease(data);check(state,"V4 plist decode");ok(load(state),"V4 ClassInfo roundtrip");}
 else if(std::filesystem::exists(f.file(".historical.plist"))){
  auto bytes=v4test::read(f.file(".historical.plist"));auto data=CFDataCreate(nullptr,bytes.data(),bytes.size());check(data,"historical ClassInfo data");auto state=CFPropertyListCreateWithData(nullptr,data,kCFPropertyListImmutable,nullptr,nullptr);CFRelease(data);check(state,"historical ClassInfo decode");check(payload(state)==v4test::read(f.file(".state")),"historical processor records differ from independent oracle");ok(load(state),"real historical ClassInfo migration");
 }else ok(load(replace(v4test::read(f.file(".state")))),"V4 ClassInfo migration");
 ok(AudioUnitInitialize(unit),"V4 initialize");Float64 seconds=0;UInt32 sz=sizeof(seconds);ok(AudioUnitGetProperty(unit,kAudioUnitProperty_Latency,kAudioUnitScope_Global,0,&seconds,&sz),"V4 latency");check(std::abs(seconds*v4test::rate-v4test::latency)<1e-7,"V4 latency frames");
 auto verify=[&](){for(const auto& q:f.controls){AudioUnitParameterInfo info{};UInt32 n=sizeof(info);ok(AudioUnitGetProperty(unit,kAudioUnitProperty_ParameterInfo,kAudioUnitScope_Global,q.id,&info,&n),"V4 AU info");AudioUnitParameterValue v=0;ok(AudioUnitGetParameter(unit,q.id,kAudioUnitScope_Global,0,&v),"V4 AU value");const double normalized=(v-info.minValue)/(info.maxValue-info.minValue);check(std::abs(normalized-q.normalized())<2e-5,"V4 AU restored control");if((info.flags&kAudioUnitParameterFlag_CFNameRelease)&&info.cfNameString)CFRelease(info.cfNameString);}};
 verify();auto saved=plist();const auto bytes=payload(saved);f.checkState(bytes,0x564443,true);
 if(roundtrip){CFRelease(saved);check(load(replace(f.malformed(bytes)))!=noErr,"V4 incomplete ClassInfo accepted");auto after=plist();check(payload(after)==bytes,"V4 rejected ClassInfo changed processor state");CFRelease(after);verify();}
 else{auto data=CFPropertyListCreateData(nullptr,saved,kCFPropertyListBinaryFormat_v1_0,0,nullptr);CFRelease(saved);check(data,"V4 encode ClassInfo");v4test::write(f.file(".saved.plist"),v4test::Bytes(CFDataGetBytePtr(data),CFDataGetBytePtr(data)+CFDataGetLength(data)));CFRelease(data);}
 for(size_t at=0;at<v4test::frames;){const UInt32 n=static_cast<UInt32>(std::min<size_t>(257,v4test::frames-at));std::array<float,257> l{},r{};struct{UInt32 count;AudioBuffer buffers[2];} data{2,{{1,n*4,l.data()},{1,n*4,r.data()}}};AudioTimeStamp time{};time.mFlags=kAudioTimeStampSampleTimeValid;time.mSampleTime=at;AudioUnitRenderActionFlags flags=0;ok(AudioUnitRender(unit,&flags,&time,0,n,reinterpret_cast<AudioBufferList*>(&data)),"V4 AU render");for(size_t i=0;i<n;++i){reference.verify(at+i,0,l[i],3e-6);reference.verify(at+i,1,r[i],3e-6);}at+=n;}
 ok(AudioUnitUninitialize(unit),"V4 uninitialize");ok(AudioComponentInstanceDispose(unit),"V4 dispose");std::cout<<"PASS V4 "<<(roundtrip?"roundtrip":"migrate")<<" V"<<f.version<<" AU ClassInfo defaults and audio\n";
}
}
int main(int argc,char** argv){try{
 const bool v4Mode=argc==6&&std::string(argv[3])=="--v4-state";const bool latencyMode=argc==4&&(std::string(argv[3])=="--latency"||std::string(argv[3])=="--capacity");const bool batchMode=argc==5&&std::string(argv[3])=="--batch";const bool eqMode=argc==10&&std::string(argv[3])=="--eq";const bool stateMode=argc==8&&std::string(argv[3])=="--state";
 check(v4Mode||latencyMode||batchMode||eqMode||stateMode||(argc>=7&&(argc-3)%4==0),"usage: component subtype kind initial min max ... or --state mode dir value-id mix-id");
 std::vector<Config> cfg;if(!stateMode&&!eqMode&&!batchMode&&!latencyMode&&!v4Mode)for(int i=3;i<argc;i+=4)cfg.push_back({argv[i],std::stod(argv[i+1]),std::stod(argv[i+2]),std::stod(argv[i+3])});
 auto url=CFURLCreateFromFileSystemRepresentation(nullptr,reinterpret_cast<const UInt8*>(argv[1]),std::strlen(argv[1]),true);
 check(url,"component URL");auto bundle=CFBundleCreate(nullptr,url);CFRelease(url);
 check(bundle&&CFBundleLoadExecutable(bundle),"load component");
 auto factory=reinterpret_cast<AudioComponentFactoryFunction>(CFBundleGetFunctionPointerForName(bundle,CFSTR("AUWrapperFactory")));check(factory,"factory");
 AudioComponentDescription desc{kAudioUnitType_Effect,code(argv[2]),code("ChDp"),0,0};
 auto component=AudioComponentRegister(&desc,CFSTR("CHIPDIP BC09 golden fixture"),1,factory);check(component,"register exact factory");
 if(v4Mode){v4StateTest(component,v4test::Fixture(std::filesystem::u8path(argv[4])),std::string(argv[5])=="roundtrip");CFRelease(bundle);return 0;}
 if(latencyMode){latencyTest(component,std::string(argv[3])=="--capacity");CFRelease(bundle);return 0;}
 if(batchMode){batchTest(component,batch1::Fixture(std::filesystem::u8path(argv[4])));CFRelease(bundle);return 0;}
 if(eqMode){eqStateTest(component,argv[4],std::filesystem::u8path(argv[5]),eqtest::parseIds(argv+6));CFRelease(bundle);return 0;}
 if(stateMode){stateTest(component,argv[4],std::filesystem::u8path(argv[5]),static_cast<AudioUnitParameterID>(std::stoul(argv[6])),static_cast<AudioUnitParameterID>(std::stoul(argv[7])));CFRelease(bundle);return 0;}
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
 }catch(const batch1::Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
