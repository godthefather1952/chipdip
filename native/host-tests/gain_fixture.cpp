// Repository-owned deterministic CLAP reference. No third-party code.
#include <clap/clap.h>
#include <cmath>
#include <cstring>
#include <cstdio>
#include <new>

namespace {
constexpr clap_id gainId=1;
constexpr char pluginId[]="com.chipdip.test.gain";
const char* const features[]={CLAP_PLUGIN_FEATURE_AUDIO_EFFECT,CLAP_PLUGIN_FEATURE_STEREO,nullptr};
const clap_plugin_descriptor_t descriptor={CLAP_VERSION,pluginId,"CHIPDIP Reference Gain","CHIPDIP","","","","0.1","Test-only deterministic gain",features};
struct Instance {
 clap_plugin_t api{};
 double db=0;
 float multiplier=1;
 bool active=false,processing=false;
};
Instance& instance(const clap_plugin_t* p){return *static_cast<Instance*>(p->plugin_data);}
void apply(Instance& s,double db){
 if(!std::isfinite(db)||db<-24||db>12)return;
 s.db=db;s.multiplier=static_cast<float>(std::pow(10.0,db/20.0));
}
void event(Instance& s,const clap_event_header_t* h){
 if(!h||h->space_id!=CLAP_CORE_EVENT_SPACE_ID||h->type!=CLAP_EVENT_PARAM_VALUE||h->size<sizeof(clap_event_param_value_t))return;
 const auto* e=reinterpret_cast<const clap_event_param_value_t*>(h);
 if(e->param_id==gainId&&e->note_id==-1&&e->port_index==-1&&e->channel==-1&&e->key==-1)apply(s,e->value);
}
uint32_t CLAP_ABI countPorts(const clap_plugin_t*,bool){return 1;}
bool CLAP_ABI getPort(const clap_plugin_t*,uint32_t i,bool input,clap_audio_port_info_t* p){
 if(i||!p)return false;
 *p={};p->id=input?0:1;p->flags=CLAP_AUDIO_PORT_IS_MAIN;p->channel_count=2;
 p->port_type=CLAP_PORT_STEREO;p->in_place_pair=input?1:0;
 std::snprintf(p->name,sizeof(p->name),"%s",input?"Stereo In":"Stereo Out");return true;
}
const clap_plugin_audio_ports_t ports={countPorts,getPort};
uint32_t CLAP_ABI countParams(const clap_plugin_t*){return 1;}
bool CLAP_ABI getParam(const clap_plugin_t*,uint32_t i,clap_param_info_t* info){
 if(i||!info)return false;
 *info={};info->id=gainId;info->flags=CLAP_PARAM_IS_AUTOMATABLE;
 std::snprintf(info->name,sizeof(info->name),"%s","Gain (dB)");
 info->min_value=-24;info->max_value=12;info->default_value=0;return true;
}
bool CLAP_ABI getValue(const clap_plugin_t* p,clap_id id,double* v){
 if(id!=gainId||!v)return false;*v=instance(p).db;return true;
}
bool CLAP_ABI valueToText(const clap_plugin_t*,clap_id id,double value,char* out,uint32_t n){
 if(id!=gainId||!out||!n||!std::isfinite(value))return false;
 const int written=std::snprintf(out,n,"%.2f dB",value);return written>=0&&static_cast<uint32_t>(written)<n;
}
bool CLAP_ABI textToValue(const clap_plugin_t*,clap_id id,const char* text,double* value){
 if(id!=gainId||!text||!value)return false;
 double x;char extra;if(std::sscanf(text,"%lf %c",&x,&extra)!=1||!std::isfinite(x)||x<-24||x>12)return false;
 *value=x;return true;
}
void CLAP_ABI flush(const clap_plugin_t* p,const clap_input_events_t* in,const clap_output_events_t*){
 if(!in)return;auto& s=instance(p);for(uint32_t i=0;i<in->size(in);++i)event(s,in->get(in,i));
}
const clap_plugin_params_t params={countParams,getParam,getValue,valueToText,textToValue,flush};
bool CLAP_ABI init(const clap_plugin_t*){return true;}
void CLAP_ABI destroy(const clap_plugin_t* p){delete &instance(p);}
bool CLAP_ABI activate(const clap_plugin_t* p,double sr,uint32_t min,uint32_t max){
 auto& s=instance(p);if(s.active||!std::isfinite(sr)||sr<=0||min==0||min>max)return false;s.active=true;return true;
}
void CLAP_ABI deactivate(const clap_plugin_t* p){instance(p).active=false;}
bool CLAP_ABI start(const clap_plugin_t* p){auto& s=instance(p);if(!s.active||s.processing)return false;s.processing=true;return true;}
void CLAP_ABI stop(const clap_plugin_t* p){instance(p).processing=false;}
void CLAP_ABI reset(const clap_plugin_t*){}
clap_process_status CLAP_ABI process(const clap_plugin_t* p,const clap_process_t* x){
 auto& s=instance(p);
 if(!s.processing||!x||x->audio_inputs_count!=1||x->audio_outputs_count!=1||!x->audio_inputs||!x->audio_outputs)return CLAP_PROCESS_ERROR;
 const auto& in=x->audio_inputs[0];auto& out=x->audio_outputs[0];
 if(in.channel_count!=2||out.channel_count!=2||!in.data32||!out.data32||!in.data32[0]||!in.data32[1]||!out.data32[0]||!out.data32[1])return CLAP_PROCESS_ERROR;
 uint32_t next=0,total=x->in_events?x->in_events->size(x->in_events):0;
 for(uint32_t frame=0;frame<x->frames_count;++frame){
  while(next<total){auto* h=x->in_events->get(x->in_events,next);if(h&&h->time>frame)break;event(s,h);++next;}
  for(unsigned c=0;c<2;++c)out.data32[c][frame]=in.data32[c][frame]*s.multiplier;
 }
 out.constant_mask=0;return CLAP_PROCESS_CONTINUE;
}
const void* CLAP_ABI extension(const clap_plugin_t*,const char* id){
 if(!id)return nullptr;if(!std::strcmp(id,CLAP_EXT_AUDIO_PORTS))return &ports;if(!std::strcmp(id,CLAP_EXT_PARAMS))return &params;return nullptr;
}
void CLAP_ABI mainThread(const clap_plugin_t*){}
uint32_t CLAP_ABI countPlugins(const clap_plugin_factory_t*){return 1;}
const clap_plugin_descriptor_t* CLAP_ABI describe(const clap_plugin_factory_t*,uint32_t i){return i==0?&descriptor:nullptr;}
const clap_plugin_t* CLAP_ABI create(const clap_plugin_factory_t*,const clap_host_t* host,const char* id){
 if(!host||!clap_version_is_compatible(host->clap_version)||!id||std::strcmp(id,pluginId))return nullptr;
 auto* s=new(std::nothrow) Instance;if(!s)return nullptr;
 s->api={&descriptor,s,init,destroy,activate,deactivate,start,stop,reset,process,extension,mainThread};
 return &s->api;
}
const clap_plugin_factory_t factory={countPlugins,describe,create};
bool CLAP_ABI entryInit(const char*){return true;}
void CLAP_ABI entryDeinit(){}
const void* CLAP_ABI getFactory(const char* id){return id&&!std::strcmp(id,CLAP_PLUGIN_FACTORY_ID)?&factory:nullptr;}
}
extern "C" CLAP_EXPORT const clap_plugin_entry_t clap_entry={CLAP_VERSION,entryInit,entryDeinit,getFactory};
