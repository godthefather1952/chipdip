#pragma once
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#include <windowsx.h>
#include "standalone_session.hpp"
#include "native_ui_win32.hpp"
#include "generated_layout.hpp"
#include <iostream>
#include <chrono>
#include <thread>
namespace standalone {
struct WinWindowAdapter{
 Session& session;
 unsigned index(std::uint32_t id)const{for(unsigned i=0;i<generated::params.size();++i)if(generated::params[i].id==id)return i;return generated::params.size();}
 bool begin(std::uint32_t id){return index(id)<generated::params.size();}
 double read(std::uint32_t id){auto i=index(id);if(i==generated::params.size())return 0;auto p=generated::params[i];return chipdip::ui::clamp((session.read(i)-p.min)/(p.max-p.min));}
 void perform(std::uint32_t id,double v){auto i=index(id);if(i<generated::params.size()){auto p=generated::params[i];session.set(i,p.min+(p.max-p.min)*chipdip::ui::clamp(v));}}
 void end(std::uint32_t){}
};

struct WinWindow {
 SnapshotSlot slot;
 explicit WinWindow(bool test):slot(test){}
 Session session; WinWindowAdapter adapter{session}; chipdip::ui::Surface surface{generated::canvas};
 std::vector<std::string> inputs,outputs; unsigned input=0,output=0; std::string status="Stopped";
 static constexpr int offset=320;
 void click(int x,int y){
 if(x<20||x>620)return;
 if(y>=294&&y<319){if(x<=200)status=slot.save(session);else if(x<=390)status=slot.load(session);return;}
 if(!session.running()&&y>=40&&y<72)input=(input+1)%inputs.size();
 else if(!session.running()&&y>=82&&y<114)output=(output+1)%outputs.size();
 else if(x<=200&&y>=125&&y<160){if(session.running()){session.stop();status="Stopped";}else status=session.start(input,output)?"Running":"Device start failed";}
 }
 void paint(HWND w,HDC dc){
 auto controls=std::vector<chipdip::ui::Control>(generated::canvas.controls.begin(),generated::canvas.controls.end());
 for(auto& q:controls)q.y+=offset;auto canvas=generated::canvas;canvas.controls=controls;
 chipdip::ui::paintWin32(w,dc,canvas,adapter);
 auto rect=[&](int x,int y,int width,int height,unsigned c){RECT r{x,y,x+width,y+height};auto b=CreateSolidBrush(chipdip::ui::nativeRgb(c));FillRect(dc,&r,b);DeleteObject(b);};
 auto label=[&](int x,int y,const std::string& s){TextOutA(dc,x,y,s.data(),int(s.size()));};
 rect(0,0,640,320,0x18191c);label(20,10,"CHIPDIP Standalone - 48 kHz stereo");
 rect(20,40,600,32,0x333438);label(30,48,"Input: "+inputs[input]+" (click to cycle)");
 rect(20,82,600,32,0x333438);label(30,90,"Output: "+outputs[output]+" (click to cycle)");
 rect(20,125,180,35,session.running()?0x8b3333:0x32774a);label(35,135,session.running()?"STOP AUDIO":"START AUDIO");label(220,135,status);
 label(20,163,"Block peak (gold) / RMS (white marker)");
 auto m=session.meters(),r=session.rmsMeters();for(int i=0;i<4;++i){int y=180+i*30;label(20,y,i==0?"IN L":i==1?"IN R":i==2?"OUT L":"OUT R");rect(90,y,500,16,0x333438);rect(90,y,int(500*std::clamp(m[i],0.f,1.f)),16,0xe5c34b);if(r[i]>0)rect(90+int(498*std::clamp(r[i],0.f,1.f)),y,2,16,0xffffff);}
 rect(20,294,180,25,0x333438);label(30,298,"Save session");rect(210,294,180,25,0x333438);label(220,298,"Load session");label(400,298,"Local snapshot");
 }
 static LRESULT CALLBACK proc(HWND w,UINT msg,WPARAM wp,LPARAM lp){
 if(msg==WM_NCCREATE)SetWindowLongPtrW(w,GWLP_USERDATA,reinterpret_cast<LONG_PTR>(reinterpret_cast<CREATESTRUCTW*>(lp)->lpCreateParams));
 auto* s=reinterpret_cast<WinWindow*>(GetWindowLongPtrW(w,GWLP_USERDATA));if(!s)return DefWindowProcW(w,msg,wp,lp);
 int x=GET_X_LPARAM(lp),y=GET_Y_LPARAM(lp);
 switch(msg){
 case WM_PAINT:{PAINTSTRUCT ps;auto dc=BeginPaint(w,&ps);s->paint(w,dc);EndPaint(w,&ps);return 0;}
 case WM_LBUTTONDOWN:if(y>=offset){SetCapture(w);s->surface.down(s->adapter,{double(x),double(y-offset)});}else s->click(x,y);return 0;
 case WM_MOUSEMOVE:if(wp&MK_LBUTTON)s->surface.move(s->adapter,{double(x),double(y-offset)});return 0;
 case WM_LBUTTONUP:s->surface.up(s->adapter);if(GetCapture()==w)ReleaseCapture();return 0;
 case WM_CAPTURECHANGED:s->surface.cancel(s->adapter);return 0;
 case WM_CLOSE:DestroyWindow(w);return 0;
 case WM_DESTROY:s->session.stop();PostQuitMessage(0);return 0;
 default:return DefWindowProcW(w,msg,wp,lp);}
 }
};
inline int windowWin32(bool test){
 WinWindow s(test);if(!test)s.session.enumerate();s.inputs=s.session.names(true);s.outputs=s.session.names(false);
 auto h=GetModuleHandleW(nullptr);WNDCLASSW wc{};wc.lpfnWndProc=WinWindow::proc;wc.hInstance=h;wc.lpszClassName=L"ChipdipStandaloneWindow";wc.hCursor=LoadCursorW(nullptr,MAKEINTRESOURCEW(32512));
 if(!RegisterClassW(&wc))return 1;
 RECT rc{0,0,std::max(640,generated::canvas.width),320+generated::canvas.height};AdjustWindowRect(&rc,WS_OVERLAPPEDWINDOW,FALSE);
 auto w=CreateWindowExW(0,wc.lpszClassName,L"CHIPDIP Standalone",WS_OVERLAPPEDWINDOW,CW_USEDEFAULT,CW_USEDEFAULT,rc.right-rc.left,rc.bottom-rc.top,nullptr,nullptr,h,&s);
 if(!w){UnregisterClassW(wc.lpszClassName,h);return 1;}ShowWindow(w,SW_SHOW);UpdateWindow(w);
 auto click=[&](int x=50,int y=140){SendMessageW(w,WM_LBUTTONDOWN,MK_LBUTTON,MAKELPARAM(x,y));SendMessageW(w,WM_LBUTTONUP,0,MAKELPARAM(x,y));};
 bool done=false,passed=false;float before=0;unsigned ticks=0;std::array<float,512> in{},out{};for(unsigned i=0;i<256;++i){in[2*i]=.1f;in[2*i+1]=-.2f;}
 if(test)click();
 while(!done){MSG m;while(PeekMessageW(&m,nullptr,0,0,PM_REMOVE)){if(m.message==WM_QUIT){done=true;break;}TranslateMessage(&m);DispatchMessageW(&m);}if(done)break;
 if(s.session.running()&&s.input==0)s.session.tick(in.data(),out.data(),256);
 InvalidateRect(w,nullptr,FALSE);UpdateWindow(w);++ticks;
 if(test&&ticks==20){auto p=s.session.meters();before=p[2];passed=s.session.running()&&p[0]>.09f&&p[1]>.19f&&p[2]>.04f&&p[3]>.09f;
 for(const auto& q:generated::canvas.controls)if(q.kind==chipdip::ui::Kind::slider){int x=q.x+48,y=q.y+320;SendMessageW(w,WM_LBUTTONDOWN,MK_LBUTTON,MAKELPARAM(x,y+16));SendMessageW(w,WM_MOUSEMOVE,MK_LBUTTON,MAKELPARAM(x,y+12));SendMessageW(w,WM_LBUTTONUP,0,MAKELPARAM(x,y+12));break;}}
 if(test&&ticks==40){double change=20*std::log10(s.session.meters()[2]/before);std::cout<<"Measured gain change "<<change<<" dB\n";passed=passed&&std::abs(change-18.)<.1;click();}
 if(test&&ticks==42){passed=passed&&!s.session.running()&&s.session.meters()==std::array<float,4>{};const double saved=s.session.read(0);click(50,305);passed=passed&&s.status=="Session saved";s.session.set(0,generated::params[0].min);click(240,305);passed=passed&&s.status=="Session loaded"&&s.session.read(0)==saved;if(passed)std::cout<<"PASS GUI session snapshot restore\n";click();}
 if(test&&ticks==62){passed=passed&&s.session.running()&&s.session.meters()[2]>.04f;click();passed=passed&&!s.session.running();done=true;}
 std::this_thread::sleep_for(std::chrono::milliseconds(16));}
 s.session.stop();if(IsWindow(w))DestroyWindow(w);UnregisterClassW(wc.lpszClassName,h);
 if(test&&passed)std::cout<<"PASS Win32 window start/stop, shared slider drag, measured null-loopback gain and restart\n";
 return test&&!passed?1:0;
}
}
