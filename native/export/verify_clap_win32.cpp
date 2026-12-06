#include <clap/clap.h>
#define NOMINMAX
#include <windows.h>
#include <cstring>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <cmath>
#define CHECK(x) do{if(!(x)){std::fprintf(stderr,"FAIL line %d: %s\n",__LINE__,#x);std::exit(1);}}while(0)
static bool requested=false,registered=false;
static bool reg(const clap_host_t*,uint32_t,clap_id* id){registered=true;*id=7;return true;}
static bool unreg(const clap_host_t*,clap_id id){CHECK(id==7);registered=false;return true;}
static void flushRequest(const clap_host_t*){requested=true;}
static void noop(const clap_host_t*){}
static void rescan(const clap_host_t*,clap_param_rescan_flags){}
static void clear(const clap_host_t*,clap_id,clap_param_clear_flags){}
static const clap_host_timer_support_t timers={reg,unreg};
static const clap_host_params_t hp={rescan,clear,flushRequest};
static const void* ext(const clap_host_t*,const char* id){if(!strcmp(id,CLAP_EXT_TIMER_SUPPORT))return &timers;if(!strcmp(id,CLAP_EXT_PARAMS))return &hp;return nullptr;}
static std::vector<uint16_t> events;
static double value=0;
static bool push(const clap_output_events_t*,const clap_event_header_t* e){events.push_back(e->type);if(e->type==CLAP_EVENT_PARAM_VALUE)value=reinterpret_cast<const clap_event_param_value_t*>(e)->value;return true;}
static uint32_t size(const clap_input_events_t*){return 0;}
static const clap_event_header_t* get(const clap_input_events_t*,uint32_t){return nullptr;}
static double render(const clap_plugin_t* p){
 constexpr uint32_t n=512;
 float l[n],r[n],ol[n]{},orr[n]{};
 for(uint32_t i=0;i<n;++i)l[i]=r[i]=0.1f*std::sin(6.283185307179586*1000*i/48000.);
 float* input[]={l,r};float* output[]={ol,orr};
 clap_audio_buffer_t ib{},ob{};ib.data32=input;ob.data32=output;ib.channel_count=ob.channel_count=2;
 clap_input_events_t in={nullptr,size,get};clap_output_events_t out={nullptr,push};
 clap_process_t process{};process.steady_time=-1;process.frames_count=n;process.audio_inputs=&ib;process.audio_outputs=&ob;process.audio_inputs_count=process.audio_outputs_count=1;process.in_events=&in;process.out_events=&out;
 CHECK(p->activate(p,48000,1,n));CHECK(p->start_processing(p));
 CHECK(p->process(p,&process)!=CLAP_PROCESS_ERROR);p->stop_processing(p);p->deactivate(p);
 double sum=0;for(uint32_t i=0;i<n;++i){CHECK(std::isfinite(ol[i])&&std::isfinite(orr[i]));sum+=ol[i]*ol[i];}
 return std::sqrt(sum/n);
}
int main(int argc,char** argv){
 CHECK(argc==2);auto* lib=LoadLibraryA(argv[1]);CHECK(lib);
 auto* entry=reinterpret_cast<const clap_plugin_entry_t*>(GetProcAddress(lib,"clap_entry"));CHECK(entry&&entry->init(argv[1]));
 auto* factory=static_cast<const clap_plugin_factory_t*>(entry->get_factory(CLAP_PLUGIN_FACTORY_ID));CHECK(factory);
 clap_host_t host={CLAP_VERSION,nullptr,"QA","CHIPDIP","","1",ext,noop,noop,noop};
 auto* p=factory->create_plugin(factory,&host,factory->get_plugin_descriptor(factory,0)->id);CHECK(p&&p->init(p));
 auto* gui=static_cast<const clap_plugin_gui_t*>(p->get_extension(p,CLAP_EXT_GUI));
 auto* params=static_cast<const clap_plugin_params_t*>(p->get_extension(p,CLAP_EXT_PARAMS));CHECK(gui&&params);
 HWND parent=CreateWindowExW(0,L"STATIC",L"QA",WS_OVERLAPPEDWINDOW|WS_VISIBLE,0,0,800,500,nullptr,nullptr,GetModuleHandleW(nullptr),nullptr);CHECK(parent);
 CHECK(gui->is_api_supported(p,CLAP_WINDOW_API_WIN32,false));CHECK(gui->create(p,CLAP_WINDOW_API_WIN32,false));
 uint32_t w=0,h=0;CHECK(gui->get_size(p,&w,&h)&&w==720&&h==400);
 clap_window_t win{};win.api=CLAP_WINDOW_API_WIN32;win.win32=parent;CHECK(gui->set_parent(p,&win)&&gui->show(p));
 HWND child=GetWindow(parent,GW_CHILD);CHECK(child&&GetParent(child)==parent&&IsWindowVisible(child));RECT rc{};CHECK(GetClientRect(child,&rc)&&rc.right==720&&rc.bottom==400);
 clap_param_info_t info{};CHECK(params->get_info(p,0,&info));double before=0;CHECK(params->get_value(p,info.id,&before));
 const double rmsBefore=render(p);CHECK(rmsBefore>1e-6);
 auto send=[&](UINT msg,int y){SendMessageW(child,msg,msg==WM_LBUTTONUP?0:MK_LBUTTON,MAKELPARAM(266,y));};
 send(WM_LBUTTONDOWN,130);send(WM_MOUSEMOVE,94);send(WM_LBUTTONUP,94);
 CHECK(requested);clap_input_events_t in={nullptr,size,get};clap_output_events_t out={nullptr,push};params->flush(p,&in,&out);
 CHECK(events.size()>=3&&events.front()==CLAP_EVENT_PARAM_GESTURE_BEGIN&&events.back()==CLAP_EVENT_PARAM_GESTURE_END);
 double after=0;CHECK(params->get_value(p,info.id,&after)&&after!=before&&std::abs(after-value)<1e-9);
 const double rmsAfter=render(p);CHECK(rmsAfter>rmsBefore*1.1);const double measuredDb=20*std::log10(rmsAfter/rmsBefore);CHECK(std::abs(measuredDb-(after-before))<0.1);std::printf("Audio RMS before=%.8f after=%.8f measured change=%.3f dB expected=%.3f dB\n",rmsBefore,rmsAfter,measuredDb,after-before);
 CHECK(gui->hide(p));gui->destroy(p);CHECK(!IsWindow(child));p->destroy(p);DestroyWindow(parent);entry->deinit();FreeLibrary(lib);std::puts("PASS: Win32 embedding, gestures, parameter update and cleanup");
}
