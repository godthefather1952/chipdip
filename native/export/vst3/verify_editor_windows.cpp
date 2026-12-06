// CI-only Win32 host for the fixed generated layout fixture.
#include "public.sdk/source/vst/hosting/module.h"
#include "public.sdk/source/vst/hosting/hostclasses.h"
#include "pluginterfaces/gui/iplugview.h"
#include "pluginterfaces/vst/ivsteditcontroller.h"
#include "vst3_verify_path.hpp"
#include <Windows.h>
#include <Ole2.h>
#include <cmath>
#include <iostream>
#include <stdexcept>
#include <string>
using namespace Steinberg;
using namespace Steinberg::Vst;
namespace {
void check(bool value,const char* error){if(!value)throw std::runtime_error(error);}
class Frame final:public IPlugFrame{
public:
 tresult PLUGIN_API queryInterface(const TUID id,void** out)override{
  if(!out)return kInvalidArgument;
  if(FUnknownPrivate::iidEqual(id,IPlugFrame::iid)||FUnknownPrivate::iidEqual(id,FUnknown::iid)){
   *out=static_cast<IPlugFrame*>(this);return kResultTrue;
  }*out=nullptr;return kNoInterface;
 }
 uint32 PLUGIN_API addRef()override{return 1;}
 uint32 PLUGIN_API release()override{return 1;}
 tresult PLUGIN_API resizeView(IPlugView*,ViewRect* r)override{
  return r&&r->right-r->left==720&&r->bottom-r->top==400?kResultTrue:kResultFalse;
 }
};
class Edits final:public IComponentHandler{
public:
 ParamID id=0;ParamValue value=0;int begins=0,performs=0,ends=0;
 tresult PLUGIN_API queryInterface(const TUID iid,void** out)override{
  if(!out)return kInvalidArgument;
  if(FUnknownPrivate::iidEqual(iid,IComponentHandler::iid)||FUnknownPrivate::iidEqual(iid,FUnknown::iid)){
   *out=static_cast<IComponentHandler*>(this);return kResultTrue;
  }*out=nullptr;return kNoInterface;
 }
 uint32 PLUGIN_API addRef()override{return 1;}
 uint32 PLUGIN_API release()override{return 1;}
 tresult PLUGIN_API beginEdit(ParamID p)override{id=p;++begins;return kResultTrue;}
 tresult PLUGIN_API performEdit(ParamID p,ParamValue v)override{id=p;value=v;++performs;return kResultTrue;}
 tresult PLUGIN_API endEdit(ParamID p)override{id=p;++ends;return kResultTrue;}
 tresult PLUGIN_API restartComponent(int32)override{return kResultTrue;}
};
void pump(){
 for(int i=0;i<25;++i){MSG msg{};while(PeekMessageW(&msg,nullptr,0,0,PM_REMOVE)){
  TranslateMessage(&msg);DispatchMessageW(&msg);
 }Sleep(10);}
}
}
int main(int argc,char** argv){try{
 std::cerr<<"win-host: initialize\n";
 SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
 check(SUCCEEDED(OleInitialize(nullptr)),"initialize Win32 COM");
 auto host=owned(new HostApplication);FUnknown* context=static_cast<IHostApplication*>(host.get());
 std::string error;auto module=VST3::Hosting::Module::create(argc==2?argv[1]:CHIPDIP_VST3_VERIFY_PATH,error);
 check(module!=nullptr,"load fixed VST3 bundle");
 const auto& factory=module->getFactory();factory.setHostContext(context);
 IPtr<IEditController> controller;
 for(const auto& info:factory.classInfos())if(info.category()==kVstComponentControllerClass){
  check(!controller,"one controller");controller=factory.createInstance<IEditController>(info.ID());
 }
 check(controller&&controller->initialize(context)==kResultOk,"initialize controller");
 std::cerr<<"win-host: controller\n";
 auto* raw=controller->createView(ViewType::kEditor);check(raw!=nullptr,"editor exists");
 IPtr<IPlugView> view=owned(raw);
 check(view->isPlatformTypeSupported(kPlatformTypeHWND)==kResultTrue,"Win32 editor supported");
 ViewRect dimensions{};auto sizeResult=view->getSize(&dimensions);std::cerr<<"editor geometry: "<<dimensions.left<<","<<dimensions.top<<","<<dimensions.right<<","<<dimensions.bottom<<" dpi="<<GetDpiForSystem()<<" result="<<sizeResult<<"\n";check(sizeResult==kResultOk,"query editor size");
 ParameterInfo slider{};check(controller->getParameterInfo(0,slider)==kResultOk,"bound parameter");
 HWND parent=CreateWindowExW(0,L"STATIC",L"CHIPDIP fixture host",WS_OVERLAPPEDWINDOW|WS_VISIBLE,
  0,0,760,450,nullptr,nullptr,GetModuleHandleW(nullptr),nullptr);
 check(parent!=nullptr,"create Win32 parent");
 std::cerr<<"win-host: parent\n";
 Frame frame;Edits edits;
 check(controller->setComponentHandler(&edits)==kResultOk,"install edit recorder");
 check(view->setFrame(&frame)==kResultOk,"set frame");
 bool attached=false;
 auto cleanup=[&]{if(attached)view->removed();view->setFrame(nullptr);
  controller->setComponentHandler(nullptr);DestroyWindow(parent);};
 try{
  std::cerr<<"win-host: attach\n";
  check(view->attached(parent,kPlatformTypeHWND)==kResultOk,"attach Win32 editor");attached=true;
  std::cerr<<"win-host: attached\n";
  pump();
  std::cerr<<"win-host: pumped\n";
  ViewRect attachedSize{};check(view->getSize(&attachedSize)==kResultOk&&attachedSize.right-attachedSize.left==720&&attachedSize.bottom-attachedSize.top==400,"attached editor size");
  HWND child=GetWindow(parent,GW_CHILD);check(child&&IsWindowVisible(child),"visible native editor child");
  RECT rect{};check(GetClientRect(child,&rect)&&rect.right-rect.left==720&&rect.bottom-rect.top==400,"native Win32 geometry");
  InvalidateRect(child,nullptr,TRUE);UpdateWindow(child);pump();
  std::cerr<<"win-host: child painted\n";
  const auto before=controller->getParamNormalized(slider.id);
  SendMessageW(child,WM_LBUTTONDOWN,MK_LBUTTON,MAKELPARAM(266,93));
  SendMessageW(child,WM_MOUSEMOVE,MK_LBUTTON,MAKELPARAM(266,137));
  SendMessageW(child,WM_LBUTTONUP,0,MAKELPARAM(266,137));pump();
  std::cerr<<"win-host: gesture dispatched\n";
  check(edits.begins==1&&edits.performs>=1&&edits.ends==1&&edits.id==slider.id,"balanced host gesture with bound ID");
  check(std::isfinite(edits.value)&&edits.value>=0&&edits.value<=1&&std::abs(before-edits.value)>.05,"normalized value changed");
  check(std::abs(controller->getParamNormalized(slider.id)-edits.value)<1e-6,"controller reflects edit");
  cleanup();attached=false;
  std::cerr<<"win-host: removed\n";
 }catch(...){cleanup();throw;}
 view=nullptr;std::cerr<<"win-host: view released\n";
 check(controller->terminate()==kResultOk,"terminate controller");
 std::cerr<<"win-host: controller terminated\n";
 controller=nullptr;std::cerr<<"win-host: controller released\n";
 module.reset();std::cerr<<"win-host: module released\n";
 host=nullptr;std::cerr<<"win-host: host released\n";
 OleUninitialize();std::cerr<<"win-host: COM released\n";
 std::cout<<"Win32 native editor child and parameter gesture verified.\n";return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<'\n';return 1;}}
