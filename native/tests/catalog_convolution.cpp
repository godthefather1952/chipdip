#include "catalog_convolution.hpp"
#include <chrono>
#include <cstdlib>
#include <iostream>
#include <limits>
#include <new>
#include <string>
using namespace chipdip::convolution;
static bool watch=false;static size_t allocations=0;
void* operator new(size_t n){if(watch)++allocations;if(auto p=std::malloc(n?n:1))return p;throw std::bad_alloc();}
void* operator new[](size_t n){return ::operator new(n);}
void operator delete(void* p)noexcept{std::free(p);}void operator delete[](void* p)noexcept{std::free(p);}
void operator delete(void* p,size_t)noexcept{std::free(p);}void operator delete[](void* p,size_t)noexcept{std::free(p);}
namespace {
constexpr double tolerance=2e-9;double maxError=0;
struct Mismatch{};
void req(bool b,const char* why){if(!b)throw std::runtime_error(why);}
void near(double a,double b,const char* why,double t=tolerance){if(!std::isfinite(a)||std::abs(a-b)>t){std::cerr<<"GOLDEN_AUDIO_MISMATCH convolution_reverb "<<why<<" actual="<<a<<" expected="<<b<<"\n";throw Mismatch{};}maxError=std::max(maxError,std::abs(a-b));}
template<class F>void rejects(F f){try{f();}catch(const std::invalid_argument&){return;}throw std::runtime_error("invalid preparation accepted");}
std::vector<double> ir(size_t n,int channel){std::vector<double> h(n);for(size_t i=0;i<n;++i)h[i]=.012*std::sin(.07*i+channel)*std::exp(-double(i)/700);h[0]=channel?-.3:.6;h[n-1]=channel?.11:-.17;return h;}
Frame stimulus(size_t i){return {.3*std::sin(.093*i)+.06*std::cos(.29*i),-.2*std::cos(.071*i)+.05*std::sin(.23*i)};}
void run(Processor& p,std::vector<Frame>& a,size_t block,std::span<const Event> events={}){
 size_t e=0;for(size_t at=0;at<a.size();){const size_t len=std::min(block,a.size()-at);std::array<Event,4> local{};size_t n=0;while(e<events.size()&&events[e].offset<at+len){local[n]=events[e++];local[n++].offset-=at;}
 watch=true;const bool ok=p.process(std::span(a).subspan(at,len),std::span(local.data(),n));watch=false;req(ok,"processing");at+=len;}
}
void fixture(uint32_t sr,size_t channels,bool stereoIR){
 const auto h=ir(1537,0),r=ir(1537,1);PreparedIR asset(sr,sr,h,stereoIR?std::span<const double>(r):std::span<const double>{});Processor a(asset,channels),b(asset,channels);
 const size_t signalFrames=1200,N=signalFrames+h.size()-1+partition+8,ramp=std::max<size_t>(1,std::lround(sr*.005));
 std::vector<Frame> x(N),y(N);for(size_t i=0;i<signalFrames;++i)x[i]=y[i]=stimulus(i);
 const std::array<Event,3> events{{{13,.25,false},{800,.8,true},{1000,.4,false}}};run(a,x,257,events);run(b,y,73,events);
 double mix=1,from=1,to=1;size_t eventAt=0,start=0;bool immediate=true;
 for(size_t i=0;i<N;++i){if(eventAt<events.size()&&events[eventAt].offset==i){from=mix;to=events[eventAt].mix;start=i;immediate=events[eventAt++].immediate;}mix=immediate?to:from+(to-from)*std::min(1.,double(i-start+1)/ramp);
  for(size_t c=0;c<channels;++c){long double wet=0;double dry=0;if(i>=partition){const size_t n=i-partition;dry=n<signalFrames?stimulus(n)[c]:0;const auto& t=stereoIR&&c?r:h;for(size_t k=0;k<t.size()&&k<=n;++k)if(n-k<signalFrames)wet+=static_cast<long double>(t[k])*stimulus(n-k)[c];}near(x[i][c],dry+mix*(double(wet)-dry),"direct convolution and automation");req(x[i][c]==y[i][c],"partition exact");}
 }
 req(a.latencyFrames()==512&&a.tailFrames()==1536&&a.targetMix()==.4,"latency/tail/target");
 std::array<Frame,3> bad{{{.1,.2},{.2,.3},{.3,.4}}},good=bad;const std::array<Event,2> invalid{{{0,0,false},{2,1.01,false}}};req(!a.process(bad,invalid)&&bad==good&&a.targetMix()==.4,"atomic event");bad[2][0]=std::numeric_limits<double>::quiet_NaN();req(!a.process(bad)&&bad[0]==good[0]&&bad[1]==good[1]&&std::isnan(bad[2][0]),"atomic samples");bad=good;req(a.process(bad)&&b.process(good)&&bad==good,"atomic history");
 a.reset();Processor fresh(asset,channels,.4);std::vector<Frame> u(2048),v(2048);for(size_t i=0;i<u.size();++i)u[i]=v[i]=stimulus(i);run(a,u,257);run(fresh,v,73);req(u==v,"reset matches fresh");a.reset();u.assign(2048,{});run(a,u,73);req(std::all_of(u.begin(),u.end(),[](Frame f){return f==Frame{};}),"silence");
 Processor dry(asset,channels,0),bypass(asset,channels,1);std::array<Frame,1024> d{},z{};std::array<bool,1024> mask{};mask.fill(true);for(size_t i=0;i<d.size();++i)d[i]=z[i]=stimulus(i);req(dry.process(d)&&bypass.process(z,{},mask)&&d==z,"latency-aligned bypass");for(size_t i=0;i<d.size();++i)for(size_t c=0;c<channels;++c)req(d[i][c]==(i<512?0:stimulus(i-512)[c]),"delayed dry exact");
}
void resampling(){
 const std::array<double,5> h{.4,-.1,.2,0,-.05};for(auto [source,target]:{std::pair{44100u,48000u},{48000u,44100u},{96000u,48000u},{48000u,192000u},{192000u,44100u},{8000u,768000u}}){PreparedIR a(source,target,h);const long double ratio=static_cast<long double>(source)/target,fc=std::min(1.L,1/ratio),pi=std::numbers::pi_v<long double>;req(a.frames()==(uint64_t(h.size())*target+source-1)/source,"resample length");for(size_t i=0;i<a.frames();++i){long double expected=0;for(size_t k=0;k<h.size();++k){const long double z=fc*(i*ratio-k);if(std::abs(z)>32)continue;const long double sinc=z==0?1:std::sin(pi*z)/(pi*z);expected+=h[k]*fc*sinc*(.5L+.5L*std::cos(pi*z/32));}near(a.taps(0)[i],double(expected*ratio),"independent sinc",2e-12);}}
 std::vector<double> hi(4096),lo(4096);for(size_t i=0;i<hi.size();++i){hi[i]=.1*std::sin(2*std::numbers::pi*30000*i/96000);lo[i]=.1*std::sin(2*std::numbers::pi*4000*i/96000);}PreparedIR high(96000,48000,hi),low(96000,48000,lo);double eh=0,el=0;for(size_t i=128;i<high.frames()-128;++i){eh+=high.taps(0)[i]*high.taps(0)[i];el+=low.taps(0)[i]*low.taps(0)[i];}const double db=10*std::log10(eh/el);std::cout<<"D10_RESAMPLE alias_dB="<<db<<"\n";req(db<=-55,"downsample stopband");
 const auto r=ir(123,1);PreparedIR a(48000,44100,r),b(48000,44100,r);req(std::equal(a.taps(0).begin(),a.taps(0).end(),b.taps(0).begin()),"deterministic reprepare");
 // Reconstruct from same authorized in-memory PCM and settings. Not a project/host state serializer.
 Processor x(a,2,.37),y(b,2,.37);std::vector<Frame> p(2048),q(2048);for(size_t i=0;i<p.size();++i)p[i]=q[i]=stimulus(i);run(x,p,73);run(y,q,257);req(p==q,"reprepared settings/audio");
 rejects([&]{PreparedIR a(0,48000,h);});rejects([&]{PreparedIR a(48000,769000,h);});rejects([&]{PreparedIR a(48000,48000,{});});rejects([&]{PreparedIR a(48000,48000,h,std::span(h).first(4));});
 auto invalid=h;invalid[0]=std::numeric_limits<double>::infinity();rejects([&]{PreparedIR a(48000,48000,invalid);});invalid[0]=1.01;rejects([&]{PreparedIR a(48000,48000,invalid);});std::vector<double> oversize(maxTaps+1),loud(2048,1),up(2000);rejects([&]{PreparedIR a(192000,192000,oversize);});rejects([&]{PreparedIR a(8000,768000,up);});rejects([&]{PreparedIR a(48000,48000,loud);});PreparedIR stereo(48000,48000,h,h);rejects([&]{Processor a(stereo,1);});rejects([&]{Processor a(stereo,2,-.1);});
}
void longImpulse(){
 std::vector<double> h(maxTaps),r(maxTaps);h[0]=.25;h[512]=-.2;h[maxTaps-1]=.5;r[1]=-.3;r[8193]=.18;r[maxTaps-1]=-.4;PreparedIR a(192000,192000,h,r);Processor p(a,2);req(p.spectrumBytes()==16u*1024*1024,"spectral cap");std::vector<Frame> x(maxTaps+512+8);x[0]={1,1};run(p,x,8192);for(size_t i=0;i<x.size();++i)for(size_t c=0;c<2;++c)near(x[i][c],i>=512&&i-512<maxTaps?(c?r:h)[i-512]:0,"max IR impulse/tail",1e-10);std::cout<<"D10_LONG taps="<<maxTaps<<" spectrum_bytes="<<p.spectrumBytes()<<" tail_frames="<<p.tailFrames()<<"\n";
}
void benchmark(size_t length,uint32_t sr,double limit){auto h=ir(length,0);PreparedIR a(sr,sr,h);Processor p(a,2);std::array<Frame,512> x{};std::array<double,3> time{};for(auto& t:time){auto start=std::chrono::steady_clock::now();for(size_t i=0;i<128;++i){x.fill({.1,-.2});watch=true;bool ok=p.process(x);watch=false;req(ok,"benchmark");}t=std::chrono::duration<double,std::nano>(std::chrono::steady_clock::now()-start).count()/(128.*512);}std::sort(time.begin(),time.end());std::cout<<"D10_BUDGET rate="<<sr<<" taps="<<length<<" ns_per_stereo_frame="<<time[1]<<" budget="<<limit<<"\n";req(time[1]>0&&time[1]<=limit,"performance budget");}
}
int main(int argc,char** argv){try{req(argc==2&&std::string(argv[1])=="convolution_reverb","kind");for(uint32_t sr:{44100u,48000u,88200u,96000u,192000u,384000u,768000u}){fixture(sr,1,false);fixture(sr,2,false);fixture(sr,2,true);}resampling();longImpulse();benchmark(8192,192000,2500);benchmark(maxTaps,96000,10000);req(allocations==0,"callback allocations");std::cout<<"PASS D10 21 reference fixtures max_error="<<maxError<<" callback_allocations="<<allocations<<"\n";return 0;}catch(const Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
