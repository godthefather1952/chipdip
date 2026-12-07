#import <Cocoa/Cocoa.h>
#include "standalone_session.hpp"
#include "native_ui_cocoa.hpp"
#include "generated_layout.hpp"
#include <iostream>
namespace standalone {
struct CocoaWindowAdapter{
 Session& session;
 unsigned index(std::uint32_t id)const{for(unsigned i=0;i<generated::params.size();++i)if(generated::params[i].id==id)return i;return generated::params.size();}
 bool begin(std::uint32_t id){return index(id)<generated::params.size();}
 double read(std::uint32_t id){auto i=index(id);if(i==generated::params.size())return 0;auto p=generated::params[i];return chipdip::ui::clamp((session.read(i)-p.min)/(p.max-p.min));}
 void perform(std::uint32_t id,double v){auto i=index(id);if(i<generated::params.size()){auto p=generated::params[i];session.set(i,p.min+(p.max-p.min)*chipdip::ui::clamp(v));}}
 void end(std::uint32_t){}
};

struct CocoaWindow {
 SnapshotSlot slot;
 explicit CocoaWindow(bool test):slot(test){}
 Session session; CocoaWindowAdapter adapter{session}; chipdip::ui::Surface surface{generated::canvas};
 std::vector<std::string> inputs,outputs; unsigned input=0,output=0; std::string status="Stopped";
 static constexpr int offset=320;
 void click(int x,int y){
 if(x<20||x>620)return;
 if(y>=294&&y<319){if(x<=200)status=slot.save(session);else if(x<=390)status=slot.load(session);return;}
 if(!session.running()&&y>=40&&y<72)input=(input+1)%inputs.size();
 else if(!session.running()&&y>=82&&y<114)output=(output+1)%outputs.size();
 else if(x<=200&&y>=125&&y<160){if(session.running()){session.stop();status="Stopped";}else status=session.start(input,output)?"Running":"Device start failed";}
 }
};

}
@interface CHIPDIPStandaloneView : NSView
@property(nonatomic,assign) standalone::CocoaWindow* state;
@end
@implementation CHIPDIPStandaloneView
- (BOOL)isFlipped{return YES;}
- (void)drawRect:(NSRect)dirty{
 auto& s=*self.state;
 auto controls=std::vector<chipdip::ui::Control>(generated::canvas.controls.begin(),generated::canvas.controls.end());
 for(auto& q:controls)q.y+=320;auto canvas=generated::canvas;canvas.controls=controls;
 chipdip::ui::paintCocoa(self.bounds,canvas,s.adapter);
 auto rect=[](int x,int y,int w,int h,unsigned c){[[NSColor colorWithSRGBRed:((c>>16)&255)/255. green:((c>>8)&255)/255. blue:(c&255)/255. alpha:1] setFill];NSRectFill(NSMakeRect(x,y,w,h));};
 auto label=[](int x,int y,const std::string& t){NSString* str=[[[NSString alloc] initWithBytes:t.data() length:t.size() encoding:NSUTF8StringEncoding] autorelease];[str drawAtPoint:NSMakePoint(x,y) withAttributes:@{NSForegroundColorAttributeName:NSColor.whiteColor}];};
 rect(0,0,640,320,0x18191c);label(20,10,"CHIPDIP Standalone - 48 kHz stereo");
 rect(20,40,600,32,0x333438);label(30,48,"Input: "+s.inputs[s.input]+" (click to cycle)");
 rect(20,82,600,32,0x333438);label(30,90,"Output: "+s.outputs[s.output]+" (click to cycle)");
 rect(20,125,180,35,s.session.running()?0x8b3333:0x32774a);label(35,135,s.session.running()?"STOP AUDIO":"START AUDIO");label(220,135,s.status);
 auto m=s.session.meters();for(int i=0;i<4;++i){int y=180+i*30;label(20,y,i==0?"IN L":i==1?"IN R":i==2?"OUT L":"OUT R");rect(90,y,500,16,0x333438);rect(90,y,int(500*std::clamp(m[i],0.f,1.f)),16,0xe5c34b);}
 rect(20,294,180,25,0x333438);label(30,298,"Save session");rect(210,294,180,25,0x333438);label(220,298,"Load session");label(400,298,"Local snapshot");
}
- (void)mouseDown:(NSEvent*)e{auto& s=*self.state;auto p=[self convertPoint:e.locationInWindow fromView:nil];if(p.y>=320)s.surface.down(s.adapter,{p.x,p.y-320});else s.click(int(p.x),int(p.y));[self setNeedsDisplay:YES];}
- (void)mouseDragged:(NSEvent*)e{auto& s=*self.state;auto p=[self convertPoint:e.locationInWindow fromView:nil];s.surface.move(s.adapter,{p.x,p.y-320});[self setNeedsDisplay:YES];}
- (void)mouseUp:(NSEvent*)e{auto& s=*self.state;s.surface.up(s.adapter);[self setNeedsDisplay:YES];}
@end
namespace standalone {
int windowCocoa(bool test){@autoreleasepool{
 [NSApplication sharedApplication];[NSApp setActivationPolicy:NSApplicationActivationPolicyRegular];[NSApp finishLaunching];
 CocoaWindow s(test);if(!test)s.session.enumerate();s.inputs=s.session.names(true);s.outputs=s.session.names(false);
 NSRect bounds=NSMakeRect(0,0,std::max(640,generated::canvas.width),320+generated::canvas.height);
 NSWindow* w=[[NSWindow alloc] initWithContentRect:bounds styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable backing:NSBackingStoreBuffered defer:NO];
 [w setReleasedWhenClosed:NO];[w setTitle:@"CHIPDIP Standalone"];
 CHIPDIPStandaloneView* v=[[CHIPDIPStandaloneView alloc] initWithFrame:bounds];v.state=&s;[w setContentView:v];[w makeKeyAndOrderFront:nil];
 auto send=[&](NSEventType type,int x,int y){NSPoint p=[v convertPoint:NSMakePoint(x,y) toView:nil];NSEvent* e=[NSEvent mouseEventWithType:type location:p modifierFlags:0 timestamp:0 windowNumber:w.windowNumber context:nil eventNumber:1 clickCount:1 pressure:1];switch(type){case NSEventTypeLeftMouseDown:[v mouseDown:e];break;case NSEventTypeLeftMouseDragged:[v mouseDragged:e];break;case NSEventTypeLeftMouseUp:[v mouseUp:e];break;default:break;}};
 auto click=[&](){send(NSEventTypeLeftMouseDown,50,140);send(NSEventTypeLeftMouseUp,50,140);};
 bool passed=false;float before=0;unsigned ticks=0;std::array<float,512> in{},out{};for(unsigned i=0;i<256;++i){in[2*i]=.1f;in[2*i+1]=-.2f;}
 if(test){click();if(!s.session.running()){std::cerr<<"FAIL Cocoa start event did not start session\n";[w orderOut:nil];}}
 while(w.isVisible){@autoreleasepool{
 NSEvent* e;while((e=[NSApp nextEventMatchingMask:NSEventMaskAny untilDate:[NSDate distantPast] inMode:NSDefaultRunLoopMode dequeue:YES]))[NSApp sendEvent:e];
 if(!w.isVisible)break;
 if(s.session.running()&&s.input==0)s.session.tick(in.data(),out.data(),256);
 [v setNeedsDisplay:YES];[v displayIfNeeded];++ticks;
 if(test&&ticks==20){auto m=s.session.meters();before=m[2];passed=s.session.running()&&m[0]>.09f&&m[1]>.19f&&m[2]>.04f&&m[3]>.09f;
 for(const auto& q:generated::canvas.controls)if(q.kind==chipdip::ui::Kind::slider){int x=q.x+48,y=q.y+320;send(NSEventTypeLeftMouseDown,x,y+16);send(NSEventTypeLeftMouseDragged,x,y+12);send(NSEventTypeLeftMouseUp,x,y+12);break;}}
 if(test&&ticks==40){const auto after=s.session.meters()[2];double change=(before>0&&after>0)?20*std::log10(after/before):0.;std::cout<<"Cocoa peaks before="<<before<<" after="<<after<<" running="<<s.session.running()<<"\n";passed=passed&&before>0&&after>0;std::cout<<"Measured gain change "<<change<<" dB\n";passed=passed&&std::abs(change-18.)<.1;click();}
 if(test&&ticks==42){passed=passed&&!s.session.running()&&s.session.meters()==std::array<float,4>{};const double saved=s.session.read(0);send(NSEventTypeLeftMouseDown,50,305);send(NSEventTypeLeftMouseUp,50,305);passed=passed&&s.status=="Session saved";s.session.set(0,generated::params[0].min);send(NSEventTypeLeftMouseDown,240,305);send(NSEventTypeLeftMouseUp,240,305);passed=passed&&s.status=="Session loaded"&&s.session.read(0)==saved;if(passed)std::cout<<"PASS GUI session snapshot restore\n";click();}
 if(test&&ticks==62){passed=passed&&s.session.running()&&s.session.meters()[2]>.04f;click();passed=passed&&!s.session.running();break;}
 [NSThread sleepForTimeInterval:.016];
 }}
 s.session.stop();v.state=nullptr;[w orderOut:nil];[w setContentView:nil];[v release];[w close];[w release];
 if(test&&passed)std::cout<<"PASS Cocoa window start/stop, shared slider drag, measured null-loopback gain and restart\n";
 return test&&!passed?1:0;
}}
}
