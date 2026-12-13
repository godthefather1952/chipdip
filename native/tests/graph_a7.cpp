#include "graph_runtime.hpp"
#include "graph_a7_fixture.hpp"
#include <bit>
#include <chrono>
#include <cstdlib>
#include <iostream>
#include <limits>
#include <new>
#include <string>
using namespace chipdip;
using namespace chipdip::graph;
using v2::Parameter;
static bool watch=false;static size_t allocations=0;
void* operator new(size_t n){if(watch)++allocations;if(auto p=std::malloc(n?n:1))return p;throw std::bad_alloc();}
void* operator new[](size_t n){return ::operator new(n);}
void operator delete(void* p)noexcept{std::free(p);}void operator delete[](void* p)noexcept{std::free(p);}
void operator delete(void* p,size_t)noexcept{std::free(p);}void operator delete[](void* p,size_t)noexcept{std::free(p);}
namespace {
std::string kind;double maxError=0;struct Mismatch{};
void req(bool b,const char* why){if(!b)throw std::runtime_error(why);}
void near(double a,double b,const char* why,double t=2e-10){
 if(!std::isfinite(a)||std::abs(a-b)>t){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<kind<<" "<<why<<" actual="<<a<<" expected="<<b<<"\n";throw Mismatch{};}maxError=std::max(maxError,std::abs(a-b));
}
void exact(double a,double b,const char* why){if(std::bit_cast<uint64_t>(a)!=std::bit_cast<uint64_t>(b)){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<kind<<" "<<why<<"\n";throw Mismatch{};}}
template<class F>void reject(F f){try{f();}catch(const std::invalid_argument&){return;}throw std::runtime_error("invalid graph admitted");}
std::vector<Node> serial(size_t n){std::vector<Node> p{{Kind::input,0,0,{}}};for(size_t i=0;i<n;++i)p.push_back({Kind::effect,i,1,{i}});p.push_back({Kind::output,0,1,{n}});return p;}
Frame sample(size_t i){return {.13*std::sin(i*.037),-.11*std::cos(i*.052)};}
template<class Chain>void render(Chain& a,std::vector<Frame>& x,size_t ch,size_t block,std::span<const Event> events={},bool bypass=false){
 size_t e=0;for(size_t at=0;at<x.size();){const size_t n=std::min(block,x.size()-at);std::array<double,257> l{},r{};std::array<double*,2> p{l.data(),r.data()};std::array<bool,257> mask{};std::array<Event,16> local{};size_t count=0;
  for(size_t j=0;j<n;++j){l[j]=x[at+j][0];r[j]=x[at+j][1];mask[j]=bypass&&(at+j)>=700&&(at+j)<716;}
  while(e<events.size()&&events[e].offset<at+n){req(count<local.size(),"test events");local[count]=events[e++];local[count++].offset-=at;}
  watch=true;const bool ok=a.process(std::span(p.data(),ch),n,std::span(local.data(),count),std::span(mask.data(),n));watch=false;req(ok,"graph render");
  for(size_t j=0;j<n;++j)x[at+j]={l[j],ch==2?r[j]:0};at+=n;
 }
}
void parallel(double sr,size_t ch){
 const std::array<ModuleConfig,2> cfg{{{"gain",6,1},{"gain",-6,1}}};
 Runtime a(cfg,graph_generated::nodes,ch,sr),b(cfg,graph_generated::nodes,ch,sr);
 req(a.bufferSlots()==3&&a.nodeSlot(2)==0&&a.nodeSlot(5)==2&&a.latencyFrames()==0&&a.tail().kind==TailKind::finite,"compiler lifetime/latency");
 std::vector<Frame> x(4097),y(x.size());for(size_t i=0;i<x.size();++i)x[i]=y[i]=sample(i);
 const std::array<Event,2> ev{{{13,0,Parameter::value,-3},{311,1,Parameter::mix,.2}}};
 render(a,x,ch,257,ev,true);render(b,y,ch,73,ev,true);
 const size_t N=std::lround(sr*.005);
 for(size_t i=0;i<x.size();++i){const double t=i<13?0:std::min(1.,double(i-12)/N),u=i<311?0:std::min(1.,double(i-310)/N);
  const double g=std::pow(10.,(6-9*t)/20),mix=1-.8*u;auto input=sample(i);
  for(size_t c=0;c<ch;++c){const double dry=input[c],w=i>=700&&i<716?dry:dry*g+(dry+(dry*std::pow(10.,-.3)-dry)*mix);near(x[i][c],w,"independent branched gain");exact(x[i][c],y[i][c],"partition parity");}
 }
 std::array<double,4> l{.1,.2,.3,.4},r{-.1,-.2,-.3,-.4},ll=l,rr=r;std::array<double*,2> p{l.data(),r.data()},q{ll.data(),rr.data()};
 const std::array<Event,2> bad{{{0,0,Parameter::value,1},{3,1,Parameter::mix,1.1}}};
 req(!a.process(std::span(p.data(),ch),4,bad)&&l==ll&&r==rr,"atomic invalid event");l[3]=std::numeric_limits<double>::quiet_NaN();
 req(!a.process(std::span(p.data(),ch),4)&&std::isnan(l[3])&&r==rr,"atomic invalid input");l=ll;
 if(ch==2){std::array<double*,2> alias{l.data(),l.data()+1};req(!a.process(alias,3)&&l==ll,"overlapping channels");}
 req(a.process(std::span(p.data(),ch),4)&&b.process(std::span(q.data(),ch),4)&&l==ll&&r==rr,"invalid event left state unchanged");
 a.reset();b.reset();x.assign(1024,{});y=x;render(a,x,ch,73);render(b,y,ch,257);req(x==y&&std::all_of(x.begin(),x.end(),[](auto z){return z==Frame{};}),"reset silence");
}
void latency(double sr,size_t ch){
 const std::array<ModuleConfig,2> cfg{{{"gain",0,1},{"lookahead_limiter",-1,1}}};
 Runtime a(cfg,graph_generated::nodes,ch,sr);const size_t L=static_cast<size_t>(std::ceil(sr*.001));req(a.latencyFrames()==L&&a.nodeArrival(6)==L&&a.tail().kind==TailKind::finite,"branch max latency");
 const size_t len=L+1024;std::vector<Frame> x(len),y(len);x[0]=y[0]={.02,-.01};x[7]=y[7]={-.03,.015};render(a,x,ch,73);
 for(size_t i=0;i<len;++i)for(size_t c=0;c<ch;++c)near(x[i][c],i==L?2*y[0][c]:i==L+7?2*y[7][c]:0,"aligned branch impulse",1e-12);
 a.reset();std::vector<Frame> z(L+1024);z[0]={.02,-.01};z[7]={-.03,.015};
 // Bypass held for entire test: latency aligned dry and warm branch state.
 for(size_t at=0;at<z.size();){const size_t n=std::min<size_t>(257,z.size()-at);std::array<double,257> l{},r{};std::array<bool,257> mask{};mask.fill(true);std::array<double*,2> p{l.data(),r.data()};for(size_t j=0;j<n;++j){l[j]=z[at+j][0];r[j]=z[at+j][1];}req(a.process(std::span(p.data(),ch),n,{},std::span(mask.data(),n)),"bypass render");for(size_t j=0;j<n;++j){const size_t i=at+j;for(size_t c=0;c<ch;++c)exact(p[c][j],i==L?y[0][c]:i==L+7?y[7][c]:0.,"bypass latency");}at+=n;}
 const std::array<ModuleConfig,2> both{{{"lookahead_limiter",-1,1},{"lookahead_limiter",-1,1}}};Runtime serialGraph(both,serial(2),ch,sr);req(serialGraph.latencyFrames()==2*L,"serial latency sum");
 ModuleConfig d{"delay",75,1};Runtime delay(std::span(&d,1),serial(1),ch,sr);req(delay.latencyFrames()==0&&delay.tail().kind==TailKind::asymptotic,"effect delay is tail not compensation");
}
void serialParity(double sr,size_t ch){
 const std::array<ModuleConfig,5> cfg{{{"gain",6,1},{"delay",75,.4},{"parametric_bell",1000,1,3,.8},{"lookahead_limiter",-3,1},{"stereo_width",1.3,1}}};
 Runtime a(cfg,serial(cfg.size()),ch,sr);BlockChain b(cfg,ch,sr);
 std::vector<Frame> x(4097),y(x.size());for(size_t i=0;i<x.size();++i)x[i]=y[i]=sample(i);
 const std::array<Event,4> ev{{{13,0,Parameter::value,-3},{51,1,Parameter::value,20},{127,2,Parameter::gain,-4},{901,3,Parameter::mix,0}}};
 render(a,x,ch,73,ev,true);render(b,y,ch,257,ev,true);
 req(a.latencyFrames()==b.latencyFrames(),"serial latency parity");for(size_t i=0;i<x.size();++i)for(size_t c=0;c<ch;++c)exact(x[i][c],y[i][c],"serial bit parity");
 // All existing registry entries on the shared path; no registry changes.
 for(const auto& spec:v2::registry){ModuleConfig m{std::string(spec.kind),spec.value.initial,spec.mix.initial};
  // Populate the registered per-kind defaults rather than generic ModuleConfig
  // defaults. In particular upward compression has a 24 dB maximum range.
  if(spec.kind=="upward_compressor")m.range=12;
  if(spec.kind=="studio_gate")m.attack=2;
  if(spec.kind=="downward_expander"){m.ratio=2;m.range=60;}
  if(spec.kind=="de_esser"){m.attack=2;m.release=60;m.range=12;}
  Runtime g(std::span(&m,1),serial(1),ch,sr);BlockChain old(std::span(&m,1),ch,sr);
  std::vector<Frame> u(257),v(257);for(size_t i=0;i<u.size();++i)u[i]=v[i]=sample(i);render(g,u,ch,73);render(old,v,ch,257);
  for(size_t i=0;i<u.size();++i)for(size_t c=0;c<ch;++c)exact(u[i][c],v[i][c],"registered stage parity");
 }
 // V1 gain/delay/chorus arithmetic uses the existing scalar Stage path.
 const std::array<ModuleConfig,3> legacy{{{"gain",-3,1},{"delay",20,1},{"chorus",.8,1}}};
 Runtime g(legacy,serial(3),ch,sr);std::vector<Frame> u(4097);for(size_t i=0;i<u.size();++i)u[i]=sample(i);render(g,u,ch,257);
 for(size_t c=0;c<ch;++c){std::vector<Stage> old;for(const auto& m:legacy)old.emplace_back(m.kind,m.value,sr);for(size_t i=0;i<u.size();++i){double v=sample(i)[c];for(auto& s:old)v=s.process(v);exact(u[i][c],v,"legacy scalar arithmetic");}}
}
void invalid(){
 const std::array<ModuleConfig,2> cfg{{{"gain",6,1},{"gain",-6,1}}};
 for(int i=0;i<6;++i){auto p=graph_generated::nodes;
  if(i==0)p[2].sources[0]=2;if(i==1)p[4].module=0;if(i==2)p[6].arity=9;if(i==3)p[0].kind=Kind::relay;if(i==4)p[6].sources[0]=1;if(i==5)p[7].sources[0]=99;
  reject([&]{Runtime a(cfg,p,2,48000);});
 }
 reject([&]{Runtime a(cfg,graph_generated::nodes,3,48000);});reject([&]{Runtime a(cfg,graph_generated::nodes,2,769000);});
 std::vector<ModuleConfig> many(16,ModuleConfig{"studio_compressor",-18,1});{Runtime a(many,serial(16),2,48000);req(a.latencyFrames()==0,"96 parameters admitted");}many.push_back(many.front());reject([&]{Runtime a(many,serial(17),2,48000);});
 std::vector<Node> tooMany(65,Node{Kind::relay,0,1,{0}});reject([&]{Runtime a({},tooMany,2,48000);});
 std::vector<Node> dense{{Kind::input,0,0,{}}};for(size_t i=1;i<=17;++i){Node n{Kind::merge,0,8,{}};n.sources.fill(i-1);dense.push_back(n);}dense.push_back({Kind::output,0,1,{17}});reject([&]{Runtime a({},dense,2,48000);});
}
void benchmark(){
 const std::array<ModuleConfig,2> cfg{{{"gain",6,1},{"gain",-6,1}}};Runtime a(cfg,graph_generated::nodes,2,192000);
 std::array<double,257> l{},r{};std::array<double*,2> p{l.data(),r.data()};std::array<double,3> times{};
 for(auto& t:times){auto start=std::chrono::steady_clock::now();for(size_t i=0;i<512;++i){l.fill(.1);r.fill(-.2);watch=true;const bool ok=a.process(p,l.size());watch=false;req(ok,"benchmark");}t=std::chrono::duration<double,std::nano>(std::chrono::steady_clock::now()-start).count()/(512.*257);}
 std::sort(times.begin(),times.end());std::cout<<"A7_BUDGET ns/stereo_frame="<<times[1]<<" budget=2500 slots="<<a.bufferSlots()<<" charged_bytes="<<a.budgetBytes()<<"\n";req(times[1]>0&&times[1]<2500,"graph budget");
}
}
int main(int argc,char** argv){try{
 req(argc==2,"kind");kind=argv[1];
 for(double sr:{44100.,48000.,88200.,96000.,192000.,384000.,768000.})for(size_t ch:{1u,2u}){
  if(kind=="graph_parallel")parallel(sr,ch);else if(kind=="graph_latency")latency(sr,ch);else if(kind=="graph_serial")serialParity(sr,ch);else req(false,"kind");
 }
 if(kind=="graph_parallel"){invalid();benchmark();}
 req(allocations==0,"callback allocations");std::cout<<"PASS A7 "<<kind<<" seven rates mono/stereo max_error="<<maxError<<" allocations="<<allocations<<"\n";return 0;
 }catch(const Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}
}
