// Fixed generator template. All user content is represented by generated constants.
#include <string_view>
#include <clap/clap.h>
#include "generated_project.hpp"
#include "block_chain.hpp"
#include <memory>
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
#include "native_ui_cocoa.hpp"
#include "generated_layout.hpp"
@interface CHIPDIPClapView : NSView
@property(nonatomic,assign) void* instance;
@end
#endif
#ifdef _WIN32
#define NOMINMAX
#include <windows.h>
#include <windowsx.h>
#include "native_ui_win32.hpp"
#include "generated_layout.hpp"
#endif
#ifdef CHIPDIP_X11_GUI
#include <X11/Xlib.h>
#include "native_ui_x11.hpp"
#include "generated_layout.hpp"
#endif

namespace {
constexpr auto N=generated::params.size();
constexpr clap_id bypassId=0xfffffffeu;constexpr size_t stateCount=N+(generated::hasDynamics?1:0);
static_assert(N>=1&&N<=chipdip::v2::maxChainParameters);
static_assert(std::atomic<double>::is_always_lock_free);
const char* const features[]={CLAP_PLUGIN_FEATURE_AUDIO_EFFECT,CLAP_PLUGIN_FEATURE_STEREO,nullptr};
const clap_plugin_descriptor_t desc={CLAP_VERSION,generated::identity,generated::name,"CHIPDIP","","","","0.1","Generated DSP chain",features};
// Fixed descriptor-to-module mapping. Parameter indices are not DSP stage indices.
inline auto configFrom(const std::array<double,N>& values){
 std::array<chipdip::v2::ModuleConfig,generated::moduleCount> cfg{};
 for(size_t i=0;i<N;++i){const auto& p=generated::params[i];chipdip::v2::assignParameter(cfg[p.module],p.kind,static_cast<chipdip::v2::Parameter>(p.key),values[i]);}
 return cfg;
}
struct Instance{
 clap_plugin_t api{};
 chipdip::ui::EditQueue<> edits;
 const clap_host_t* host=nullptr;
 std::array<std::atomic<double>,N> values{};
 std::unique_ptr<chipdip::v2::BlockChain> chain;
 std::array<double,N> submitted{};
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
 uint32_t maxFrames=0,latencyFrames=0;std::atomic<bool> bypass{false};
 Instance(){for(size_t i=0;i<N;++i)values[i].store(generated::params[i].initial,std::memory_order_relaxed);}
};
Instance& s(const clap_plugin_t* p){return *static_cast<Instance*>(p->plugin_data);}
size_t index(clap_id id){for(size_t i=0;i<N;++i)if(generated::params[i].id==id)return i;return N;}
bool valid(size_t i,double v){return i<N&&std::isfinite(v)&&v>=generated::params[i].min&&v<=generated::params[i].max;}
void event(Instance& x,const clap_event_header_t* h){
 if(!h||h->space_id!=CLAP_CORE_EVENT_SPACE_ID||h->type!=CLAP_EVENT_PARAM_VALUE||h->size<sizeof(clap_event_param_value_t))return;
 const auto& e=*reinterpret_cast<const clap_event_param_value_t*>(h);const auto i=index(e.param_id);
 if(generated::hasDynamics&&e.param_id==bypassId&&e.note_id==-1&&e.port_index==-1&&e.channel==-1&&e.key==-1&&(e.value==0||e.value==1)){x.bypass.store(e.value==1,std::memory_order_relaxed);return;}
 if(i<N&&e.note_id==-1&&e.port_index==-1&&e.channel==-1&&e.key==-1&&valid(i,e.value))x.values[i].store(e.value,std::memory_order_relaxed);
}
uint32_t CLAP_ABI portCount(const clap_plugin_t*,bool){return 1;}
bool CLAP_ABI portInfo(const clap_plugin_t*,uint32_t i,bool input,clap_audio_port_info_t* p){
 if(i||!p)return false;*p={};p->id=input?0:1;p->flags=CLAP_AUDIO_PORT_IS_MAIN|CLAP_AUDIO_PORT_SUPPORTS_64BITS|CLAP_AUDIO_PORT_REQUIRES_COMMON_SAMPLE_SIZE;
 p->channel_count=2;p->port_type=CLAP_PORT_STEREO;p->in_place_pair=input?1:0;std::snprintf(p->name,sizeof(p->name),"%s",input?"Stereo In":"Stereo Out");return true;
}
const clap_plugin_audio_ports_t ports={portCount,portInfo};
uint32_t CLAP_ABI paramCount(const clap_plugin_t*){return static_cast<uint32_t>(stateCount);}
// Catalog selectors (DSP-046 mono, DSP-047 polarity) are discrete: advertise integer steps to hosts.
bool steppedSelector(const auto& q){const std::string_view k=q.kind;return !q.mix&&q.key==0&&(k=="mono"||k=="polarity_invert");}
bool CLAP_ABI paramInfo(const clap_plugin_t*,uint32_t i,clap_param_info_t* info){
 if(!info)return false;if(generated::hasDynamics&&i==N){*info={};info->id=bypassId;info->flags=CLAP_PARAM_IS_AUTOMATABLE|CLAP_PARAM_IS_STEPPED|CLAP_PARAM_IS_BYPASS;std::snprintf(info->name,sizeof(info->name),"Bypass");info->max_value=1;return true;}if(i>=N)return false;*info={};info->id=generated::params[i].id;info->flags=CLAP_PARAM_IS_AUTOMATABLE|(steppedSelector(generated::params[i])?CLAP_PARAM_IS_STEPPED:0);
 std::snprintf(info->name,sizeof(info->name),"%s",generated::params[i].name);
 info->min_value=generated::params[i].min;info->max_value=generated::params[i].max;info->default_value=generated::params[i].initial;return true;
}
bool CLAP_ABI getValue(const clap_plugin_t* p,clap_id id,double* v){if(generated::hasDynamics&&id==bypassId&&v){*v=s(p).bypass.load(std::memory_order_relaxed)?1:0;return true;}auto i=index(id);if(i==N||!v)return false;*v=s(p).values[i].load(std::memory_order_relaxed);return true;}
bool CLAP_ABI valueText(const clap_plugin_t*,clap_id id,double v,char* out,uint32_t n){if(generated::hasDynamics&&id==bypassId)return out&&n&&(v==0||v==1)&&std::snprintf(out,n,"%s",v==1?"On":"Off")<static_cast<int>(n);const auto i=index(id);if(!valid(i,v)||!out||!n)return false;int r=std::snprintf(out,n,"%.2f %s",v,generated::params[i].unit);return r>=0&&static_cast<uint32_t>(r)<n;}
bool CLAP_ABI textValue(const clap_plugin_t*,clap_id id,const char* text,double* v){
 if(generated::hasDynamics&&id==bypassId&&text&&v){if(!std::strcmp(text,"On")||!std::strcmp(text,"1")){*v=1;return true;}if(!std::strcmp(text,"Off")||!std::strcmp(text,"0")){*v=0;return true;}return false;}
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
constexpr size_t stateBytes=8+stateCount*12;
constexpr size_t maxStateRecords=1024;
using State=std::array<uint8_t,8+maxStateRecords*12>;
void put(State& b,size_t offset,uint64_t v,size_t count){for(size_t i=0;i<count;++i)b[offset+i]=static_cast<uint8_t>(v>>(8*i));}
uint64_t take(const State& b,size_t offset,size_t count){uint64_t v=0;for(size_t i=0;i<count;++i)v|=uint64_t(b[offset+i])<<(8*i);return v;}
bool CLAP_ABI save(const clap_plugin_t* p,const clap_ostream_t* stream){
 if(!stream||!stream->write)return false;State b{};put(b,0,generated::hasFeedback?0x35504443:generated::hasDynamics?0x34504443:generated::extendedState?0x33504443:generated::schemaV2?0x32504443:0x31504443,4);put(b,4,stateCount,4);
 for(size_t i=0;i<N;++i){put(b,8+12*i,generated::params[i].id,4);put(b,12+12*i,std::bit_cast<uint64_t>(s(p).values[i].load(std::memory_order_relaxed)),8);}
 if(generated::hasDynamics){put(b,8+12*N,bypassId,4);put(b,12+12*N,std::bit_cast<uint64_t>(s(p).bypass.load()?1.:0.),8);}
 size_t at=0;while(at<stateBytes){auto n=stream->write(stream,b.data()+at,stateBytes-at);if(n<=0||static_cast<uint64_t>(n)>stateBytes-at)return false;at+=static_cast<size_t>(n);}return true;
}
bool CLAP_ABI load(const clap_plugin_t* p,const clap_istream_t* stream){
 if(!stream||!stream->read)return false;State b{};
 size_t at=0;auto read=[&](size_t end){while(at<end){auto n=stream->read(stream,b.data()+at,end-at);if(n<=0||static_cast<uint64_t>(n)>end-at)return false;at+=static_cast<size_t>(n);}return true;};
 if(!read(8))return false;const auto magic=take(b,0,4),count=take(b,4,4);const bool legacy=magic==0x31504443,oldV2=magic==0x32504443,extended=magic==0x33504443,feedbackState=magic==0x35504443,dynamics=magic==0x34504443||(feedbackState&&generated::hasDynamics);
 if((feedbackState?!generated::hasFeedback:(dynamics?!generated::hasDynamics:(!legacy&&(!generated::schemaV2||(!oldV2&&!(extended&&(generated::extendedState||generated::hasDynamics)))))))||count>maxStateRecords||!read(8+count*12))return false;
 std::array<double,N> values{};std::array<bool,N> seen{};bool bypassSeen=false,bypassValue=false;std::array<clap_id,maxStateRecords> ids{};
 for(size_t i=0;i<N;++i)values[i]=generated::params[i].migrationDefault;
 for(size_t j=0;j<count;++j){const auto id=static_cast<clap_id>(take(b,8+12*j,4));const auto v=std::bit_cast<double>(take(b,12+12*j,8));
  if(id==CLAP_INVALID_ID||!std::isfinite(v)||std::find(ids.begin(),ids.begin()+j,id)!=ids.begin()+j)return false;ids[j]=id;
  if(generated::hasDynamics&&id==bypassId){if(!dynamics||(v!=0&&v!=1))return false;bypassSeen=true;bypassValue=v==1;continue;}
  const auto i=index(id);if(i==N){if(feedbackState)return false;continue;}if((!feedbackState&&generated::params[i].key==17)||(!dynamics&&generated::params[i].dynamics)||(legacy&&generated::params[i].key!=0)||(oldV2&&generated::params[i].key>1)||!valid(i,v))return false;seen[i]=true;values[i]=v;
 }
 for(size_t i=0;i<N;++i)if(!seen[i]){
  if(feedbackState){return false;}const auto& p=generated::params[i];
  if(p.key==17)return false;
  if(!(!dynamics&&p.dynamics)&&!(legacy&&p.key!=0)&&!(oldV2&&p.key>1)){return false;}
 }
 if(dynamics&&!bypassSeen)return false;
 auto& x=s(p);x.bypass.store(bypassValue,std::memory_order_relaxed);for(size_t i=0;i<N;++i)x.values[i].store(values[i],std::memory_order_relaxed);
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
 for(const auto& q:generated::params)if(q.key==0&&chipdip::Stage::isFrequency(q.kind)&&q.max>=sr/2)return false;
 try{
  for(size_t i=0;i<N;++i)x.submitted[i]=x.values[i].load(std::memory_order_relaxed);
  x.chain=std::make_unique<chipdip::v2::BlockChain>(configFrom(x.submitted),2,sr);
 }catch(...){x.chain.reset();return false;}
 const auto nextLatency=static_cast<uint32_t>(x.chain->latencyFrames());const bool changed=nextLatency!=x.latencyFrames;x.latencyFrames=nextLatency;
 x.maxFrames=max;x.active=true;
 if(changed&&x.host&&x.host->get_extension){const auto* h=static_cast<const clap_host_latency_t*>(x.host->get_extension(x.host,CLAP_EXT_LATENCY));if(h&&h->changed)h->changed(x.host);}
 return true;
}
void CLAP_ABI deactivate(const clap_plugin_t* p){auto& x=s(p);x.active=false;x.chain.reset();}
bool CLAP_ABI start(const clap_plugin_t* p){auto& x=s(p);if(!x.active||x.processing)return false;x.processing=true;return true;}
void CLAP_ABI stop(const clap_plugin_t* p){s(p).processing=false;}
void CLAP_ABI reset(const clap_plugin_t* p){if(s(p).chain)s(p).chain->reset();}
// Host automation is exact at its sample offset. Untimed GUI/flush changes
// use the core ramp; delay time requests always use its click-reducing crossfade.
template<class T>bool run(Instance& x,const clap_process_t* p,T** in,T** out){
 using namespace chipdip::v2;
 if(!x.chain||!in||!out||!in[0]||!in[1]||!out[0]||!out[1])return false;
 const uint32_t count=p->in_events?p->in_events->size(p->in_events):0;
 if(count>BlockChain::maxEvents-N)return false;
 uint32_t previous=0;
 for(uint32_t i=0;i<count;++i){const auto* h=p->in_events->get(p->in_events,i);if(!h||h->time>=p->frames_count||h->time<previous)return false;previous=h->time;}
 constexpr uint32_t block=256;
 std::array<double,block> l{},r{};std::array<bool,block> bypass{};bool bypassValue=x.bypass.load(std::memory_order_relaxed);uint32_t nextBypass=0;std::array<double*,2> audio{l.data(),r.data()};
 std::array<Event,BlockChain::maxEvents> events{};std::array<size_t,BlockChain::maxEvents> indices{};uint32_t next=0;
 auto submitted=x.submitted;
 for(uint32_t at=0;at<p->frames_count;){
  const uint32_t n=std::min(block,p->frames_count-at);size_t used=0;
  if(!at)for(size_t i=0;i<N;++i){const double v=x.values[i].load(std::memory_order_relaxed);if(v!=submitted[i]){indices[used]=i;events[used++]={0,generated::params[i].module,static_cast<Parameter>(generated::params[i].key),v,false};submitted[i]=v;}}
  while(next<count){const auto* h=p->in_events->get(p->in_events,next);if(h->time>=at+n)break;++next;
   if(h->space_id!=CLAP_CORE_EVENT_SPACE_ID||h->type!=CLAP_EVENT_PARAM_VALUE||h->size<sizeof(clap_event_param_value_t))continue;
   const auto& e=*reinterpret_cast<const clap_event_param_value_t*>(h);const auto i=index(e.param_id);
   if(i==N||e.note_id!=-1||e.port_index!=-1||e.channel!=-1||e.key!=-1||!valid(i,e.value))continue;
   indices[used]=i;events[used++]={h->time-at,generated::params[i].module,static_cast<Parameter>(generated::params[i].key),e.value,true};submitted[i]=e.value;
  }
  for(uint32_t i=0;i<n;++i){while(nextBypass<count){const auto* h=p->in_events->get(p->in_events,nextBypass);if(h->time>at+i)break;++nextBypass;if(generated::hasDynamics&&h->space_id==CLAP_CORE_EVENT_SPACE_ID&&h->type==CLAP_EVENT_PARAM_VALUE&&h->size>=sizeof(clap_event_param_value_t)){const auto& e=*reinterpret_cast<const clap_event_param_value_t*>(h);if(e.param_id==bypassId&&e.note_id==-1&&e.port_index==-1&&e.channel==-1&&e.key==-1&&(e.value==0||e.value==1))bypassValue=e.value==1;}}bypass[i]=bypassValue;l[i]=in[0][at+i];r[i]=in[1][at+i];}
  if(!x.chain->process(audio,n,std::span<const Event>(events.data(),used),std::span<const bool>(bypass.data(),n)))return false;
  for(size_t j=0;j<used;++j)if(events[j].immediate)x.values[indices[j]].store(events[j].target,std::memory_order_relaxed);
  x.submitted=submitted;x.bypass.store(bypassValue,std::memory_order_relaxed);
  for(uint32_t i=0;i<n;++i){out[0][at+i]=static_cast<T>(l[i]);out[1][at+i]=static_cast<T>(r[i]);}
  at+=n;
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
void paint(Instance& x){if(!x.window)return;Adapter a{x};chipdip::ui::paintX11(x.display,x.window,x.gc,generated::canvas,a);}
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
 case WM_PAINT:{PAINTSTRUCT ps;auto dc=BeginPaint(w,&ps);chipdip::ui::paintWin32(w,dc,generated::canvas,a);EndPaint(w,&ps);return 0;}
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
- (void)drawRect:(NSRect)dirty {if(!self.instance)return;auto& x=*static_cast<Instance*>(self.instance);Adapter a{x};chipdip::ui::paintCocoa(self.bounds,generated::canvas,a);}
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
uint32_t CLAP_ABI latencyGet(const clap_plugin_t* p){return s(p).latencyFrames;}
const clap_plugin_latency_t latencyExtension={latencyGet};
const void* CLAP_ABI extension(const clap_plugin_t*,const char* id){if(!id)return nullptr;
#if defined(CHIPDIP_X11_GUI) || defined(_WIN32) || defined(CHIPDIP_COCOA_GUI)
 if(generated::canvas.enabled&&!std::strcmp(id,CLAP_EXT_GUI))return &gui;
#endif
#ifdef CHIPDIP_X11_GUI
 if(generated::canvas.enabled&&!std::strcmp(id,CLAP_EXT_TIMER_SUPPORT))return &timerSupport;
#endif
 if(!std::strcmp(id,CLAP_EXT_LATENCY))return &latencyExtension;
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
