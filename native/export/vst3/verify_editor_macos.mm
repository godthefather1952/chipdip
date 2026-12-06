// CI-only Cocoa host for the fixed generated layout fixture.
#import <Cocoa/Cocoa.h>
#include "public.sdk/source/vst/hosting/module.h"
#include "public.sdk/source/vst/hosting/hostclasses.h"
#include "pluginterfaces/gui/iplugview.h"
#include "pluginterfaces/vst/ivsteditcontroller.h"
#include "vst3_verify_path.hpp"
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
 for(int i=0;i<20;++i){
  NSEvent* event=[NSApp nextEventMatchingMask:NSEventMaskAny untilDate:[NSDate dateWithTimeIntervalSinceNow:0.01] inMode:NSDefaultRunLoopMode dequeue:YES];
  if(event)[NSApp sendEvent:event];
  [NSApp updateWindows];
 }
}
void mouse(NSWindow* window, NSView* parent, NSEventType type, CGFloat y){
 NSPoint p=[parent convertPoint:NSMakePoint(266,[parent isFlipped]?y:400-y) toView:nil];
 NSEvent* event=[NSEvent mouseEventWithType:type location:p modifierFlags:0 timestamp:[NSProcessInfo processInfo].systemUptime windowNumber:window.windowNumber context:nil eventNumber:1 clickCount:1 pressure:type==NSEventTypeLeftMouseUp?0:1];
 [window sendEvent:event];
}
}
int main(int argc,char** argv){ @autoreleasepool {try{
 [NSApplication sharedApplication];
 [NSApp setActivationPolicy:NSApplicationActivationPolicyRegular];
 [NSApp finishLaunching];
 auto host=owned(new HostApplication); FUnknown* context=static_cast<IHostApplication*>(host.get());
 std::string error; auto module=VST3::Hosting::Module::create(CHIPDIP_VST3_VERIFY_PATH,error);
 check(module!=nullptr,"load fixed bundle");
 const auto& factory=module->getFactory();factory.setHostContext(context);
 IPtr<IEditController> controller;
 for(const auto& info:factory.classInfos())if(info.category()==kVstComponentControllerClass){check(!controller,"one controller");controller=factory.createInstance<IEditController>(info.ID());}
 check(controller&&controller->initialize(context)==kResultOk,"initialize controller");
 auto* raw=controller->createView(ViewType::kEditor);check(raw!=nullptr,"editor exists");
 IPtr<IPlugView> view=owned(raw);
 check(view->isPlatformTypeSupported(kPlatformTypeNSView)==kResultTrue,"Cocoa editor supported");
 ViewRect dimensions{};check(view->getSize(&dimensions)==kResultOk&&dimensions.right==720&&dimensions.bottom==400,"editor size");
 ParameterInfo slider{};check(controller->getParameterInfo(0,slider)==kResultOk,"bound parameter");
 NSWindow* window=[[NSWindow alloc] initWithContentRect:NSMakeRect(0,0,720,400) styleMask:NSWindowStyleMaskTitled backing:NSBackingStoreBuffered defer:NO];
 [window setReleasedWhenClosed:NO];
 NSView* parent=[[NSView alloc] initWithFrame:NSMakeRect(0,0,720,400)];
 [window setContentView:parent];[window makeKeyAndOrderFront:nil];
 Frame frame;Edits edits;
 check(controller->setComponentHandler(&edits)==kResultOk,"install edit recorder");
 check(view->setFrame(&frame)==kResultOk,"set frame");
 bool attached=false;
 auto cleanup=[&]{if(attached){view->removed();attached=false;}view->setFrame(nullptr);controller->setComponentHandler(nullptr);[window orderOut:nil];};
 try{
  check(view->attached((__bridge void*)parent,kPlatformTypeNSView)==kResultOk,"attach Cocoa editor");attached=true;
  pump();check(parent.subviews.count>0,"native editor child");
  NSView* child=parent.subviews.firstObject;
  check(!child.hidden&&std::abs(child.bounds.size.width-720)<1&&std::abs(child.bounds.size.height-400)<1,"native geometry");
  [child setNeedsDisplay:YES];[child displayIfNeeded];pump();
  const auto before=controller->getParamNormalized(slider.id);
  mouse(window,parent,NSEventTypeLeftMouseDown,93);
  mouse(window,parent,NSEventTypeLeftMouseDragged,137);
  mouse(window,parent,NSEventTypeLeftMouseUp,137);pump();
  check(edits.begins==1&&edits.performs>=1&&edits.ends==1&&edits.id==slider.id,"balanced bound gesture");
  check(std::isfinite(edits.value)&&edits.value>=0&&edits.value<=1&&std::abs(before-edits.value)>.05,"normalized value changed");
  check(std::abs(controller->getParamNormalized(slider.id)-edits.value)<1e-6,"controller reflects edit");
  if(argc>1&&std::string(argv[1])=="--hidpi"){
   const auto actual=window.backingScaleFactor;
   NSRect backing=[child convertRectToBacking:child.bounds];
   check(std::abs(backing.size.width-720*actual)<1&&std::abs(backing.size.height-400*actual)<1,"actual backing geometry");
   std::cout<<"Actual Cocoa backing scale "<<actual<<"\n";
   for(CGFloat scale:{1.5,2.0}){
    // Offscreen bitmap context forces raster scale without changing monitor settings.
    const size_t width=size_t(720*scale),height=size_t(400*scale);
    auto color=CGColorSpaceCreateDeviceRGB();
    auto ctx=CGBitmapContextCreate(nullptr,width,height,8,width*4,color,kCGImageAlphaPremultipliedLast);
    CGColorSpaceRelease(color);check(ctx!=nullptr,"scaled bitmap");
    CGContextScaleCTM(ctx,scale,scale);
    [NSGraphicsContext saveGraphicsState];
    [NSGraphicsContext setCurrentContext:[NSGraphicsContext graphicsContextWithCGContext:ctx flipped:child.isFlipped]];
    [child displayRectIgnoringOpacity:child.bounds inContext:[NSGraphicsContext currentContext]];
    [NSGraphicsContext restoreGraphicsState];
    check(CGBitmapContextGetWidth(ctx)==width&&CGBitmapContextGetHeight(ctx)==height,"forced raster size");
    CGContextRelease(ctx);
    ViewRect logical{};check(view->getSize(&logical)==kResultOk&&logical.right-logical.left==720&&logical.bottom-logical.top==400,"logical Cocoa geometry");
    std::cout<<"PASS offscreen raster scale "<<scale<<" "<<width<<"x"<<height<<"\n";
   }
  }
  cleanup();
 }catch(...){cleanup();throw;}
 view=nullptr;check(controller->terminate()==kResultOk,"terminate controller");controller=nullptr;module.reset();host=nullptr;
 std::cout<<"Cocoa native editor child and parameter gesture verified.\n";return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<'\n';return 1;}}}
