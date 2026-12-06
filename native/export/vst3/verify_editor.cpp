// CI-only independent host. It loads a fixed generated layout fixture and
// checks the compiled controller/editor contract without installing a plugin.
#include "public.sdk/source/vst/hosting/module.h"
#include "public.sdk/source/vst/hosting/hostclasses.h"
#include "pluginterfaces/gui/iplugview.h"
#include "pluginterfaces/vst/ivsteditcontroller.h"
#include "vst3_verify_path.hpp"
#include <cmath>
#include <cstring>
#include <iostream>
#include <stdexcept>
using namespace Steinberg;
using namespace Steinberg::Vst;
namespace {
void check(bool v,const char* message){if(!v)throw std::runtime_error(message);}
}
int main(){try{
 auto host=owned(new HostApplication);
 std::string error;auto module=VST3::Hosting::Module::create(CHIPDIP_VST3_VERIFY_PATH,error);
 check(module!=nullptr,"load fixed editor fixture");
 const auto& factory=module->getFactory();factory.setHostContext(host.get());
 IPtr<IEditController> controller;
 for(const auto& info:factory.classInfos())if(info.category()==kVstComponentControllerClass){
  check(!controller,"one controller");controller=factory.createInstance<IEditController>(info.ID());
 }
 check(controller&&controller->initialize(host.get())==kResultOk,"initialize controller");
 check(controller->getParameterCount()==3,"two bound parameters plus bypass");
 auto* raw=controller->createView(ViewType::kEditor);
 check(raw!=nullptr,"editor is exposed to host");
 IPtr<IPlugView> view=owned(raw);
 ViewRect rect{};
 check(view->getSize(&rect)==kResultOk&&rect.right-rect.left==720&&rect.bottom-rect.top==400,"parsed resource and editor size");
#if SMTG_OS_WINDOWS
 check(view->isPlatformTypeSupported(kPlatformTypeHWND)==kResultTrue,"Win32 host type");
#elif SMTG_OS_MACOS
 check(view->isPlatformTypeSupported(kPlatformTypeNSView)==kResultTrue,"Cocoa host type");
#elif SMTG_OS_LINUX
 check(view->isPlatformTypeSupported(kPlatformTypeX11EmbedWindowID)==kResultTrue,"X11 host type");
#endif
 check(view->isPlatformTypeSupported("invalid-host-type")!=kResultTrue,"reject unsupported host type");
 ParameterInfo a{},b{};check(controller->getParameterInfo(0,a)==kResultOk&&controller->getParameterInfo(1,b)==kResultOk,"parameter IDs");
 check(a.id!=b.id&&std::isfinite(a.defaultNormalizedValue)&&std::isfinite(b.defaultNormalizedValue),"distinct bound parameters");
 view=nullptr;
 check(controller->terminate()==kResultOk,"terminate controller");
 std::cout<<"Native editor resource parsed; host view, 720x400 geometry, platform type and two parameters verified. Window attachment and gestures require a display host.\n";
 return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
