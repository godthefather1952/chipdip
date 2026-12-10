// A12 catalog gate: use the real BlockChain and an independent absolute-index oracle.
#include "block_chain.hpp"
#include "batch1_vectors.hpp"
#include <chrono>
#include <iomanip>
#include <limits>
#include <cstdint>
using namespace chipdip::v2;
namespace {
using Frame=std::array<double,2>;
std::string kind;double maxError=0;
bool plate(){return kind=="plate_reverb";}
bool room(){return kind=="room_reverb";}
double initial(){return plate()?1.8:room()?.7:3.5;}
double maximum(){return plate()?6:room()?3:12;}
void req(bool v,const char* why){if(!v)throw std::runtime_error(why);}
void near(double actual,double expected,const char* why,double tol=2e-8){
 if(!std::isfinite(actual)||std::abs(actual-expected)>tol){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<kind<<" "<<why<<" actual="<<actual<<" expected="<<expected<<"\n";throw batch1::Mismatch(why);}
 maxError=std::max(maxError,std::abs(actual-expected));
}
ModuleConfig config(double decay,double damping,double mix=1){ModuleConfig c{kind,decay,mix};c.damping=damping;return c;}
Frame stimulus(size_t n){return {.3*std::sin(n*.03),.2*std::cos(n*.054)};}
template<class Input,class Output>void render(BlockChain& chain,size_t n,size_t channels,Input input,Output output){
 std::array<double,257> l{},r{};std::array<double*,2> p{l.data(),r.data()};
 for(size_t at=0;at<n;){const size_t count=std::min<size_t>(at%2?73:257,n-at);for(size_t j=0;j<count;++j){auto x=input(at+j);l[j]=x[0];r[j]=x[1];}
  req(chain.process(std::span(p.data(),channels),count),"render block");for(size_t j=0;j<count;++j)output(at+j,Frame{l[j],channels==2?r[j]:0.});at+=count;
 }
}
void fixture(double sr,size_t ch){
 auto cfg=config(initial(),.35);BlockChain a(std::span(&cfg,1),ch,sr),b(std::span(&cfg,1),ch,sr);
 const size_t offset=static_cast<size_t>(sr*.12),N=static_cast<size_t>(std::round(sr*.005)),n=static_cast<size_t>(sr*.24);
 const std::array<Event,3> events{{{offset,0,Parameter::value,initial()*1.5},{offset,0,Parameter::damping,.75},{offset,0,Parameter::mix,.55}}};
 std::vector<double> l(n),r(n),u(n),v(n);for(size_t i=0;i<n;++i){auto x=stimulus(i);l[i]=u[i]=x[0];r[i]=v[i]=x[1];}
 auto run=[&](BlockChain& c,std::vector<double>& x,std::vector<double>& y,size_t block){for(size_t at=0;at<n;){const size_t len=std::min(block,n-at);std::array<Event,3> e=events;size_t used=0;if(offset>=at&&offset<at+len){for(auto& q:e)q.offset-=at;used=e.size();}std::array<double*,2> p{x.data()+at,y.data()+at};req(c.process(std::span(p.data(),ch),len,std::span(e.data(),used)),"timed events");at+=len;}};
 run(a,l,r,257);run(b,u,v,73);batch1::ReverbReference ref(kind,sr,ch);
 for(size_t i=0;i<n;++i){const double t=i<offset?0:std::min(1.,double(i-offset+1)/N),mix=1-.45*t;auto x=stimulus(i);auto y=ref.process(x,initial()*(1+.5*t),.35+.4*t);
  near(l[i],x[0]+mix*(y[0]-x[0]),"independent L");if(ch==2)near(r[i],x[1]+mix*(y[1]-x[1]),"independent R");req(l[i]==u[i]&&(ch==1||r[i]==v[i]),"partition exact");}
 req(a.latencyFrames()==0,"intentional reverb delay not latency");
 std::array<double,3>x{.1,.2,.3},y{-.1,.2,-.3},xx=x,yy=y;std::array<double*,2> p{x.data(),y.data()},q{xx.data(),yy.data()};
 const std::array<Event,2> invalid{{{0,0,Parameter::mix,0},{2,0,Parameter::damping,1.1}}};
 req(!a.process(std::span(p.data(),ch),3,invalid)&&x==xx&&y==yy,"reject event atomically");
 x[2]=std::numeric_limits<double>::quiet_NaN();req(!a.process(std::span(p.data(),ch),3)&&x[0]==xx[0]&&x[1]==xx[1]&&std::isnan(x[2])&&y==yy,"reject input atomically");x=xx;
 req(a.process(std::span(p.data(),ch),3)&&b.process(std::span(q.data(),ch),3)&&x==xx&&y==yy,"rejected block unchanged state");
 a.reset();cfg=config(initial()*1.5,.75,.55);BlockChain fresh(std::span(&cfg,1),ch,sr);const size_t resetFrames=static_cast<size_t>(sr*.14);std::vector<Frame> restored(resetFrames);
 render(a,resetFrames,ch,stimulus,[&](size_t i,Frame f){restored[i]=f;});render(fresh,resetFrames,ch,stimulus,[&](size_t i,Frame f){for(size_t c=0;c<ch;++c)near(f[c],restored[i][c],"reset matches fresh",1e-12);});
 a.reset();render(a,resetFrames,ch,[](size_t){return Frame{};},[](size_t,Frame f){req(f[0]==0&&f[1]==0,"reset silence");});
 const std::array<bool,3> bypass{true,true,true};x=xx={.1,.2,.3};y=yy={-.1,.2,-.3};req(a.process(std::span(p.data(),ch),3,{},bypass)&&x==xx&&y==yy,"bypass exact");
 cfg.mix=0;BlockChain dry(std::span(&cfg,1),ch,sr);render(dry,resetFrames,ch,stimulus,[&](size_t i,Frame f){auto z=stimulus(i);req(f[0]==z[0]&&(ch==1||f[1]==z[1]),"dry exact");});
}
struct Metrics{double rt60,density,corr,peak;};
Metrics measure(double sr,double rt,bool checkEarly){
 auto cfg=config(rt,0);BlockChain c(std::span(&cfg,1),2,sr);
 const size_t n=static_cast<size_t>(std::llround(sr*(rt*2+.3)));std::vector<Frame> ir(n);std::vector<double> edc(n);
 double peak=0;render(c,n,2,[](size_t i){return Frame{i==0?1.:0.,0.};},[&](size_t i,Frame y){ir[i]=y;for(double v:y){req(std::isfinite(v),"finite IR");peak=std::max(peak,std::abs(v));}});
 if(checkEarly){batch1::ReverbReference ref(kind,sr,2);const size_t onset=room()?ref.E[0]:ref.pre+ref.D[0];
  for(size_t i=0;i<onset;++i)req(ir[i][0]==0&&ir[i][1]==0,"no pre-onset output");
  req(std::abs(ir[onset][0])+std::abs(ir[onset][1])>1e-6,"expected first arrival");
  if(room()){near(ir[ref.E[0]][0],.32,"first reflection",1e-12);near(ir[ref.E[1]][1],.22,"cross reflection",1e-12);near(ir[ref.E[2]][0],-.15,"third reflection",1e-12);}
 }
 double e=0;for(size_t i=n;i-->0;){e+=ir[i][0]*ir[i][0]+ir[i][1]*ir[i][1];edc[i]=e;}
 req(e>0&&std::isfinite(e),"IR energy");double sx=0,sy=0,sxx=0,sxy=0,count=0;
 for(size_t i=0;i<n;++i){const double db=10*std::log10(edc[i]/e),t=i/sr;if(db<=-5&&db>=-35){sx+=t;sy+=db;sxx+=t*t;sxy+=t*db;++count;}}
 req(count>100,"RT60 fit samples");const double estimate=-60/((count*sxy-sx*sy)/(count*sxx-sx*sx));
 const double startS=plate()||room()?.12:.45;const size_t start=std::llround(sr*startS),end=std::llround(sr*(startS+.1));double ll=0,rr=0,lr=0;
 for(size_t i=start;i<end;++i){ll+=ir[i][0]*ir[i][0];rr+=ir[i][1]*ir[i][1];lr+=ir[i][0]*ir[i][1];}
 req(ll>0&&rr>0,"stereo energy");const double rms=std::sqrt((ll+rr)/(2*(end-start)));size_t dense=0;
 for(size_t i=start;i<end;++i)for(double y:ir[i])if(std::abs(y)>rms)++dense;
 const double density=double(dense)/(2*(end-start))/.3173105,corr=lr/std::sqrt(ll*rr);
 std::cout<<"D09_IR "<<kind<<" rate="<<sr<<" requested="<<rt<<" RT60="<<estimate<<" density="<<density<<" correlation="<<corr<<" peak="<<peak<<"\n";
 req(std::isfinite(estimate)&&std::abs(estimate/rt-1)<=(room()?.12:.08),"RT60 fit error");req(density>=(plate()?.65:room()?.25:.4),"echo density");req(std::abs(corr)<=.45,"stereo decorrelation");req(peak<=1,"impulse peak");
 return {estimate,density,corr,peak};
}
double dampingEnergy(double sr,double damp){auto cfg=config(initial(),damp);BlockChain c(std::span(&cfg,1),2,sr);double e=0;
 render(c,static_cast<size_t>(sr*.7),2,[&](size_t i){return Frame{i<sr*.08?.25*std::sin(2*batch1::pi*8000*i/sr):0.,0.};},[&](size_t i,Frame y){if(i>sr*.2)e+=y[0]*y[0]+y[1]*y[1];});return e;}
void stress(){
 constexpr size_t sr=384000;auto cfg=config(maximum(),.35);BlockChain c(std::span(&cfg,1),2,sr);double peak=0,e1=0,e2=0;uint32_t rnd=1;
 render(c,sr*8,2,[&](size_t i){rnd=1664525u*rnd+1013904223u;double x=i<sr?double(rnd>>8)/8388608.-1:0.;return Frame{x,-.3*x};},[&](size_t i,Frame y){for(double v:y){req(std::isfinite(v),"384k finite stress");peak=std::max(peak,std::abs(v));if(i>=sr&&i<sr*2)e1+=v*v;if(i>=sr*7)e2+=v*v;}});
 const double tail=10*std::log10(e2/e1);std::cout<<"D09_STRESS "<<kind<<" rate=384000 frames="<<sr*8<<" peak="<<peak<<" tail_dB="<<tail<<"\n";req(peak<=2&&e1>0&&std::isfinite(tail)&&tail<=-20,"384k bounded stress");
}
void benchmark(){
 auto cfg=config(initial(),.35);BlockChain c(std::span(&cfg,1),2,192000);std::array<double,257> l{},r{};std::array<double*,2> p{l.data(),r.data()};std::array<double,5> times{};
 for(auto& t:times){const auto start=std::chrono::steady_clock::now();for(size_t i=0;i<1024;++i){l.fill(.1);r.fill(-.2);req(c.process(p,l.size()),"benchmark");}t=std::chrono::duration<double,std::nano>(std::chrono::steady_clock::now()-start).count()/(1024.*257);}
 std::sort(times.begin(),times.end());std::cout<<"D09_BUDGET "<<kind<<" ns/stereo-frame="<<times[2]<<" budget=2500\n";req(times[2]>0&&times[2]<=2500,"processing budget");
}
}
int main(int argc,char** argv){try{
 req(argc==2,"kind");kind=argv[1];req(batch1::isReverb(kind),"known kind");std::cout<<std::setprecision(9);
 for(double sr:{44100.,48000.,88200.,96000.,192000.,384000.,768000.})for(size_t ch:{1u,2u})fixture(sr,ch);
 for(double sr:{44100.,48000.,88200.,96000.,192000.})measure(sr,initial(),true);
 measure(48000,maximum(),false);
 for(double sr:{48000.,192000.}){const double db=10*std::log10(dampingEnergy(sr,1)/dampingEnergy(sr,0));std::cout<<"D09_DAMPING "<<kind<<" rate="<<sr<<" high_tail_dB="<<db<<"\n";req(std::isfinite(db)&&db<=-10,"damping response");}
 stress();benchmark();
 auto bad=config(initial(),1.1);try{BlockChain c(std::span(&bad,1),2,48000);throw std::runtime_error("invalid damping accepted");}catch(const std::invalid_argument&){}
 bad=config(initial(),.35);try{BlockChain c(std::span(&bad,1),2,769000);throw std::runtime_error("invalid rate accepted");}catch(const std::invalid_argument&){}
 std::cout<<"PASS D09 "<<kind<<" max_oracle_error="<<maxError<<"\n";return 0;
 }catch(const batch1::Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
