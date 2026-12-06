// Fixed generator template. All user content is represented by generated constants.
#include <clap/clap.h>
#include "generated_project.hpp"
#include "dsp.hpp"
#include "clap_edit_queue.hpp"
#include <array>
#include <atomic>
#include <bit>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <new>
#ifdef CHIPDIP_COCOA_GUI
#import <Cocoa/Cocoa.h>
#include "generated_layout.hpp"
@interface CHIPDIPClapView : NSView
@property(nonatomic,assign) void* instance;
@end
#endif
#ifdef _WIN32
#define NOMINMAX
#include <windows.h>
#include <windowsx.h>
#include "generated_layout.hpp"
#endif
#ifdef CHIPDIP_X11_GUI
#include <X11/Xlib.h>
#include "generated_layout.hpp"
#endif

namespace {
constexpr auto N=generated::params.size();
static_assert(N>=1&&N<=16);
static_assert(std::atomic<double>::is_always_lock_free);
const char* const features[]={CLAP_PLUGIN_FEATURE_AUDIO_EFFECT,CLAP_PLUGIN_FEATURE_STEREO,nullptr};
const clap_plugin_descriptor_t desc={CLAP_VERSION,generated::identity,generated::name,"CHIPDIP","","","","0.1","Generated DSP chain",features};
struct Instance{
 clap_plugin_t api{};
 chipdip::ui::EditQueue<> edits;
 const clap_host_t* host=nullptr;
 std::array<std::atomic<double>,N> values{};
 std::array<std::vector<chipdip::Stage>,2> chains;
#ifdef CHIPDIP_X11_GUI
 Display* display=nullptr; Window window=0; GC gc=nullptr;
 clap_id timer=CLAP_INVALID_ID;
 chipdip::ui::Surface surface{generated::canvas};
#endif
#ifdef CHIPDIP_COCOA_GUI
 CHIPDIPClapView* view=nil;
 chipdip::ui::Surface surface{generated::canvas};
#endif
#ifdef _WIN32
 HWND hwnd=nullptr; bool guiCreated=false;
 chipdip::ui::Surface surface{generated::canvas};
#endif
 bool active=false,processing=false;
 uint32_t maxFrames=0;
 Instance(){for(size_t i=0;i<N;++i)values[i].store(generated::params[i].initial,std::memory_order_relaxed);}
};
Instance& s(const clap_plugin_t* p){return *static_cast<Instance*>(p->plugin_data);}
size_t index(clap_id id){for(size_t i=0;i<N;++i)if(generated::params[i].id==id)return i;return N;}
bool valid(size_t i,double v){return i<N&&std::isfinite(v)&&v>=generated::params[i].min&&v<=generated::params[i].max;}
void event(Instance& x,const clap_event_header_t* h){
 if(!h||h->space_id!=CLAP_CORE_EVENT_SPACE_ID||h->type!=CLAP_EVENT_PARAM_VALUE||h->size<sizeof(clap_event_param_value_t))return;
 const auto& e=*reinterpret_cast<const clap_event_param_value_t*>(h);const auto i=index(e.param_id);
 if(i<N&&e.note_id==-1&&e.port_index==-1&&e.channel==-1&&e.key==-1&&valid(i,e.value))x.values[i].store(e.value,std::memory_order_relaxed);
}
uint32_t CLAP_ABI portCount(const clap_plugin_t*,bool){return 1;}
bool CLAP_ABI portInfo(const clap_plugin_t*,uint32_t i,bool input,clap_audio_port_info_t* p){
 if(i||!p)return false;*p={};p->id=input?0:1;p->flags=CLAP_AUDIO_PORT_IS_MAIN|CLAP_AUDIO_PORT_SUPPORTS_64BITS|CLAP_AUDIO_PORT_REQUIRES_COMMON_SAMPLE_SIZE;
 p->channel_count=2;p->port_type=CLAP_PORT_STEREO;p->in_place_pair=input?1:0;std::snprintf(p->name,sizeof(p->name),"%s",input?"Stereo In":"Stereo Out");return true;
}
const clap_plugin_audio_ports_t ports={portCount,portInfo};
uint32_t CLAP_ABI paramCount(const clap_plugin_t*){return static_cast<uint32_t>(N);}
bool CLAP_ABI paramInfo(const clap_plugin_t*,uint32_t i,clap_param_info_t* info){
 if(i>=N||!info)return false;*info={};info->id=generated::params[i].id;info->flags=CLAP_PARAM_IS_AUTOMATABLE;
 std::snprintf(info->name,sizeof(info->name),"%s",generated::params[i].name);
 info->min_value=generated::params[i].min;info->max_value=generated::params[i].max;info->default_value=generated::params[i].initial;return true;
}
bool CLAP_ABI getValue(const clap_plugin_t* p,clap_id id,double* v){auto i=index(id);if(i==N||!v)return false;*v=s(p).values[i].load(std::memory_order_relaxed);return true;}
bool CLAP_ABI valueText(const clap_plugin_t*,clap_id id,double v,char* out,uint32_t n){const auto i=index(id);if(!valid(i,v)||!out||!n)return false;int r=std::snprintf(out,n,"%.2f %s",v,generated::params[i].unit);return r>=0&&static_cast<uint32_t>(r)<n;}
bool CLAP_ABI textValue(const clap_plugin_t*,clap_id id,const char* text,double* v){
 const auto i=index(id);if(i==N||!text||!v)return false;double x;int consumed=0;
 if(std::sscanf(text," %lf %n",&x,&consumed)!=1||!valid(i,x))return false;
 if(text[consumed]&&std::strcmp(text+consumed,generated::params[i].unit))return false;*v=x;return true;
}
// Called only by the serialized CLAP process/flush consumer.
void drainEdits(Instance& x,const clap_output_events_t* out) noexcept {
 if(!out||!out->try_push)return;
 x.edits.drain([&](chipdip::ui::Edit e) noexcept {
  using chipdip::ui::EditKind;
  if(e.kind==EditKind::value){
   auto i=index(e.id);if(!valid(i,e.value))return true;
   clap_event_param_value_t v{};v.header={sizeof(v),0,CLAP_CORE_EVENT_SPACE_ID,CLAP_EVENT_PARAM_VALUE,CLAP_EVENT_IS_LIVE};
   v.param_id=e.id;v.note_id=-1;v.port_index=-1;v.channel=-1;v.key=-1;v.value=e.value;
   if(!out->try_push(out,&v.header))return false;
   x.values[i].store(e.value,std::memory_order_relaxed);return true;
  }
  clap_event_param_gesture_t v{};v.header={sizeof(v),0,CLAP_CORE_EVENT_SPACE_ID,static_cast<uint16_t>(e.kind==EditKind::begin?CLAP_EVENT_PARAM_GESTURE_BEGIN:CLAP_EVENT_PARAM_GESTURE_END),CLAP_EVENT_IS_LIVE};
  v.param_id=e.id;return out->try_push(out,&v.header);
 });
}
void CLAP_ABI flush(const clap_plugin_t* p,const clap_input_events_t* in,const clap_output_events_t* out){if(in)for(uint32_t i=0;i<in->size(in);++i)event(s(p),in->get(in,i));drainEdits(s(p),out);}
const clap_plugin_params_t params={paramCount,paramInfo,getValue,valueText,textValue,flush};
// Stable portable state: magic, per-parameter ID and IEEE754 little-endian value.
constexpr size_t stateBytes=8+N*12;
using State=std::array<uint8_t,stateBytes>;
void put(State& b,size_t offset,uint64_t v,size_t count){for(size_t i=0;i<count;++i)b[offset+i]=static_cast<uint8_t>(v>>(8*i));}
uint64_t take(const State& b,size_t offset,size_t count){uint64_t v=0;for(size_t i=0;i<count;++i)v|=uint64_t(b[offset+i])<<(8*i);return v;}
bool CLAP_ABI save(const clap_plugin_t* p,const clap_ostream_t* stream){
 if(!stream||!stream->write)return false;State b{};put(b,0,0x31504443,4);put(b,4,N,4);
 for(size_t i=0;i<N;++i){put(b,8+12*i,generated::params[i].id,4);put(b,12+12*i,std::bit_cast<uint64_t>(s(p).values[i].load(std::memory_order_relaxed)),8);}
 size_t at=0;while(at<b.size()){auto n=stream->write(stream,b.data()+at,b.size()-at);if(n<=0||static_cast<uint64_t>(n)>b.size()-at)return false;at+=static_cast<size_t>(n);}return true;
}
bool CLAP_ABI load(const clap_plugin_t* p,const clap_istream_t* stream){
 if(!stream||!stream->read)return false;State b{};size_t at=0;
 while(at<b.size()){auto n=stream->read(stream,b.data()+at,b.size()-at);if(n<=0||static_cast<uint64_t>(n)>b.size()-at)return false;at+=static_cast<size_t>(n);}
 if(take(b,0,4)!=0x31504443||take(b,4,4)!=N)return false;
 std::array<double,N> values{};
 for(size_t i=0;i<N;++i){if(take(b,8+12*i,4)!=generated::params[i].id)return false;values[i]=std::bit_cast<double>(take(b,12+12*i,8));if(!valid(i,values[i]))return false;}
 auto& x=s(p);for(size_t i=0;i<N;++i)x.values[i].store(values[i],std::memory_order_relaxed);
 if(x.host&&x.host->get_extension){const auto* hp=static_cast<const clap_host_params_t*>(x.host->get_extension(x.host,CLAP_EXT_PARAMS));if(hp&&hp->rescan)hp->rescan(x.host,CLAP_PARAM_RESCAN_VALUES);}
 return true;
}
const clap_plugin_state_t state={save,load};
bool CLAP_ABI init(const clap_plugin_t*){return true;}
 #if defined(CHIPDIP_X11_GUI) || defined(_WIN32) || defined(CHIPDIP_COCOA_GUI)
void CLAP_ABI guiDestroy(const clap_plugin_t* p);
#endif
void CLAP_ABI destroy(const clap_plugin_t* p){
#if defined(CHIPDIP_X11_GUI) || defined(_WIN32) || defined(CHIPDIP_COCOA_GUI)
 guiDestroy(p);
#endif
 delete &s(p);}
bool CLAP_ABI activate(const clap_plugin_t* p,double sr,uint32_t min,uint32_t max){
 auto& x=s(p);if(x.active||!std::isfinite(sr)||sr<8000||sr>192000||!min||min>max)return false;
 for(const auto& q:generated::params)if((!std::strcmp(q.kind,"lowpass")||!std::strcmp(q.kind,"highpass"))&&q.max>=sr/2)return false;
 try{for(auto& chain:x.chains){chain.clear();chain.reserve(N);for(size_t i=0;i<N;++i)chain.emplace_back(generated::params[i].kind,x.values[i].load(std::memory_order_relaxed),sr);}}catch(...){for(auto& chain:x.chains)chain.clear();return false;}
 x.maxFrames=max;x.active=true;return true;
}
void CLAP_ABI deactivate(const clap_plugin_t* p){s(p).active=false;}
bool CLAP_ABI start(const clap_plugin_t* p){auto& x=s(p);if(!x.active||x.processing)return false;x.processing=true;return true;}
void CLAP_ABI stop(const clap_plugin_t* p){s(p).processing=false;}
void CLAP_ABI reset(const clap_plugin_t* p){for(auto& chain:s(p).chains)for(auto& stage:chain)stage.reset();}
bool sync(Instance& x) noexcept{
 for(size_t i=0;i<N;++i){const double v=x.values[i].load(std::memory_order_relaxed);for(auto& chain:x.chains)if(chain[i].value!=v&&!chain[i].setRealtimeValue(v))return false;}
 return true;
}
template<class T>bool run(Instance& x,const clap_process_t* p,T** in,T** out){
 if(!in||!out||!in[0]||!in[1]||!out[0]||!out[1])return false;
 if(!sync(x))return false;uint32_t next=0,count=p->in_events?p->in_events->size(p->in_events):0;
 for(uint32_t i=0;i<p->frames_count;++i){
  bool changed=false;
  while(next<count){const auto* h=p->in_events->get(p->in_events,next);if(h&&h->time>i)break;event(x,h);++next;changed=true;}
  if(changed&&!sync(x))return false;
  double l=in[0][i],r=in[1][i];for(auto& stage:x.chains[0])l=stage.process(l);for(auto& stage:x.chains[1])r=stage.process(r);
  out[0][i]=static_cast<T>(l);out[1][i]=static_cast<T>(r);
 }
 return true;
}
clap_process_status CLAP_ABI process(const clap_plugin_t* p,const clap_process_t* v){
 auto& x=s(p);if(!x.processing||!v||v->frames_count>x.maxFrames||v->audio_inputs_count!=1||v->audio_outputs_count!=1||!v->audio_inputs||!v->audio_outputs)return CLAP_PROCESS_ERROR;
 const auto& in=v->audio_inputs[0];auto& out=v->audio_outputs[0];if(in.channel_count!=2||out.channel_count!=2)return CLAP_PROCESS_ERROR;
 drainEdits(x,v->out_events);
 const bool ok=in.data32&&out.data32?run(x,v,in.data32,out.data32):in.data64&&out.data64?run(x,v,in.data64,out.data64):false;
 out.constant_mask=0;return ok?CLAP_PROCESS_CONTINUE:CLAP_PROCESS_ERROR;
}

#if defined(CHIPDIP_X11_GUI) || defined(_WIN32) || defined(CHIPDIP_COCOA_GUI)
using namespace chipdip::ui;
const Control* control(clap_id id){for(const auto& q:generated::canvas.controls)if(q.id==id)return &q;return nullptr;}
void requestEdit(Instance& x){auto* h=static_cast<const clap_host_params_t*>(x.host->get_extension(x.host,CLAP_EXT_PARAMS));if(h&&h->request_flush)h->request_flush(x.host);}
struct Adapter{
 Instance& x;
 bool begin(clap_id id){if(!x.edits.begin(id))return false;requestEdit(x);return true;}
 double read(clap_id id){auto* q=control(id);auto i=index(id);return q&&i<N?normalized(*q,x.values[i].load(std::memory_order_relaxed)):0;}
 void perform(clap_id id,double v){auto* q=control(id);if(q&&x.edits.value(id,physical(*q,v)))requestEdit(x);}
 void end(clap_id id){if(x.edits.end(id))requestEdit(x);}
};
#endif
#ifdef CHIPDIP_X11_GUI
void paint(Instance& x){
 if(!x.window)return;auto* d=x.display;auto w=x.window;auto g=x.gc;Adapter a{x};
 XSetForeground(d,g,generated::canvas.background);XFillRectangle(d,w,g,0,0,generated::canvas.width,generated::canvas.height);
 for(const auto& q:generated::canvas.controls){
  XSetForeground(d,g,generated::canvas.accent);double v=a.read(q.id);
  if(q.kind==Kind::knob){XDrawArc(d,w,g,q.x+24,q.y+12,48,48,0,360*64);auto l=knobIndicator(q,v);XDrawLine(d,w,g,l.start.x,l.start.y,l.end.x,l.end.y);}
  else{XDrawLine(d,w,g,q.x+48,q.y+12,q.x+48,q.y+55);XFillRectangle(d,w,g,q.x+38,static_cast<int>(sliderThumbY(q,v))-3,20,6);}
  XSetForeground(d,g,0xffffff);XDrawString(d,w,g,q.x+4,q.y+80,q.label.data(),static_cast<int>(q.label.size()));
 }XFlush(d);
}
bool CLAP_ABI guiSupported(const clap_plugin_t*,const char* api,bool floating){return generated::canvas.enabled&&!floating&&api&&!std::strcmp(api,CLAP_WINDOW_API_X11);}
bool CLAP_ABI preferred(const clap_plugin_t* p,const char** api,bool* floating){if(!api||!floating||!guiSupported(p,CLAP_WINDOW_API_X11,false))return false;*api=CLAP_WINDOW_API_X11;*floating=false;return true;}
bool CLAP_ABI guiCreate(const clap_plugin_t* p,const char* api,bool floating){
 auto& x=s(p);if(x.display||!guiSupported(p,api,floating)||!x.host->get_extension)return false;
 auto* t=static_cast<const clap_host_timer_support_t*>(x.host->get_extension(x.host,CLAP_EXT_TIMER_SUPPORT));
 auto* h=static_cast<const clap_host_params_t*>(x.host->get_extension(x.host,CLAP_EXT_PARAMS));
 if(!t||!t->register_timer||!t->unregister_timer||!h||!h->request_flush)return false;
 x.display=XOpenDisplay(nullptr);if(!x.display)return false;
 if(!t->register_timer(x.host,16,&x.timer)){XCloseDisplay(x.display);x.display=nullptr;return false;}return true;
}
void CLAP_ABI guiDestroy(const clap_plugin_t* p){
 auto& x=s(p);if(!x.display)return;Adapter a{x};x.surface.cancel(a);
 auto* t=static_cast<const clap_host_timer_support_t*>(x.host->get_extension(x.host,CLAP_EXT_TIMER_SUPPORT));t->unregister_timer(x.host,x.timer);x.timer=CLAP_INVALID_ID;
 if(x.gc)XFreeGC(x.display,x.gc);if(x.window)XDestroyWindow(x.display,x.window);XCloseDisplay(x.display);x.display=nullptr;x.window=0;x.gc=nullptr;
}
bool CLAP_ABI guiSize(const clap_plugin_t*,uint32_t* w,uint32_t* h){if(!w||!h||!generated::canvas.enabled)return false;*w=generated::canvas.width;*h=generated::canvas.height;return true;}
bool CLAP_ABI guiParent(const clap_plugin_t* p,const clap_window_t* parent){
 auto& x=s(p);if(!x.display||x.window||!parent||!parent->api||std::strcmp(parent->api,CLAP_WINDOW_API_X11)||!parent->x11)return false;
 x.window=XCreateSimpleWindow(x.display,parent->x11,0,0,generated::canvas.width,generated::canvas.height,0,0,generated::canvas.background);
 if(!x.window)return false;x.gc=XCreateGC(x.display,x.window,0,nullptr);if(!x.gc){XDestroyWindow(x.display,x.window);x.window=0;return false;}
 XSelectInput(x.display,x.window,ExposureMask|ButtonPressMask|ButtonReleaseMask|PointerMotionMask);XFlush(x.display);return true;
}
bool CLAP_ABI guiShow(const clap_plugin_t* p){auto& x=s(p);if(!x.window)return false;XMapWindow(x.display,x.window);paint(x);return true;}
bool CLAP_ABI guiHide(const clap_plugin_t* p){auto& x=s(p);if(!x.window)return false;Adapter a{x};x.surface.cancel(a);XUnmapWindow(x.display,x.window);XFlush(x.display);return true;}
void CLAP_ABI onTimer(const clap_plugin_t* p,clap_id id){
 auto& x=s(p);if(!x.window||id!=x.timer)return;Adapter a{x};
 for(int n=0;n<128&&XPending(x.display);++n){XEvent e;XNextEvent(x.display,&e);if(e.xany.window!=x.window)continue;
 if(e.type==ButtonPress&&e.xbutton.button==Button1)x.surface.down(a,{double(e.xbutton.x),double(e.xbutton.y)});
 else if(e.type==MotionNotify)x.surface.move(a,{double(e.xmotion.x),double(e.xmotion.y)});
 else if(e.type==ButtonRelease&&e.xbutton.button==Button1)x.surface.up(a);
 }paint(x);
}
const clap_plugin_timer_support_t timerSupport={onTimer};
const clap_plugin_gui_t gui={guiSupported,preferred,guiCreate,guiDestroy,
 [](const clap_plugin_t*,double scale)->bool{return scale==1.;},guiSize,
 [](const clap_plugin_t*)->bool{return false;},
 [](const clap_plugin_t*,clap_gui_resize_hints_t*)->bool{return false;},
 [](const clap_plugin_t*,uint32_t*,uint32_t*)->bool{return false;},
 [](const clap_plugin_t*,uint32_t w,uint32_t h)->bool{return w==uint32_t(generated::canvas.width)&&h==uint32_t(generated::canvas.height);},
 guiParent,[](const clap_plugin_t*,const clap_window_t*)->bool{return false;},
 [](const clap_plugin_t*,const char*){},guiShow,guiHide};
#endif

#ifdef _WIN32
COLORREF rgb(unsigned v){return RGB((v>>16)&255,(v>>8)&255,v&255);}
LRESULT CALLBACK editorProc(HWND w,UINT msg,WPARAM wp,LPARAM lp){
 if(msg==WM_NCCREATE){auto* cs=reinterpret_cast<CREATESTRUCTW*>(lp);SetWindowLongPtrW(w,GWLP_USERDATA,reinterpret_cast<LONG_PTR>(cs->lpCreateParams));}
 auto* x=reinterpret_cast<Instance*>(GetWindowLongPtrW(w,GWLP_USERDATA));if(!x)return DefWindowProcW(w,msg,wp,lp);Adapter a{*x};
 switch(msg){
 case WM_PAINT:{PAINTSTRUCT ps;auto dc=BeginPaint(w,&ps);RECT rc;GetClientRect(w,&rc);auto bg=CreateSolidBrush(rgb(generated::canvas.background));FillRect(dc,&rc,bg);DeleteObject(bg);
 auto pen=CreatePen(PS_SOLID,2,rgb(generated::canvas.accent));auto old=SelectObject(dc,pen);auto brush=SelectObject(dc,GetStockObject(NULL_BRUSH));SetBkMode(dc,TRANSPARENT);SetTextColor(dc,RGB(255,255,255));
 for(const auto& q:generated::canvas.controls){double v=a.read(q.id);if(q.kind==Kind::knob){Ellipse(dc,q.x+24,q.y+12,q.x+72,q.y+60);auto l=knobIndicator(q,v);MoveToEx(dc,int(l.start.x),int(l.start.y),nullptr);LineTo(dc,int(l.end.x),int(l.end.y));}else{MoveToEx(dc,q.x+48,q.y+12,nullptr);LineTo(dc,q.x+48,q.y+55);int y=int(sliderThumbY(q,v));Rectangle(dc,q.x+38,y-3,q.x+58,y+3);}TextOutA(dc,q.x+4,q.y+65,q.label.data(),int(q.label.size()));}
 SelectObject(dc,brush);SelectObject(dc,old);DeleteObject(pen);EndPaint(w,&ps);return 0;}
 case WM_LBUTTONDOWN:SetCapture(w);x->surface.down(a,{double(GET_X_LPARAM(lp)),double(GET_Y_LPARAM(lp))});return 0;
 case WM_MOUSEMOVE:if(wp&MK_LBUTTON)x->surface.move(a,{double(GET_X_LPARAM(lp)),double(GET_Y_LPARAM(lp))});return 0;
 case WM_LBUTTONUP:x->surface.up(a);if(GetCapture()==w)ReleaseCapture();return 0;
 case WM_CAPTURECHANGED:case WM_CANCELMODE:x->surface.cancel(a);return 0;
 case WM_TIMER:InvalidateRect(w,nullptr,FALSE);return 0;
 case WM_NCDESTROY:KillTimer(w,1);x->surface.cancel(a);x->hwnd=nullptr;SetWindowLongPtrW(w,GWLP_USERDATA,0);break;
 }return DefWindowProcW(w,msg,wp,lp);
}
bool CLAP_ABI guiSupported(const clap_plugin_t*,const char* api,bool floating){return generated::canvas.enabled&&!floating&&api&&!std::strcmp(api,CLAP_WINDOW_API_WIN32);}
bool CLAP_ABI preferred(const clap_plugin_t* p,const char** api,bool* floating){if(!api||!floating||!guiSupported(p,CLAP_WINDOW_API_WIN32,false))return false;*api=CLAP_WINDOW_API_WIN32;*floating=false;return true;}
bool CLAP_ABI guiCreate(const clap_plugin_t* p,const char* api,bool floating){auto& x=s(p);if(x.guiCreated||!guiSupported(p,api,floating)||!x.host->get_extension)return false;auto* h=static_cast<const clap_host_params_t*>(x.host->get_extension(x.host,CLAP_EXT_PARAMS));if(!h||!h->request_flush)return false;x.guiCreated=true;return true;}
void CLAP_ABI guiDestroy(const clap_plugin_t* p){auto& x=s(p);if(x.hwnd)DestroyWindow(x.hwnd);x.guiCreated=false;}
bool CLAP_ABI guiSize(const clap_plugin_t*,uint32_t* w,uint32_t* h){if(!w||!h||!generated::canvas.enabled)return false;*w=generated::canvas.width;*h=generated::canvas.height;return true;}
bool CLAP_ABI guiParent(const clap_plugin_t* p,const clap_window_t* parent){auto& x=s(p);if(!x.guiCreated||x.hwnd||!parent||!parent->api||std::strcmp(parent->api,CLAP_WINDOW_API_WIN32)||!IsWindow(static_cast<HWND>(parent->win32)))return false;
 HMODULE module=nullptr;if(!GetModuleHandleExW(GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS|GET_MODULE_HANDLE_EX_FLAG_UNCHANGED_REFCOUNT,reinterpret_cast<LPCWSTR>(&editorProc),&module))return false;
 WNDCLASSW wc{};wc.lpfnWndProc=editorProc;wc.hInstance=module;wc.lpszClassName=L"CHIPDIP_CLAP_EDITOR";wc.hCursor=LoadCursorW(nullptr,MAKEINTRESOURCEW(32512));if(!RegisterClassW(&wc)&&GetLastError()!=ERROR_CLASS_ALREADY_EXISTS)return false;
 x.hwnd=CreateWindowExW(0,wc.lpszClassName,L"",WS_CHILD,0,0,generated::canvas.width,generated::canvas.height,static_cast<HWND>(parent->win32),nullptr,module,&x);if(!x.hwnd)return false;if(!SetTimer(x.hwnd,1,16,nullptr)){DestroyWindow(x.hwnd);return false;}return true;}
bool CLAP_ABI guiShow(const clap_plugin_t* p){auto& x=s(p);if(!x.hwnd)return false;ShowWindow(x.hwnd,SW_SHOW);UpdateWindow(x.hwnd);return true;}
bool CLAP_ABI guiHide(const clap_plugin_t* p){auto& x=s(p);if(!x.hwnd)return false;Adapter a{x};x.surface.cancel(a);if(GetCapture()==x.hwnd)ReleaseCapture();ShowWindow(x.hwnd,SW_HIDE);return true;}
const clap_plugin_gui_t gui={guiSupported,preferred,guiCreate,guiDestroy,
 [](const clap_plugin_t*,double scale)->bool{return scale==1.;},guiSize,
 [](const clap_plugin_t*)->bool{return false;},[](const clap_plugin_t*,clap_gui_resize_hints_t*)->bool{return false;},
 [](const clap_plugin_t*,uint32_t*,uint32_t*)->bool{return false;},
 [](const clap_plugin_t*,uint32_t w,uint32_t h)->bool{return w==uint32_t(generated::canvas.width)&&h==uint32_t(generated::canvas.height);},
 guiParent,[](const clap_plugin_t*,const clap_window_t*)->bool{return false;},[](const clap_plugin_t*,const char*){},guiShow,guiHide};
#endif
#ifdef CHIPDIP_COCOA_GUI
}
@implementation CHIPDIPClapView
- (BOOL)isFlipped{return YES;}
- (void)drawRect:(NSRect)dirty {
 if(!self.instance)return;auto& x=*static_cast<Instance*>(self.instance);Adapter a{x};
 auto color=[](unsigned v){return [NSColor colorWithSRGBRed:((v>>16)&255)/255.0 green:((v>>8)&255)/255.0 blue:(v&255)/255.0 alpha:1];};
 [color(generated::canvas.background) setFill];NSRectFill(self.bounds);
 for(const auto& q:generated::canvas.controls){[color(generated::canvas.accent) set];double v=a.read(q.id);
 NSBezierPath* line=[NSBezierPath bezierPath];[line setLineWidth:2];
 if(q.kind==Kind::knob){[[NSBezierPath bezierPathWithOvalInRect:NSMakeRect(q.x+24,q.y+12,48,48)] stroke];auto l=knobIndicator(q,v);[line moveToPoint:NSMakePoint(l.start.x,l.start.y)];[line lineToPoint:NSMakePoint(l.end.x,l.end.y)];}
 else{[line moveToPoint:NSMakePoint(q.x+48,q.y+12)];[line lineToPoint:NSMakePoint(q.x+48,q.y+55)];NSRectFill(NSMakeRect(q.x+38,sliderThumbY(q,v)-3,20,6));}[line stroke];
 NSString* label=[[[NSString alloc] initWithBytes:q.label.data() length:q.label.size() encoding:NSUTF8StringEncoding] autorelease];[label drawAtPoint:NSMakePoint(q.x+4,q.y+65) withAttributes:@{NSForegroundColorAttributeName:NSColor.whiteColor}];
 }
}
- (void)mouseDown:(NSEvent*)e{if(!self.instance)return;auto& x=*static_cast<Instance*>(self.instance);Adapter a{x};auto p=[self convertPoint:e.locationInWindow fromView:nil];x.surface.down(a,{p.x,p.y});[self setNeedsDisplay:YES];}
- (void)mouseDragged:(NSEvent*)e{if(!self.instance)return;auto& x=*static_cast<Instance*>(self.instance);Adapter a{x};auto p=[self convertPoint:e.locationInWindow fromView:nil];x.surface.move(a,{p.x,p.y});[self setNeedsDisplay:YES];}
- (void)mouseUp:(NSEvent*)e{if(!self.instance)return;auto& x=*static_cast<Instance*>(self.instance);Adapter a{x};x.surface.up(a);[self setNeedsDisplay:YES];}
@end
namespace {
bool CLAP_ABI guiSupported(const clap_plugin_t*,const char* api,bool floating){return generated::canvas.enabled&&!floating&&api&&!std::strcmp(api,CLAP_WINDOW_API_COCOA);}
bool CLAP_ABI preferred(const clap_plugin_t* p,const char** api,bool* floating){if(!api||!floating||!guiSupported(p,CLAP_WINDOW_API_COCOA,false))return false;*api=CLAP_WINDOW_API_COCOA;*floating=false;return true;}
bool CLAP_ABI guiCreate(const clap_plugin_t* p,const char* api,bool floating){auto& x=s(p);if(x.view||!guiSupported(p,api,floating)||!x.host->get_extension)return false;auto* h=static_cast<const clap_host_params_t*>(x.host->get_extension(x.host,CLAP_EXT_PARAMS));if(!h||!h->request_flush)return false;x.view=[[CHIPDIPClapView alloc] initWithFrame:NSMakeRect(0,0,generated::canvas.width,generated::canvas.height)];x.view.instance=&x;[x.view setHidden:YES];return x.view!=nil;}
void CLAP_ABI guiDestroy(const clap_plugin_t* p){auto& x=s(p);if(!x.view)return;Adapter a{x};x.surface.cancel(a);x.view.instance=nullptr;[x.view removeFromSuperview];[x.view release];x.view=nil;}
bool CLAP_ABI guiSize(const clap_plugin_t*,uint32_t* w,uint32_t* h){if(!w||!h||!generated::canvas.enabled)return false;*w=generated::canvas.width;*h=generated::canvas.height;return true;}
bool CLAP_ABI guiParent(const clap_plugin_t* p,const clap_window_t* parent){auto& x=s(p);if(!x.view||x.view.superview||!parent||!parent->api||std::strcmp(parent->api,CLAP_WINDOW_API_COCOA)||!parent->cocoa)return false;[(NSView*)parent->cocoa addSubview:x.view];return true;}
bool CLAP_ABI guiShow(const clap_plugin_t* p){auto& x=s(p);if(!x.view||!x.view.superview)return false;[x.view setHidden:NO];[x.view setNeedsDisplay:YES];return true;}
bool CLAP_ABI guiHide(const clap_plugin_t* p){auto& x=s(p);if(!x.view)return false;Adapter a{x};x.surface.cancel(a);[x.view setHidden:YES];return true;}
const clap_plugin_gui_t gui={guiSupported,preferred,guiCreate,guiDestroy,
 [](const clap_plugin_t*,double scale)->bool{return scale==1.;},guiSize,
 [](const clap_plugin_t*)->bool{return false;},[](const clap_plugin_t*,clap_gui_resize_hints_t*)->bool{return false;},
 [](const clap_plugin_t*,uint32_t*,uint32_t*)->bool{return false;},
 [](const clap_plugin_t*,uint32_t w,uint32_t h)->bool{return w==uint32_t(generated::canvas.width)&&h==uint32_t(generated::canvas.height);},
 guiParent,[](const clap_plugin_t*,const clap_window_t*)->bool{return false;},[](const clap_plugin_t*,const char*){},guiShow,guiHide};
#endif
const void* CLAP_ABI extension(const clap_plugin_t*,const char* id){if(!id)return nullptr;
#if defined(CHIPDIP_X11_GUI) || defined(_WIN32) || defined(CHIPDIP_COCOA_GUI)
 if(generated::canvas.enabled&&!std::strcmp(id,CLAP_EXT_GUI))return &gui;
#endif
#ifdef CHIPDIP_X11_GUI
 if(generated::canvas.enabled&&!std::strcmp(id,CLAP_EXT_TIMER_SUPPORT))return &timerSupport;
#endif
 if(!std::strcmp(id,CLAP_EXT_AUDIO_PORTS))return &ports;if(!std::strcmp(id,CLAP_EXT_PARAMS))return &params;if(!std::strcmp(id,CLAP_EXT_STATE))return &state;return nullptr;}
void CLAP_ABI mainThread(const clap_plugin_t*){}
uint32_t CLAP_ABI count(const clap_plugin_factory_t*){return 1;}
const clap_plugin_descriptor_t* CLAP_ABI describe(const clap_plugin_factory_t*,uint32_t i){return i==0?&desc:nullptr;}
const clap_plugin_t* CLAP_ABI create(const clap_plugin_factory_t*,const clap_host_t* host,const char* id){
 if(!host||!clap_version_is_compatible(host->clap_version)||!id||std::strcmp(id,generated::identity))return nullptr;
 auto* x=new(std::nothrow) Instance;if(!x)return nullptr;x->host=host;x->api={&desc,x,init,destroy,activate,deactivate,start,stop,reset,process,extension,mainThread};return &x->api;
}
const clap_plugin_factory_t factory={count,describe,create};
bool CLAP_ABI entryInit(const char*){return true;}
void CLAP_ABI entryDeinit(){}
const void* CLAP_ABI getFactory(const char* id){return id&&!std::strcmp(id,CLAP_PLUGIN_FACTORY_ID)?&factory:nullptr;}
}
extern "C" CLAP_EXPORT const clap_plugin_entry_t clap_entry={CLAP_VERSION,entryInit,entryDeinit,getFactory};
