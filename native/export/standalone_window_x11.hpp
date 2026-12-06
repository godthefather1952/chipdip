#pragma once
#include "standalone_session.hpp"
#include <X11/Xlib.h>
#include <X11/keysym.h>
#include <chrono>
#include <thread>
namespace standalone {
inline int windowX11(bool test){
 Session session;if(!test)session.enumerate();
 auto inputs=session.names(true),outputs=session.names(false);
 unsigned input=0,output=0;std::string status="Stopped";
 Display* d=XOpenDisplay(nullptr);if(!d)return 1;
 int screen=DefaultScreen(d);Window w=XCreateSimpleWindow(d,RootWindow(d,screen),0,0,640,320,0,0,0x18191c);
 GC gc=XCreateGC(d,w,0,nullptr);XStoreName(d,w,"CHIPDIP Standalone");
 Atom close=XInternAtom(d,"WM_DELETE_WINDOW",False);XSetWMProtocols(d,w,&close,1);
 XSelectInput(d,w,ExposureMask|ButtonPressMask|KeyPressMask|StructureNotifyMask);XMapWindow(d,w);
 auto rect=[&](int x,int y,int width,int height,unsigned color){XSetForeground(d,gc,color);XFillRectangle(d,w,gc,x,y,width,height);};
 auto label=[&](int x,int y,const std::string& s){XSetForeground(d,gc,0xffffff);XDrawString(d,w,gc,x,y,s.data(),int(s.size()));};
 auto draw=[&](){rect(0,0,640,320,0x18191c);label(20,25,"CHIPDIP Standalone - 48 kHz stereo");
 rect(20,40,600,32,0x333438);label(30,61,"Input: "+inputs[input]+"  (click to cycle)");
 rect(20,82,600,32,0x333438);label(30,103,"Output: "+outputs[output]+"  (click to cycle)");
 rect(20,125,180,35,session.running()?0x8b3333:0x32774a);label(35,147,session.running()?"STOP AUDIO":"START AUDIO");label(220,147,status);
 auto m=session.meters();for(int i=0;i<4;++i){int y=180+i*30;label(20,y+13,i==0?"IN L":i==1?"IN R":i==2?"OUT L":"OUT R");rect(90,y,500,16,0x333438);rect(90,y,int(500*std::clamp(m[i],0.f,1.f)),16,0xe5c34b);}XFlush(d);};
 auto click=[&](int x,int y){if(x<20||x>620)return;if(!session.running()&&y>=40&&y<72)input=(input+1)%inputs.size();else if(!session.running()&&y>=82&&y<114)output=(output+1)%outputs.size();else if(x<=200&&y>=125&&y<160){if(session.running()){session.stop();status="Stopped";}else status=session.start(input,output)?"Running":"Device start failed";}};
 auto sendClick=[&](){XEvent e{};e.xbutton.type=ButtonPress;e.xbutton.display=d;e.xbutton.window=w;e.xbutton.button=Button1;e.xbutton.x=50;e.xbutton.y=140;XSendEvent(d,w,False,ButtonPressMask,&e);XSync(d,False);};
 bool done=false,passed=false;unsigned ticks=0;std::array<float,512> in{},out{};for(unsigned i=0;i<256;++i){in[2*i]=.1f;in[2*i+1]=-.2f;}
 if(test)sendClick();
 while(!done){while(XPending(d)){XEvent e;XNextEvent(d,&e);if(e.type==ButtonPress)click(e.xbutton.x,e.xbutton.y);if(e.type==ClientMessage&&Atom(e.xclient.data.l[0])==close)done=true;if(e.type==KeyPress&&XLookupKeysym(&e.xkey,0)==XK_Escape)done=true;}
 if(session.running()&&input==0)session.tick(in.data(),out.data(),256);
 draw();++ticks;
 if(test&&ticks==20){auto m=session.meters();passed=session.running()&&m[0]>.09f&&m[1]>.19f&&m[2]>.04f&&m[3]>.09f;sendClick();}
 if(test&&ticks==22){passed=passed&&!session.running()&&session.meters()==std::array<float,4>{};done=true;}
 std::this_thread::sleep_for(std::chrono::milliseconds(16));}
 session.stop();XFreeGC(d,gc);XDestroyWindow(d,w);XCloseDisplay(d);
 if(test&&passed)std::cout<<"PASS X11 window start/stop clicks and live null-loopback meters\n";
 return test&&!passed?1:0;
}
}
