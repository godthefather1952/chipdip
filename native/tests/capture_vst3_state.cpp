// Capture-only host using the pinned Steinberg hosting API.
#include "public.sdk/source/vst/hosting/module.h"
#include "public.sdk/source/vst/hosting/hostclasses.h"
#include "public.sdk/source/common/memorystream.h"
#include "pluginterfaces/vst/ivstcomponent.h"
#include "pluginterfaces/vst/ivstaudioprocessor.h"
#include <fstream>
#include <iostream>
#include <stdexcept>
using namespace Steinberg;using namespace Steinberg::Vst;
static void req(bool x,const char* m){if(!x)throw std::runtime_error(m);}
int main(int argc,char** argv){try{
 req(argc==3,"bundle output");auto host=owned(new HostApplication);std::string error;auto mod=VST3::Hosting::Module::create(argv[1],error);req(bool(mod),"load bundle");const auto& factory=mod->getFactory();factory.setHostContext(host.get());IPtr<IComponent> c;
 for(const auto& i:factory.classInfos())if(i.category()==kVstAudioEffectClass){req(!c,"duplicate processor");c=factory.createInstance<IComponent>(i.ID());}
 req(c&&c->initialize(host.get())==kResultOk,"initialize");MemoryStream s;req(c->getState(&s)==kResultOk&&s.getSize()>0&&s.getSize()<1024*1024,"IComponent getState");
 std::ofstream f(argv[2],std::ios::binary);req(bool(f.write(reinterpret_cast<const char*>(s.getData()),s.getSize())),"write state");f.close();req(bool(f),"close state");req(c->terminate()==kResultOk,"terminate");return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
