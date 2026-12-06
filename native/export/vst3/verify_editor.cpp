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
#if SMTG_OS_LINUX
#include <X11/Xlib.h>
#include <X11/Xutil.h>
#include <poll.h>
#include <chrono>
#include <vector>
#endif
using namespace Steinberg;
using namespace Steinberg::Vst;
namespace {
void check(bool v,const char* message){if(!v)throw std::runtime_error(message);}
#if SMTG_OS_LINUX
// A CI-only host run loop for the pinned SDK's X11 VSTGUI bridge. The plugin
// sees this only through IRunLoop; no application IPC or user plugins are used.
class TestHost final:public HostApplication,public Steinberg::Linux::IRunLoop{
 using Clock=std::chrono::steady_clock;
 struct Event{int fd;IPtr<Steinberg::Linux::IEventHandler> handler;};
 struct Timer{IPtr<Steinberg::Linux::ITimerHandler> handler;uint64_t interval;Clock::time_point next;};
 std::vector<Event> events;std::vector<Timer> timers;
public:
 tresult PLUGIN_API queryInterface(const TUID iid,void** out)override{
  if(!out)return kInvalidArgument;
  if(FUnknownPrivate::iidEqual(iid,Steinberg::Linux::IRunLoop::iid)){
   *out=static_cast<Steinberg::Linux::IRunLoop*>(this);HostApplication::addRef();return kResultTrue;
  }
  return HostApplication::queryInterface(iid,out);
 }
 uint32 PLUGIN_API addRef()override{return HostApplication::addRef();}
 uint32 PLUGIN_API release()override{return HostApplication::release();}
 tresult PLUGIN_API registerEventHandler(Steinberg::Linux::IEventHandler* h,int fd)override{
  if(!h||fd<0)return kInvalidArgument;events.push_back({fd,IPtr<Steinberg::Linux::IEventHandler>(h)});return kResultTrue;
 }
 tresult PLUGIN_API unregisterEventHandler(Steinberg::Linux::IEventHandler* h)override{
  for(auto i=events.begin();i!=events.end();++i)if(i->handler.get()==h){events.erase(i);return kResultTrue;}return kResultFalse;
 }
 tresult PLUGIN_API registerTimer(Steinberg::Linux::ITimerHandler* h,uint64_t ms)override{
  if(!h||ms==0||ms>60000)return kInvalidArgument;timers.push_back({IPtr<Steinberg::Linux::ITimerHandler>(h),ms,Clock::now()+std::chrono::milliseconds(ms)});return kResultTrue;
 }
 tresult PLUGIN_API unregisterTimer(Steinberg::Linux::ITimerHandler* h)override{
  for(auto i=timers.begin();i!=timers.end();++i)if(i->handler.get()==h){timers.erase(i);return kResultTrue;}return kResultFalse;
 }
 void pump(int ms){
  const auto end=Clock::now()+std::chrono::milliseconds(ms);
  while(Clock::now()<end){
   const auto current=events;std::vector<pollfd> fds;
   for(const auto& e:current)fds.push_back({e.fd,POLLIN,0});
   const int ready=::poll(fds.data(),fds.size(),10);
   if(ready>0)for(size_t i=0;i<fds.size();++i)if(fds[i].revents&POLLIN)current[i].handler->onFDIsSet(current[i].fd);
   const auto now=Clock::now();std::vector<IPtr<Steinberg::Linux::ITimerHandler>> due;
   for(auto& t:timers)if(now>=t.next){t.next=now+std::chrono::milliseconds(t.interval);due.push_back(t.handler);}
   for(const auto& h:due)h->onTimer();
  }
 }
};
class TestFrame final:public IPlugFrame{
public:
 tresult PLUGIN_API queryInterface(const TUID iid,void** out)override{
  if(!out)return kInvalidArgument;
  if(FUnknownPrivate::iidEqual(iid,IPlugFrame::iid)||FUnknownPrivate::iidEqual(iid,FUnknown::iid)){
   *out=static_cast<IPlugFrame*>(this);return kResultTrue;
  }*out=nullptr;return kNoInterface;
 }
 uint32 PLUGIN_API addRef()override{return 1;}
 uint32 PLUGIN_API release()override{return 1;}
 tresult PLUGIN_API resizeView(IPlugView*,ViewRect* r)override{return r&&r->right-r->left==720&&r->bottom-r->top==400?kResultTrue:kResultFalse;}
};
class EditRecorder final:public IComponentHandler{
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
void testNativeWindow(TestHost& host,IEditController* controller,IPlugView* view,ParamID slider){
 Display* display=XOpenDisplay(nullptr);check(display!=nullptr,"Xvfb display required");
 Window parent=XCreateSimpleWindow(display,DefaultRootWindow(display),0,0,720,400,0,0,0);
 XMapWindow(display,parent);XSync(display,False);
 TestFrame frame;EditRecorder edits;
 check(controller->setComponentHandler(&edits)==kResultOk,"record host edits");
 check(view->setFrame(&frame)==kResultOk,"set host frame");
 check(view->attached(reinterpret_cast<void*>(static_cast<uintptr_t>(parent)),kPlatformTypeX11EmbedWindowID)==kResultOk,"attach X11 editor");
 host.pump(300);XSync(display,False);
 Window root=0,grandparent=0,*children=nullptr;unsigned int count=0;
 check(XQueryTree(display,parent,&root,&grandparent,&children,&count)!=0&&count>0,"native child window created");
 Window child=children[count-1];XFree(children);
 // The XEmbed host must send EMBEDDED_NOTIFY. VSTGUI creates the child on
 // attached(), but deliberately maps it only after that protocol message.
 XEvent embedded{};embedded.xclient.type=ClientMessage;embedded.xclient.display=display;
 embedded.xclient.window=child;embedded.xclient.message_type=XInternAtom(display,"_XEMBED",False);
 embedded.xclient.format=32;embedded.xclient.data.l[0]=CurrentTime;
 embedded.xclient.data.l[1]=0;embedded.xclient.data.l[2]=0;embedded.xclient.data.l[3]=parent;
 check(XSendEvent(display,child,False,NoEventMask,&embedded)!=0,"send XEmbed notification");
 XFlush(display);host.pump(300);XSync(display,False);
 XWindowAttributes attrs{};
 if(!XGetWindowAttributes(display,child,&attrs)||attrs.map_state!=IsViewable||attrs.width!=720||attrs.height!=400){
  std::cerr<<"XEmbed child geometry/state: "<<attrs.width<<"x"<<attrs.height<<" map="<<attrs.map_state<<"\n";
  view->removed();view->setFrame(nullptr);controller->setComponentHandler(nullptr);
  XDestroyWindow(display,parent);XCloseDisplay(display);
  throw std::runtime_error("host embedded editor window");
 }
 auto* image=XGetImage(display,child,0,0,720,400,AllPlanes,ZPixmap);
 check(image!=nullptr,"native editor pixel buffer");
 const auto background=XGetPixel(image,10,10);bool drawn=false;
 for(int y=84;y<150&&!drawn;y+=3)for(int x=139;x<280;x+=3)if(XGetPixel(image,x,y)!=background){drawn=true;break;}
 XDestroyImage(image);check(drawn,"knob and slider painted on native window");
 const auto before=controller->getParamNormalized(slider);
 auto send=[&](int type,int y,unsigned long mask,unsigned int state){
  XEvent e{};e.xany.type=type;e.xany.display=display;e.xany.window=child;
  if(type==MotionNotify){e.xmotion.root=root;e.xmotion.time=CurrentTime;e.xmotion.x=266;e.xmotion.y=y;e.xmotion.state=state;e.xmotion.same_screen=True;}
  else{e.xbutton.root=root;e.xbutton.time=CurrentTime;e.xbutton.x=266;e.xbutton.y=y;e.xbutton.state=state;e.xbutton.button=Button1;e.xbutton.same_screen=True;}
  check(XSendEvent(display,child,False,mask,&e)!=0,"send host mouse event");XFlush(display);host.pump(100);
 };
 send(ButtonPress,93,ButtonPressMask,0);
 send(MotionNotify,137,PointerMotionMask,Button1Mask);
 send(ButtonRelease,137,ButtonReleaseMask,Button1Mask);
 check(edits.begins==1&&edits.performs>=1&&edits.ends==1&&edits.id==slider,"balanced host gesture with exported ID");
 check(std::isfinite(edits.value)&&edits.value>=0&&edits.value<=1&&std::abs(before-edits.value)>.05,"normalized host parameter changed");
 check(std::abs(controller->getParamNormalized(slider)-edits.value)<1e-6,"controller reflects edit");
 check(view->removed()==kResultOk,"remove editor window");
 check(view->setFrame(nullptr)==kResultOk,"release host frame");
 check(controller->setComponentHandler(nullptr)==kResultOk,"release edit recorder");
 XDestroyWindow(display,parent);XCloseDisplay(display);
}
#else
using TestHost=HostApplication;
#endif
}
int main(){try{
 auto host=owned(new TestHost);
 FUnknown* context=static_cast<IHostApplication*>(host.get());
 std::string error;auto module=VST3::Hosting::Module::create(CHIPDIP_VST3_VERIFY_PATH,error);
 check(module!=nullptr,"load fixed editor fixture");
 const auto& factory=module->getFactory();factory.setHostContext(context);
 IPtr<IEditController> controller;
 for(const auto& info:factory.classInfos())if(info.category()==kVstComponentControllerClass){
  check(!controller,"one controller");controller=factory.createInstance<IEditController>(info.ID());
 }
 check(controller&&controller->initialize(context)==kResultOk,"initialize controller");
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
#if SMTG_OS_LINUX
 testNativeWindow(*host,controller.get(),view.get(),a.id);
#endif
 view=nullptr;
 check(controller->terminate()==kResultOk,"terminate controller");
 std::cout<<"Native editor resource, host view, 720x400 geometry and parameters verified.";
#if SMTG_OS_LINUX
 std::cout<<" X11 window painting and normalized host gesture verified.";
#endif
 std::cout<<"\n";
 return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
