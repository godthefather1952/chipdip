// Test-only host for actual repository-generated CLAP binaries. The oracle is
// frozen BC08 scalar DSP, never the production block chain.
#define CLAP_EXPORT
#include <clap/clap.h>
#define chipdip bc08_clap_oracle
#include "../../tests/fixtures/bc09/legacy/dsp.hpp"
#undef chipdip
#include "eq_golden.hpp"
#include "batch1_vectors.hpp"
#include "v4_golden.hpp"
#include <array>
#include <bit>
#include <cmath>
#include <cstring>
#include <filesystem>
#include <iostream>
#include <fstream>
#include <functional>
#include <iterator>
#include <limits>
#include <stdexcept>
#if defined(_WIN32)
#define NOMINMAX
#include <windows.h>
#else
#include <dlfcn.h>
#endif
namespace{
void req(bool v,const char* msg){if(!v)throw std::runtime_error(msg);}
unsigned latencyNotifications=0;void CLAP_ABI latencyChanged(const clap_host_t*){++latencyNotifications;}
const clap_host_latency_t hostLatency={latencyChanged};
const void* CLAP_ABI ext(const clap_host_t*,const char* id){return id&&!std::strcmp(id,CLAP_EXT_LATENCY)?&hostLatency:nullptr;}
void CLAP_ABI request(const clap_host_t*){}
struct Stream{std::vector<uint8_t> bytes;size_t offset=0;};
int64_t CLAP_ABI writeState(const clap_ostream_t* st,const void* data,uint64_t n){auto& s=*static_cast<Stream*>(st->ctx);n=std::min<uint64_t>(n,5);const auto* b=static_cast<const uint8_t*>(data);s.bytes.insert(s.bytes.end(),b,b+n);return n;}
int64_t CLAP_ABI readState(const clap_istream_t* st,void* data,uint64_t n){auto& s=*static_cast<Stream*>(st->ctx);n=std::min<uint64_t>({n,3,s.bytes.size()-s.offset});if(n)std::memcpy(data,s.bytes.data()+s.offset,n);s.offset+=n;return n;}
struct Input{clap_event_param_value_t event{};clap_input_events_t api{this,size,get};
 static uint32_t CLAP_ABI size(const clap_input_events_t*){return 1;}
 static const clap_event_header_t* CLAP_ABI get(const clap_input_events_t* e,uint32_t i){return i?nullptr:&static_cast<Input*>(e->ctx)->event.header;}
 Input(clap_id id,double value,uint32_t frame){event.header={sizeof(event),frame,CLAP_CORE_EVENT_SPACE_ID,CLAP_EVENT_PARAM_VALUE,0};event.param_id=id;event.note_id=event.port_index=event.channel=event.key=-1;event.value=value;}
};
void stateTest(const clap_plugin_t* p,const clap_plugin_params_t* params,const char* mode,const std::filesystem::path& dir,clap_id valueId,clap_id mixId){
 const std::string m=mode;const bool legacy=m=="save-v1";
 auto* state=static_cast<const clap_plugin_state_t*>(p->get_extension(p,CLAP_EXT_STATE));req(state&&params->count(p)==(legacy?1u:2u),"state interfaces");
 clap_param_info_t info{};req(params->get_info(p,0,&info)&&info.id==valueId,"legacy parameter ID");
 if(!legacy)req(params->get_info(p,1,&info)&&info.id==mixId&&info.min_value==0&&info.max_value==1&&info.default_value==.25,"mix metadata");
 auto save=[&](const char* file){Stream s;clap_ostream_t out{&s,writeState};req(state->save(p,&out),"save");std::ofstream f(dir/file,std::ios::binary|std::ios::trunc);req(bool(f.write(reinterpret_cast<const char*>(s.bytes.data()),s.bytes.size())),"state file");};
 auto load=[&](const char* file){std::ifstream f(dir/file,std::ios::binary);req(bool(f),"open state");Stream s;s.bytes.assign(std::istreambuf_iterator<char>(f),{});clap_istream_t in{&s,readState};req(state->load(p,&in),"load");};
 auto verify=[&](clap_id id,double v){double x=0;req(params->get_value(p,id,&x)&&x==v,"parameter restore");};
 if(legacy){Input e(valueId,-12,0);params->flush(p,&e.api,nullptr);save("clap-v1.state");}
 else if(m=="migrate"){load("clap-v1.state");verify(mixId,1);}
 else if(m=="roundtrip"){
  load("clap-v2.state");verify(mixId,.25);
  std::ifstream f(dir/"clap-v2.state",std::ios::binary);Stream future;future.bytes.assign(std::istreambuf_iterator<char>(f),{});req(future.bytes.size()==32,"state fixture size");
  future.bytes[4]=3;const uint8_t record[]={0x23,0x01,0,0,0,0,0,0,0,0,0xe0,0x3f};future.bytes.insert(future.bytes.end(),record,record+12);
  auto attempt=[&](Stream x){clap_istream_t in{&x,readState};return state->load(p,&in);};
  req(attempt(future),"future unknown ID rejected");verify(valueId,-12);verify(mixId,.25);
  auto duplicate=future;duplicate.bytes[4]=4;duplicate.bytes.insert(duplicate.bytes.end(),record,record+12);req(!attempt(duplicate),"duplicate unknown ID accepted");
  auto invalid=future;invalid.bytes[42]=0xf8;invalid.bytes[43]=0x7f;req(!attempt(invalid),"NaN unknown accepted");verify(mixId,.25);
  std::cout<<"PASS unknown CLAP record skipped; duplicate and NaN rejected\n";
 }
 else throw std::runtime_error("unknown mode");
 verify(valueId,-12);
 req(p->activate(p,48000,1,257)&&p->start_processing(p),"activate");
 std::array<double,257> l{},r{},ol{},orr{};l.fill(.125);r.fill(-.25);double* ip[]={l.data(),r.data()},*op[]={ol.data(),orr.data()};
 clap_audio_buffer_t in{},out{};in.data64=ip;out.data64=op;in.channel_count=out.channel_count=2;clap_process_t d{};d.frames_count=257;d.audio_inputs=&in;d.audio_outputs=&out;d.audio_inputs_count=d.audio_outputs_count=1;
 Input edit(mixId,.25,129);if(m=="migrate")d.in_events=&edit.api;
 req(p->process(p,&d)==CLAP_PROCESS_CONTINUE,"process");const double gain=std::pow(10.,-12./20.);
 for(size_t i=0;i<l.size();++i){const double mix=m=="roundtrip"||(m=="migrate"&&i>=129)?.25:1;const double a=mix==1?l[i]*gain:l[i]+(l[i]*gain-l[i])*mix,b=mix==1?r[i]*gain:r[i]+(r[i]*gain-r[i])*mix;req(ol[i]==a&&orr[i]==b,"state audio or timed mix mismatch");}
 p->stop_processing(p);p->deactivate(p);
 if(m=="migrate"){verify(mixId,.25);save("clap-v2.state");std::ifstream f(dir/"clap-v2.state",std::ios::binary);Stream bad;bad.bytes.assign(std::istreambuf_iterator<char>(f),{});req(!bad.bytes.empty(),"bad fixture");bad.bytes.pop_back();clap_istream_t in{&bad,readState};req(!state->load(p,&in),"truncated accepted");verify(mixId,.25);}
 if(m=="roundtrip")save("clap-v2-copy.state");std::cout<<"PASS native CLAP state "<<m<<"\n";
}
void eqTest(const clap_plugin_t* p,const clap_plugin_params_t* params,const std::string& mode,const std::filesystem::path& dir,const std::array<uint32_t,4>& ids){
 using namespace eqtest;
 auto* state=static_cast<const clap_plugin_state_t*>(p->get_extension(p,CLAP_EXT_STATE));req(state&&params&&params->count(p)==4,"EQ interfaces");
 for(size_t i=0;i<4;++i){clap_param_info_t info{};req(params->get_info(p,i,&info)&&info.id==ids[i],"EQ stable metadata");}
 auto load=[&](std::vector<uint8_t> b){Stream s{std::move(b)};clap_istream_t in{&s,readState};return state->load(p,&in);};
 auto save=[&](){Stream s;clap_ostream_t out{&s,writeState};req(state->save(p,&out),"EQ save");return s.bytes;};
 auto verify=[&](size_t i,double expected){double v=0;req(params->get_value(p,ids[i],&v)&&std::abs(v-expected)<1e-12,"EQ parameter restore");};
 const bool migrate=mode=="migrate";req(migrate||mode=="roundtrip","EQ mode");
 req(load(migrate?legacy(0x32504443,ids,false):eqtest::read(dir/"clap-eq.state")),"EQ state load");
 verify(0,frequency);verify(1,mix);verify(2,migrate?0:gain);verify(3,migrate?defaultQ:q);
 auto render=[&](double hz,bool neutral,bool edit){
  req(p->activate(p,rate,1,257)&&p->start_processing(p),"EQ activate");
  std::array<double,257> l{},r{},ol{},orr{};double* ip[]={l.data(),r.data()},*op[]={ol.data(),orr.data()};
  clap_audio_buffer_t in{},out{};in.data64=ip;out.data64=op;in.channel_count=out.channel_count=2;
  clap_process_t d{};d.frames_count=257;d.audio_inputs=&in;d.audio_outputs=&out;d.audio_inputs_count=d.audio_outputs_count=1;
  Input gainEvent(ids[2],gain,17),qEvent(ids[3],q,29);
  for(size_t b=0;b<80;++b){for(size_t i=0;i<257;++i){l[i]=signal(b*257+i,hz);r[i]=-l[i];}
   d.in_events=edit&&b==0?&gainEvent.api:edit&&b==1?&qEvent.api:nullptr;
   req(p->process(p,&d)==CLAP_PROCESS_CONTINUE,"EQ process");
   if(b>=48)for(size_t i=0;i<257;++i){const double e=expected(b*257+i,hz,neutral);req(std::abs(ol[i]-e)<2e-7&&std::abs(orr[i]+e)<2e-7,"EQ GOLDEN_AUDIO_MISMATCH");}
  }
  p->stop_processing(p);p->deactivate(p);
 };
 if(migrate){render(1000,true,false);render(700,false,true);}
 render(1000,false,false);render(700,false,false);verify(2,gain);verify(3,q);
 auto bytes=save();req(bytes.size()==56&&bytes[3]==0x33,"EQ V3 state");
 auto bad=bytes;bad.resize(bad.size()-12);bad[4]=3;req(!load(bad),"missing Q in V3 accepted");verify(2,gain);verify(3,q);
 if(migrate)eqtest::write(dir/"clap-eq.state",bytes);else req(bytes==eqtest::read(dir/"clap-eq.state"),"EQ fresh instance roundtrip");
 std::cout<<"PASS CLAP EQ "<<mode<<" independent response and state\n";
}
// BC09-03: renders one fixture row through an activated plugin and verifies the independent oracle.
void renderRow(const clap_plugin_t* p,const batch1::Row& row){
 req(p->activate(p,row.rate,1,257)&&p->start_processing(p),"batch activate");p->reset(p);
 std::array<double,257> l{},r{},ol{},orr{};double* ip[]={l.data(),r.data()},*op[]={ol.data(),orr.data()};clap_audio_buffer_t in{},out{};in.data64=ip;out.data64=op;in.channel_count=out.channel_count=2;
 clap_process_t d{};d.audio_inputs=&in;d.audio_outputs=&out;d.audio_inputs_count=d.audio_outputs_count=1;
 for(size_t at=0;at<row.frames();){const auto n=std::min<size_t>(at%2?113:257,row.frames()-at);d.frames_count=n;d.steady_time=at;
  for(size_t i=0;i<n;++i){l[i]=row.sample(at+i,0);r[i]=row.sample(at+i,1);}req(p->process(p,&d)==CLAP_PROCESS_CONTINUE,"batch process");
  for(size_t i=0;i<n;++i){row.verify(at+i,0,ol[i],2e-7);row.verify(at+i,1,orr[i],2e-7);}at+=n;
 }p->stop_processing(p);p->deactivate(p);
}
// BC09-03 V2 state lifecycle for value/mix distortion exports: save non-default values, restore into a
// fresh instance, verify parameters and audio, and require atomic rejection of malformed records.
void distortionState(const clap_plugin_t* p,const clap_plugin_params_t* params,const batch1::Fixture& f,const std::function<const clap_plugin_t*()>& fresh){
 auto* st=static_cast<const clap_plugin_state_t*>(p->get_extension(p,CLAP_EXT_STATE));const bool ms=f.kind=="mid_side";const bool graphic=f.kind=="graphic_eq";const bool fb=f.kind=="feedback_delay"||f.kind=="ping_pong_delay";const bool a9=f.kind=="transient_shaper"||f.kind=="upward_compressor";const bool reverb=batch1::isReverb(f.kind);const size_t n=graphic?9:a9?(f.kind=="transient_shaper"?3:6):(reverb||fb||ms)?3:2;req(st&&f.params.size()==n,"batch state interfaces");
 const auto& row=f.stateRow();
 for(const auto& q:f.params){Input edit(q.id,row.plain(q.key),0);params->flush(p,&edit.api,nullptr);}
 auto save=[](const clap_plugin_t* x){auto* s=static_cast<const clap_plugin_state_t*>(x->get_extension(x,CLAP_EXT_STATE));Stream b;clap_ostream_t out{&b,writeState};req(s&&s->save(x,&out),"distortion save");return b.bytes;};
 auto load=[](const clap_plugin_t* x,std::vector<uint8_t> bytes){auto* s=static_cast<const clap_plugin_state_t*>(x->get_extension(x,CLAP_EXT_STATE));Stream b{std::move(bytes)};clap_istream_t in{&b,readState};return s->load(x,&in);};
 const auto bytes=save(p);req(bytes.size()==8+(n+(a9?1:0))*12&&bytes[0]==0x43&&bytes[1]==0x44&&bytes[2]==0x50&&bytes[3]==(fb?0x35:a9?0x34:(reverb||ms||graphic)?0x33:0x32)&&bytes[4]==n+(a9?1:0),"distortion V2 state layout");
 for(size_t i=0;i<n;++i){uint32_t id=0;std::memcpy(&id,bytes.data()+8+i*12,4);req(id==f.params[i].id,"distortion stable state ID");}
 const auto* q=fresh();auto* qp=static_cast<const clap_plugin_params_t*>(q->get_extension(q,CLAP_EXT_PARAMS));
 req(load(q,bytes),"distortion fresh restore");for(const auto& x:f.params){double v=0;req(qp->get_value(q,x.id,&v)&&v==row.plain(x.key),"distortion restored value");}
 req(save(q)==bytes,"distortion fresh re-save");
 auto truncated=bytes;truncated.pop_back();req(!load(q,truncated)&&save(q)==bytes,"truncated distortion state accepted or mutated");
 auto range=bytes;const double bad=f.params[0].max+1;std::memcpy(range.data()+12,&bad,8);req(!load(q,range)&&save(q)==bytes,"out-of-range distortion state accepted or mutated");
 auto nan=bytes;const double qn=std::numeric_limits<double>::quiet_NaN();std::memcpy(nan.data()+24,&qn,8);req(!load(q,nan)&&save(q)==bytes,"NaN distortion state accepted or mutated");
 // Earlier valid record changed, later record corrupt: nothing may be applied.
 auto partial=bytes;const double other=f.rows.front().value;std::memcpy(partial.data()+12,&other,8);std::memcpy(partial.data()+24,&qn,8);req(!load(q,partial)&&save(q)==bytes,"partially valid distortion state applied");
 if(fb){auto missing=bytes;missing.resize(bytes.size()-12);missing[4]=2;
  req(!load(q,missing)&&save(q)==bytes,"missing V5 feedback rejected");auto badFb=bytes;const double invalid=.96;std::memcpy(badFb.data()+badFb.size()-8,&invalid,8);req(!load(q,badFb)&&save(q)==bytes,"bad feedback rejected");
 }
 if(a9){
  uint32_t bypass=0;std::memcpy(&bypass,bytes.data()+8+n*12,4);req(bypass==0xfffffffeu,"A9 CLAP bypass ID");
  auto duplicate=bytes;duplicate.insert(duplicate.end(),bytes.begin()+8,bytes.begin()+20);duplicate[4]=static_cast<uint8_t>(n+2);
  auto missing=bytes;missing.erase(missing.begin()+8+(n-1)*12,missing.begin()+8+n*12);missing[4]=static_cast<uint8_t>(n);
  for(const auto& invalid:{duplicate,missing}){req(!load(q,invalid)&&save(q)==bytes,"A9 invalid V4 state accepted or mutated");}
  for(const auto& x:f.params){double v=0;req(qp->get_value(q,x.id,&v)&&v==row.plain(x.key),"A9 restored value after invalid state");}
 }
 if(reverb){auto missing=bytes;missing.resize(missing.size()-12);missing[4]=2;req(!load(q,missing)&&save(q)==bytes,"missing damping accepted");auto invalid=bytes;const double badDamp=1.01;std::memcpy(invalid.data()+invalid.size()-8,&badDamp,8);req(!load(q,invalid)&&save(q)==bytes,"invalid damping accepted");}
 if(ms){
  req(row.value!=0&&row.gain!=0&&row.mix>0&&row.mix<1,"non-default mid/side fixture");
  const auto it=std::find_if(f.params.begin(),f.params.end(),[](const auto& x){return x.key=="gain";});req(it!=f.params.end(),"side parameter");
  const size_t j=static_cast<size_t>(it-f.params.begin()),o=8+j*12;
  const double high=it->max+1;
  auto sideRange=bytes;std::memcpy(sideRange.data()+o+4,&high,8);
  auto sideNan=bytes;std::memcpy(sideNan.data()+o+4,&qn,8);
  auto duplicate=bytes;duplicate.insert(duplicate.end(),bytes.begin()+o,bytes.begin()+o+12);duplicate[4]=4;
  auto missing=bytes;missing.erase(missing.begin()+o,missing.begin()+o+12);missing[4]=2;
  for(const auto& malformed:{sideRange,sideNan,duplicate,missing}){
   req(!load(q,malformed)&&save(q)==bytes,"malformed mid_side V3 state accepted or changed");
   for(const auto& x:f.params){double v=0;req(qp->get_value(q,x.id,&v)&&v==row.plain(x.key),"mid_side rejected state altered value");}
  }
 }
 if(graphic){
  auto missing=bytes;missing.resize(bytes.size()-12);missing[4]=8;
  auto duplicate=bytes;duplicate.insert(duplicate.end(),bytes.end()-12,bytes.end());duplicate[4]=10;
  auto badBand=bytes;const double tooHigh=12.01;std::memcpy(badBand.data()+bytes.size()-8,&tooHigh,8);
  for(const auto& badState:{missing,duplicate,badBand})req(!load(q,badState)&&save(q)==bytes,"graphic band invalid state accepted or mutated");
 }
 renderRow(q,row);q->destroy(q);
 std::cout<<"PASS CLAP "<<f.kind<<(fb?" V5":a9?" V4":(reverb||ms||graphic)?" V3":" V2")<<" state fresh-instance restore, audio and atomic rejection\n";
}
void batchTest(const clap_plugin_t* p,const clap_plugin_params_t* params,const batch1::Fixture& f,const std::function<const clap_plugin_t*()>& fresh){
 req(params&&params->count(p)==f.params.size()+((f.kind=="de_esser"||f.kind=="transient_shaper"||f.kind=="upward_compressor")?1:0),"batch parameter count");
 for(size_t i=0;i<f.params.size();++i){clap_param_info_t info{};const auto& q=f.params[i];req(params->get_info(p,i,&info)&&info.id==q.id&&info.min_value==q.min&&info.max_value==q.max,"batch metadata");
  const bool selector=q.key=="value"&&(f.kind=="mono"||f.kind=="polarity_invert");req(bool(info.flags&CLAP_PARAM_IS_STEPPED)==selector,"discrete selector metadata");}
 for(const auto& row:f.rows){
  for(const auto& q:f.params){Input edit(q.id,row.plain(q.key),0);params->flush(p,&edit.api,nullptr);double v=0;req(params->get_value(p,q.id,&v)&&v==row.plain(q.key),"batch edit");}
  renderRow(p,row);
 }
 if(!f.rows.empty()&&(f.rows.front().distortion||f.rows.front().modulation||f.rows.front().utility||f.kind=="mid_side"||f.rows.front().graphic()||f.rows.front().a9()))distortionState(p,params,f,fresh);
 f.passed();
}
struct ManyInputs{
 std::vector<clap_event_param_value_t> items;clap_input_events_t api{this,size,get};
 static uint32_t CLAP_ABI size(const clap_input_events_t* p){return static_cast<uint32_t>(static_cast<ManyInputs*>(p->ctx)->items.size());}
 static const clap_event_header_t* CLAP_ABI get(const clap_input_events_t* p,uint32_t i){auto& a=static_cast<ManyInputs*>(p->ctx)->items;return i<a.size()?&a[i].header:nullptr;}
 void add(clap_id id,double v,uint32_t frame){Input x(id,v,frame);items.push_back(x.event);}
};
void latencyTest(const clap_plugin_t* p,const clap_plugin_params_t* params,bool capacity){
 auto* latency=static_cast<const clap_plugin_latency_t*>(p->get_extension(p,CLAP_EXT_LATENCY));req(latency&&params,"latency and params");
 const unsigned count=capacity?97:7;req(params->count(p)==count,"actual parameter capacity");
 clap_param_info_t info{};req(params->get_info(p,count-1,&info)&&(info.flags&CLAP_PARAM_IS_BYPASS),"explicit bypass");
 const auto bypassId=info.id;
 for(double sr:{44100.,48000.,96000.}){
  Input off(bypassId,0,0);params->flush(p,&off.api,nullptr);
  req(p->activate(p,sr,1,257),"latency activate");const auto L=capacity?0u:2u*static_cast<unsigned>(std::ceil(sr/1000.));
  req(latency->get(p)==L,"CLAP host reported latency");req(p->start_processing(p),"latency start");
  std::array<double,257> l{},r{},ol{},orr{};double* ip[]={l.data(),r.data()},*op[]={ol.data(),orr.data()};clap_audio_buffer_t in{},out{};in.data64=ip;out.data64=op;in.channel_count=out.channel_count=2;
  clap_process_t d{};d.audio_inputs=&in;d.audio_outputs=&out;d.audio_inputs_count=d.audio_outputs_count=1;
  if(capacity){
   ManyInputs edits;for(unsigned frame=0;frame<41;++frame)for(unsigned i=0;i<96;++i){clap_param_info_t q{};req(params->get_info(p,i,&q),"96 metadata");edits.add(q.id,frame%2?q.max_value:q.min_value,frame);}
   d.frames_count=41;d.in_events=&edits.api;l.fill(.02);r.fill(-.01);req(p->process(p,&d)==CLAP_PROCESS_CONTINUE,"3936 real CLAP events");
   for(unsigned i=0;i<41;++i)req(std::isfinite(ol[i])&&std::isfinite(orr[i]),"capacity finite");
  }else{
   for(bool bypass:{false,true}){p->reset(p);Input initial(bypassId,0,0);params->flush(p,&initial.api,nullptr);
    for(size_t at=0;at<L+150;){const auto n=static_cast<uint32_t>(std::min<size_t>(37,L+150-at));l.fill(0);r.fill(0);if(!at){l[0]=.8;r[0]=-.4;}
     Input toggle(bypassId,1,1);d.frames_count=n;d.steady_time=at;d.in_events=bypass&&!at?&toggle.api:nullptr;req(p->process(p,&d)==CLAP_PROCESS_CONTINUE,"impulse process");
     for(size_t i=0;i<n;++i){const double expected=at+i==L?(bypass?.8:std::pow(10.,-12./20.)):0;req(std::abs(ol[i]-expected)<1e-9&&std::abs(orr[i]+expected*.5)<1e-9,"CLAP wet/bypass impulse latency");}at+=n;
    }
   }
  }p->stop_processing(p);p->deactivate(p);
 }if(!capacity)req(latencyNotifications==3,"CLAP latency notification on rate changes");
 std::cout<<"PASS CLAP "<<(capacity?"96 DSP parameters and 3936 events":"reported latency and aligned bypass impulse")<<"\n";
}
void v4StateTest(const clap_plugin_t* p,const clap_plugin_params_t* params,const v4test::Fixture& f,bool roundtrip){
 const v4test::Reference reference(f);
 auto* state=static_cast<const clap_plugin_state_t*>(p->get_extension(p,CLAP_EXT_STATE));req(state&&params&&params->count(p)==f.controls.size()+1,"V4 interfaces");
 auto load=[&](const v4test::Bytes& b){Stream s;s.bytes=b;clap_istream_t in{&s,readState};return state->load(p,&in);};
 auto save=[&](){Stream s;clap_ostream_t out{&s,writeState};req(state->save(p,&out),"V4 save");return s.bytes;};
 req(load(v4test::read(f.file(roundtrip?".saved.state":".state"))),"V4 load");
 auto verify=[&](){for(const auto& q:f.controls){double x=0;req(params->get_value(p,q.id,&x)&&std::abs(x-q.plain)<1e-8,"V4 restored control");}double bypass=1;req(params->get_value(p,0xfffffffeu,&bypass)&&bypass==0,"V4 bypass default");};
 verify();const auto saved=save();f.checkState(saved,0x504443,true);
 if(roundtrip){req(saved==v4test::read(f.file(".saved.state")),"V4 fresh CLAP serialization");req(!load(f.malformed(saved)),"V4 incomplete state accepted");req(saved==save(),"V4 rejection changed CLAP state");verify();}
 else v4test::write(f.file(".saved.state"),saved);
 req(p->activate(p,v4test::rate,1,257)&&p->start_processing(p),"V4 activate");p->reset(p);
 std::array<double,257> l{},r{},ol{},orr{};double* ip[]={l.data(),r.data()},*op[]={ol.data(),orr.data()};clap_audio_buffer_t in{},out{};in.data64=ip;out.data64=op;in.channel_count=out.channel_count=2;clap_process_t d{};d.audio_inputs=&in;d.audio_outputs=&out;d.audio_inputs_count=d.audio_outputs_count=1;
 for(size_t at=0;at<v4test::frames;){const auto n=std::min<size_t>(257,v4test::frames-at);d.frames_count=n;d.steady_time=at;for(size_t i=0;i<n;++i){l[i]=v4test::sample(at+i,0);r[i]=v4test::sample(at+i,1);}
  req(p->process(p,&d)==CLAP_PROCESS_CONTINUE,"V4 CLAP render");for(size_t i=0;i<n;++i){reference.verify(at+i,0,ol[i],2e-8);reference.verify(at+i,1,orr[i],2e-8);}at+=n;
 }p->stop_processing(p);p->deactivate(p);std::cout<<"PASS V4 "<<(roundtrip?"roundtrip":"migrate")<<" V"<<f.version<<" CLAP defaults and audio\n";
}
}
int main(int argc,char** argv){try{
 const bool v4Mode=argc==6&&std::string(argv[3])=="--v4-state";const bool latencyMode=argc==4&&(std::string(argv[3])=="--latency"||std::string(argv[3])=="--capacity");const bool batchMode=argc==5&&std::string(argv[3])=="--batch";const bool eqMode=argc==10&&std::string(argv[3])=="--eq";const bool stateMode=argc==8&&std::string(argv[3])=="--state";
 req(v4Mode||latencyMode||batchMode||eqMode||stateMode||(argc>=5&&(argc-3)%2==0),"usage: host binary identity kind value ... or --state mode dir value-id mix-id");
 const auto path=std::filesystem::u8path(argv[1]);
#if defined(_WIN32)
 auto lib=LoadLibraryW(path.c_str());req(lib!=nullptr,"load");auto* entry=reinterpret_cast<const clap_plugin_entry_t*>(GetProcAddress(lib,"clap_entry"));
#else
 auto lib=dlopen(path.c_str(),RTLD_NOW|RTLD_LOCAL);req(lib!=nullptr,"load");auto* entry=static_cast<const clap_plugin_entry_t*>(dlsym(lib,"clap_entry"));
#endif
 req(entry&&entry->init(argv[1]),"entry");
 auto* factory=static_cast<const clap_plugin_factory_t*>(entry->get_factory(CLAP_PLUGIN_FACTORY_ID));req(factory&&factory->get_plugin_count(factory)==1,"factory");
 auto* desc=factory->get_plugin_descriptor(factory,0);req(desc&&!std::strcmp(desc->id,argv[2]),"identity");
 clap_host_t host{CLAP_VERSION,nullptr,"BC09 golden","CHIPDIP","","0.1",ext,request,request,request};
 auto* p=factory->create_plugin(factory,&host,desc->id);req(p&&p->init(p),"init");
 auto* params=static_cast<const clap_plugin_params_t*>(p->get_extension(p,CLAP_EXT_PARAMS));
 if(v4Mode){v4StateTest(p,params,v4test::Fixture(std::filesystem::u8path(argv[4])),std::string(argv[5])=="roundtrip");}
 else if(latencyMode){latencyTest(p,params,std::string(argv[3])=="--capacity");}
 else if(batchMode){batchTest(p,params,batch1::Fixture(std::filesystem::u8path(argv[4])),[&]{auto* x=factory->create_plugin(factory,&host,desc->id);req(x&&x->init(x),"fresh init");return x;});}
 else if(eqMode){eqTest(p,params,argv[4],std::filesystem::u8path(argv[5]),eqtest::parseIds(argv+6));}
 else if(stateMode){stateTest(p,params,argv[4],std::filesystem::u8path(argv[5]),static_cast<clap_id>(std::stoul(argv[6])),static_cast<clap_id>(std::stoul(argv[7])));}
 else{
 req(params&&params->count(p)==static_cast<unsigned>((argc-3)/2),"parameter count");
 for(int i=3;i<argc;i+=2){clap_param_info_t info{};req(params->get_info(p,(i-3)/2,&info)&&info.default_value==std::stod(argv[i+1]),"parameter default");}
 for(double sr:{44100.,48000.,96000.}){
  req(p->activate(p,sr,1,257)&&p->start_processing(p),"activate");p->reset(p);
  std::array<std::vector<bc08_clap_oracle::Stage>,2> reference;
  for(auto& chain:reference)for(int i=3;i<argc;i+=2)chain.emplace_back(argv[i],std::stod(argv[i+1]),sr);
  std::array<double,257> l{},r{},ol{},orr{};double* inPtr[]={l.data(),r.data()},*outPtr[]={ol.data(),orr.data()};
  clap_audio_buffer_t in{},out{};in.data64=inPtr;out.data64=outPtr;in.channel_count=out.channel_count=2;
  clap_process_t proc{};proc.audio_inputs=&in;proc.audio_outputs=&out;proc.audio_inputs_count=proc.audio_outputs_count=1;
  size_t offset=0;
  for(size_t block=0;block<100;++block){
   proc.frames_count=block%2?127:257;proc.steady_time=offset;
   for(size_t i=0;i<proc.frames_count;++i){const double t=offset+i;const double amp=block<2?0:block<10?.003:block<80?.35:0;l[i]=amp*std::sin(t*.13);r[i]=amp*.7*std::cos(t*.17);}
   req(p->process(p,&proc)==CLAP_PROCESS_CONTINUE,"process");
   for(size_t i=0;i<proc.frames_count;++i)for(size_t ch=0;ch<2;++ch){
    double expected=ch?r[i]:l[i];for(auto& stage:reference[ch])expected=stage.process(expected);
    const double actual=ch?orr[i]:ol[i];
    if(!std::isfinite(actual)||std::bit_cast<uint64_t>(actual)!=std::bit_cast<uint64_t>(expected)){std::cerr<<"GOLDEN_AUDIO_MISMATCH rate="<<sr<<" frame="<<offset+i<<" channel="<<ch<<" actual="<<actual<<" expected="<<expected<<"\n";return 42;}
   }
   offset+=proc.frames_count;
  }
  p->stop_processing(p);p->deactivate(p);
 }
 }
 p->destroy(p);entry->deinit();
#if defined(_WIN32)
 FreeLibrary(lib);
#else
 dlclose(lib);
#endif
 std::cout<<"PASS bit-identical exported CLAP "<<argv[2]<<" (3 rates, stereo, uneven blocks)\n";return 0;
 }catch(const batch1::Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
