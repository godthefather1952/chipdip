#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <functional>
#include <span>
#include <stdexcept>
#include <utility>
namespace chipdip::midi {
using Frame=std::array<double,2>;
constexpr size_t maxFrames=8192,maxEvents=4096,maxOutstanding=4096;
struct Packet{size_t offset;uint8_t status,data1,data2;};
enum class Type{on,off,sustain,allNotesOff,allSoundOff,bend,volume};
struct Event{Type type{};unsigned channel=0,key=0,value=0;};
struct Mapping{
 std::array<unsigned,16> channel{0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15};int transpose=0;
 bool valid()const noexcept{if(transpose< -12||transpose>12)return false;std::array<bool,16> seen{};for(auto c:channel){if(c>=16||seen[c])return false;seen[c]=true;}return true;}
};
inline bool decode(const Packet& p,const Mapping& m,Event& e)noexcept{
 if(p.status<0x80||p.status>=0xf0||p.data1>127||p.data2>127)return false;
 e={};e.channel=m.channel[p.status&15];e.value=p.data2;
 switch(p.status&0xf0){
 case 0x80:case 0x90:{const int k=int(p.data1)+m.transpose;if(k<0||k>127)return false;e.key=unsigned(k);e.type=(p.status&0xf0)==0x90&&p.data2?Type::on:Type::off;return true;}
 case 0xb0:switch(p.data1){case 64:e.type=Type::sustain;return true;case 123:e.type=Type::allNotesOff;return p.data2==0;case 120:e.type=Type::allSoundOff;return p.data2==0;case 7:e.type=Type::volume;return true;default:return false;}
 case 0xe0:e.type=Type::bend;e.value=unsigned(p.data1)+128u*p.data2;return true;
 default:return false;
 }
}
inline double bendSemitones(unsigned v)noexcept{return v<8192?2*(double(v)-8192)/8192:2*(double(v)-8192)/8191;}
struct Report{bool ok=false;size_t ons=0,offs=0,steals=0,orphanOffs=0,unmatchedOffs=0;};
// Source contract: immutable prepared support domain, noexcept bounded start/bend/release/reset/tick/idle.
// No source ownership or allocation in the audio callback. All slots use the same source contract.
template<class Voice,size_t N>class Engine{
 static_assert(N>=1&&N<=32);
 struct Key{uint32_t next=0,first=0;uint32_t count()const noexcept{return next-first;}};
 using Ledger=std::array<std::array<Key,128>,16>;
 struct Slot{bool active=false,held=false,sustained=false;unsigned channel=0,key=0;uint32_t token=0;double velocity=0;};
 struct Ramp{double current=1,target=1,delta=0;size_t left=0;void set(double v,size_t n)noexcept{target=v;left=n;delta=(v-current)/n;}double tick()noexcept{if(left){if(--left)current+=delta;else current=target;}return current;}};
 std::array<Voice,N> voices;std::array<Slot,N> slots{};std::array<size_t,N> order{};Ledger ledger{};size_t outstanding=0,steps;Mapping mapping;
 std::array<bool,16> pedal{};std::array<double,16> bends{};std::array<Ramp,16> volumes{};
 static bool ledgerEvent(Ledger& l,size_t& count,const Event& e)noexcept{
  auto& k=l[e.channel][e.key];if(e.type==Type::on){if(count==maxOutstanding)return false;++k.next;++count;}
  else if(e.type==Type::off&&k.count()){++k.first;--count;}
  else if(e.type==Type::allNotesOff||e.type==Type::allSoundOff){for(auto& q:l[e.channel]){count-=q.count();q.first=q.next;}}return true;
 }
 size_t choose()const noexcept{
  for(size_t i=0;i<N;++i)if(!slots[i].active)return i;
  for(auto i:order)if(!slots[i].held&&!slots[i].sustained)return i;
  for(auto i:order)if(slots[i].sustained)return i;
  return order.front();
 }
 void newest(size_t i)noexcept{auto at=std::find(order.begin(),order.end(),i);std::rotate(at,at+1,order.end());}
 void off(size_t i)noexcept{auto& s=slots[i];s.held=false;s.sustained=pedal[s.channel];if(!s.sustained)voices[i].release();}
 void apply(const Event& e,Report& report)noexcept{
  auto& k=ledger[e.channel][e.key];const uint32_t token=e.type==Type::on?k.next:k.first;const bool pending=k.count()!=0;ledgerEvent(ledger,outstanding,e);
  switch(e.type){
  case Type::on:{const size_t i=choose();if(slots[i].active){++report.steals;voices[i].reset();}slots[i]={true,true,false,e.channel,e.key,token,double(e.value)/127};newest(i);voices[i].start(e.key,bends[e.channel]);++report.ons;break;}
  case Type::off:{++report.offs;if(!pending){++report.unmatchedOffs;break;}bool found=false;for(size_t i=0;i<N;++i){auto& s=slots[i];if(s.active&&s.held&&s.channel==e.channel&&s.key==e.key&&s.token==token){off(i);found=true;break;}}if(!found)++report.orphanOffs;break;}
  case Type::sustain:pedal[e.channel]=e.value>=64;if(!pedal[e.channel])for(size_t i=0;i<N;++i)if(slots[i].active&&slots[i].channel==e.channel&&slots[i].sustained){slots[i].sustained=false;voices[i].release();}break;
  case Type::allNotesOff:for(size_t i=0;i<N;++i)if(slots[i].active&&slots[i].channel==e.channel&&slots[i].held)off(i);break;
  case Type::allSoundOff:for(size_t i=0;i<N;++i)if(slots[i].active&&slots[i].channel==e.channel){voices[i].reset();slots[i]={};}pedal[e.channel]=false;break;
  case Type::bend:bends[e.channel]=bendSemitones(e.value);for(size_t i=0;i<N;++i)if(slots[i].active&&slots[i].channel==e.channel)voices[i].bend(slots[i].key,bends[e.channel]);break;
  case Type::volume:volumes[e.channel].set(double(e.value)/127,steps);break;
  }
 }
public:
 Engine(double rate,Mapping m,std::array<Voice,N> prepared):voices(std::move(prepared)),steps(1),mapping(m){if(!std::isfinite(rate)||rate<44100||rate>768000||std::floor(rate)!=rate||!mapping.valid())throw std::invalid_argument("MIDI preparation");steps=static_cast<size_t>(std::lround(rate*.005));reset();}
 void reset()noexcept{for(size_t i=0;i<N;++i){voices[i].reset();slots[i]={};order[i]=i;}ledger={};outstanding=0;pedal.fill(false);bends.fill(0);volumes={};}
 size_t active()const noexcept{size_t n=0;for(const auto& s:slots)n+=s.active;return n;}
 size_t pending()const noexcept{return outstanding;}
 size_t latencyFrames()const noexcept{return 0;}
 Report process(std::span<Frame> output,std::span<const Packet> packets)noexcept{
  if(output.size()>maxFrames||packets.size()>maxEvents)return {};
  const std::less<const void*> less;if(!output.empty()&&!packets.empty()&&less(output.data(),packets.data()+packets.size())&&less(packets.data(),output.data()+output.size()))return {};
  Ledger check=ledger;size_t count=outstanding,prior=0;Event e;
  for(const auto& p:packets){if(p.offset>=output.size()||p.offset<prior||!decode(p,mapping,e)||(e.type==Type::on&&!voices[0].supports(e.key))||!ledgerEvent(check,count,e))return {};prior=p.offset;}
  Report report{true};size_t at=0;for(size_t f=0;f<output.size();++f){while(at<packets.size()&&packets[at].offset==f){decode(packets[at++],mapping,e);apply(e,report);}
   std::array<double,16> gain{};for(size_t c=0;c<16;++c)gain[c]=volumes[c].tick();Frame sum{};
   for(size_t i=0;i<N;++i){auto& s=slots[i];if(!s.active)continue;const Frame x=voices[i].tick();const double g=s.velocity*gain[s.channel]/N;for(size_t c=0;c<2;++c)sum[c]+=g*x[c];if(voices[i].idle())s={};}
   output[f]=sum;
  }return report;
 }
};
}
