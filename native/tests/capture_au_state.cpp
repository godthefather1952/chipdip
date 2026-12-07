// Capture the complete real ClassInfo property list, not a synthetic envelope.
#include <AudioToolbox/AudioToolbox.h>
#include <CoreFoundation/CoreFoundation.h>
#include <cstring>
#include <fstream>
#include <iostream>
#include <stdexcept>
static void req(bool x,const char* m){if(!x)throw std::runtime_error(m);}
static OSType code(const char* p){req(std::strlen(p)==4,"code");return (uint32_t(p[0])<<24)|(uint32_t(p[1])<<16)|(uint32_t(p[2])<<8)|uint32_t(p[3]);}
int main(int argc,char** argv){try{
 req(argc==4,"bundle subtype output");auto url=CFURLCreateFromFileSystemRepresentation(nullptr,reinterpret_cast<const UInt8*>(argv[1]),std::strlen(argv[1]),true);req(url,"URL");auto b=CFBundleCreate(nullptr,url);CFRelease(url);req(b&&CFBundleLoadExecutable(b),"bundle load");
 auto factory=reinterpret_cast<AudioComponentFactoryFunction>(CFBundleGetFunctionPointerForName(b,CFSTR("AUWrapperFactory")));req(factory,"factory");AudioComponentDescription desc{kAudioUnitType_Effect,code(argv[2]),code("ChDp"),0,0};auto component=AudioComponentRegister(&desc,CFSTR("CHIPDIP capture"),1,factory);req(component,"register");
 AudioUnit u=nullptr;req(AudioComponentInstanceNew(component,&u)==noErr,"instance");CFPropertyListRef state=nullptr;UInt32 n=sizeof(state);req(AudioUnitGetProperty(u,kAudioUnitProperty_ClassInfo,kAudioUnitScope_Global,0,&state,&n)==noErr&&state,"ClassInfo");auto data=CFPropertyListCreateData(nullptr,state,kCFPropertyListBinaryFormat_v1_0,0,nullptr);CFRelease(state);req(data&&CFDataGetLength(data)>0&&CFDataGetLength(data)<1024*1024,"plist");
 std::ofstream f(argv[3],std::ios::binary);req(bool(f.write(reinterpret_cast<const char*>(CFDataGetBytePtr(data)),CFDataGetLength(data))),"write plist");f.close();req(bool(f),"close plist");CFRelease(data);req(AudioComponentInstanceDispose(u)==noErr,"dispose");CFRelease(b);return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
