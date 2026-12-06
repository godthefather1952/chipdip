// CI-only bundle inspection. Never takes a user-specified plugin path.
#include "auv2_verify_path.hpp"
#include <AudioToolbox/AudioToolbox.h>
#include <CoreFoundation/CoreFoundation.h>
#include <iostream>
#include <stdexcept>
static void check(bool v,const char* reason){if(!v)throw std::runtime_error(reason);}
int main(){try{
 auto url=CFURLCreateFromFileSystemRepresentation(nullptr,
  reinterpret_cast<const UInt8*>(CHIPDIP_AUV2_VERIFY_PATH),
  sizeof(CHIPDIP_AUV2_VERIFY_PATH)-1,true);
 check(url!=nullptr,"fixed AU bundle URL");
 auto bundle=CFBundleCreate(nullptr,url);CFRelease(url);
 check(bundle!=nullptr,"open generated AU bundle");
 auto resources=CFBundleCopyResourceURL(bundle,CFSTR("plugin"),CFSTR("vst3"),nullptr);
 check(resources!=nullptr,"embedded VST3 bundle");CFRelease(resources);
 check(CFBundleLoadExecutable(bundle),"load generated AU binary");
 auto factory=CFBundleGetFunctionPointerForName(bundle,CFSTR("AUWrapperFactory"));
 check(factory!=nullptr,"exposed AUWrapperFactory");
 auto components=CFBundleGetValueForInfoDictionaryKey(bundle,CFSTR("AudioComponents"));
 check(components&&CFGetTypeID(components)==CFArrayGetTypeID()&&CFArrayGetCount((CFArrayRef)components)==1,
  "AU component metadata");
 std::cout<<"AUv2 bundle and embedded VST3 loaded with exported factory.\n";
 CFRelease(bundle);return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<'\n';return 1;}}
