#pragma once
#include "standalone_session.hpp"
#include "native_ui_x11.hpp"
#include "generated_layout.hpp"
#include <X11/Xlib.h>
#include <X11/keysym.h>
#include <chrono>
#include <thread>
namespace standalone {
struct WindowAdapter{
 Session& session;
 unsigned index(std::uint32_t id)const{for(unsigned i=0;i<generated::params.size();++i)if(generated::params[i].id==id)return i;return generated::params.size();}
 bool begin(std::uint32_t id){return index(id)<generated::params.size();}
 double read(std::uint32_t id){auto i=index(id);if(i==generated::params.size())return 0;auto p=generated::params[i];return chipdip::ui::clamp((session.read(i)-p.min)/(p.max-p.min));}
 void perform(std::uint32_t id,double v){auto i=index(id);if(i<generated::params.size()){auto p=generated::params[i];session.set(i,p.min+(p.max-p.min)*chipdip::ui::clamp(v));}}
 void end(std::uint32_t){}
};
inline int windowX11(bool test){
 Session session;SnapshotSlot slot(test);if(!test)session.enumerate();WindowAdapter adapter{session};chipdip::ui::Surface surface{generated::canvas};const int offset=320;
 auto inputs=session.names(true),outputs=session.names(false);
 unsigned input=0,output=0;std::string status="Stopped";
 Display* d=XOpenDisplay(nullptr);if(!d)return 1;
 int screen=DefaultScreen(d);Window w=XCreateSimpleWindow(d,RootWindow(d,screen),0,0,std::max(640,generated::canvas.width),320+generated::canvas.height,0,0,0x18191c);
 GC gc=XCreateGC(d,w,0,nullptr);XStoreName(d,w,"CHIPDIP Standalone");
 Atom close=XInternAtom(d,"WM_DELETE_WINDOW",False);XSetWMProtocols(d,w,&close,1);
 XSelectInput(d,w,ExposureMask|ButtonPressMask|ButtonReleaseMask|PointerMotionMask|KeyPressMask|StructureNotifyMask);XMapWindow(d,w);
 auto rect=[&](int x,int y,int width,int height,unsigned color){XSetForeground(d,gc,color);XFillRectangle(d,w,gc,x,y,width,height);};
 auto label=[&](int x,int y,const std::string& s){XSetForeground(d,gc,0xffffff);XDrawString(d,w,gc,x,y,s.data(),int(s.size()));};
 auto draw=[&](){if(generated::canvas.enabled){XSetTSOrigin(d,gc,0,offset);auto controls=std::vector<chipdip::ui::Control>(generated::canvas.controls.begin(),generated::canvas.controls.end());for(auto& q:controls)q.y+=offset;auto canvas=generated::canvas;canvas.height+=offset;canvas.controls=controls;chipdip::ui::paintX11(d,w,gc,canvas,adapter);}rect(0,0,640,320,0x18191c);label(20,25,"CHIPDIP Standalone - 48 kHz stereo");
 rect(20,40,600,32,0x333438);label(30,61,"Input: "+inputs[input]+"  (click to cycle)");
 rect(20,82,600,32,0x333438);label(30,103,"Output: "+outputs[output]+"  (click to cycle)");
 rect(20,125,180,35,session.running()?0x8b3333:0x32774a);label(35,147,session.running()?"STOP AUDIO":"START AUDIO");label(220,147,status);
 auto m=session.meters();for(int i=0;i<4;++i){int y=180+i*30;label(20,y+13,i==0?"IN L":i==1?"IN R":i==2?"OUT L":"OUT R");rect(90,y,500,16,0x333438);rect(90,y,int(500*std::clamp(m[i],0.f,1.f)),16,0xe5c34b);}rect(20,294,180,25,0x333438);label(30,311,"Save session");rect(210,294,180,25,0x333438);label(220,311,"Load session");label(400,311,"Local snapshot");XFlush(d);};
 auto click=[&](int x,int y){if(x<20||x>620)return;if(y>=294&&y<319){if(x<=200)status=slot.save(session);else if(x<=390)status=slot.load(session);return;}
 if(!session.running()&&y>=40&&y<72)input=(input+1)%inputs.size();else if(!session.running()&&y>=82&&y<114)output=(output+1)%outputs.size();else if(x<=200&&y>=125&&y<160){if(session.running()){session.stop();status="Stopped";}else status=session.start(input,output)?"Running":"Device start failed";}};
 auto sendClick=[&](int x=50,int y=140,int type=ButtonPress){XEvent e{};e.xbutton.type=type;e.xbutton.display=d;e.xbutton.window=w;e.xbutton.button=Button1;e.xbutton.x=x;e.xbutton.y=y;XSendEvent(d,w,False,type==ButtonRelease?ButtonReleaseMask:ButtonPressMask,&e);XSync(d,False);};
 bool done=false,passed=false;float before=0;unsigned ticks=0;std::array<float,512> in{},out{};for(unsigned i=0;i<256;++i){in[2*i]=.1f;in[2*i+1]=-.2f;}
 if(test)sendClick();
 while(!done){while(XPending(d)){XEvent e;XNextEvent(d,&e);if(e.type==ButtonPress){if(e.xbutton.y>=offset)surface.down(adapter,{double(e.xbutton.x),double(e.xbutton.y-offset)});else click(e.xbutton.x,e.xbutton.y);}if(e.type==MotionNotify)surface.move(adapter,{double(e.xmotion.x),double(e.xmotion.y-offset)});if(e.type==ButtonRelease)surface.up(adapter);if(e.type==ClientMessage&&Atom(e.xclient.data.l[0])==close)done=true;if(e.type==KeyPress&&XLookupKeysym(&e.xkey,0)==XK_Escape)done=true;}
 if(session.running()&&input==0)session.tick(in.data(),out.data(),256);
 draw();++ticks;
 if(test&&ticks==20){auto m=session.meters();before=m[2];passed=session.running()&&m[0]>.09f&&m[1]>.19f&&m[2]>.04f&&m[3]>.09f;for(const auto& q:generated::canvas.controls)if(q.kind==chipdip::ui::Kind::slider){sendClick(q.x+48,q.y+offset+16);XEvent e{};e.xmotion.type=MotionNotify;e.xmotion.display=d;e.xmotion.window=w;e.xmotion.x=q.x+48;e.xmotion.y=q.y+offset+12;XSendEvent(d,w,False,PointerMotionMask,&e);sendClick(q.x+48,q.y+offset+12,ButtonRelease);break;}}if(test&&ticks==40){auto after=session.meters()[2];double change=20*std::log10(after/before);std::cout<<"Measured gain change "<<change<<" dB\n";passed=passed&&std::abs(change-18.)<.1;sendClick();}
 if(test&&ticks==42){passed=passed&&!session.running()&&session.meters()==std::array<float,4>{};const double saved=session.read(0);sendClick(50,305);XEvent saveEvent;XWindowEvent(d,w,ButtonPressMask,&saveEvent);click(saveEvent.xbutton.x,saveEvent.xbutton.y);passed=passed&&status=="Session saved";session.set(0,generated::params[0].min);sendClick(240,305);XEvent loadEvent;XWindowEvent(d,w,ButtonPressMask,&loadEvent);click(loadEvent.xbutton.x,loadEvent.xbutton.y);passed=passed&&status=="Session loaded"&&session.read(0)==saved;if(passed)std::cout<<"PASS GUI session snapshot restore\n";done=true;}
 std::this_thread::sleep_for(std::chrono::milliseconds(16));}
 session.stop();XFreeGC(d,gc);XDestroyWindow(d,w);XCloseDisplay(d);
 if(test&&passed)std::cout<<"PASS X11 window start/stop, shared slider drag and measured null-loopback gain\n";
 return test&&!passed?1:0;
}
}
