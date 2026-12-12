// D08 independent catalog oracles. The production path is the real BlockChain.
#include "block_chain.hpp"
#include <chrono>
#include <complex>
#include <iostream>
#include <limits>
#include <vector>
#include <bit>
using namespace chipdip::v2;
namespace{
constexpr double pi=3.14159265358979323846,tol=2e-8;
using Frame=std::array<double,2>;
std::string kind;double maxError=0;
struct Mismatch{};
void req(bool ok,const char* msg){if(!ok)throw std::runtime_error(msg);}
void near(double a,double b,const char* msg,double t=tol){
 if(!std::isfinite(a)||std::abs(a-b)>t){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<kind<<" "<<msg<<" actual="<<a<<" expected="<<b<<"\n";throw Mismatch{};}
 maxError=std::max(maxError,std::abs(a-b));
}
bool rotary(){return kind=="rotary_speaker";}
bool ping(){return kind=="ping_pong_delay";}
double firstValue(){return rotary()?1.5:ping()?250:75;}
double nextValue(){return rotary()?6:ping()?20:10;}
struct Reference{
 double sr;size_t ch;double speedCycles=0,drumCycles=0;Frame low{};
 std::array<std::vector<double>,2> main,drum;
 Reference(double r,size_t c):sr(r),ch(c){}
 static double read(const std::vector<double>& x,double pos){
  const double f=std::floor(pos),a=pos-f;const auto sample=[&](long long i){return i<0?0.:x.at(static_cast<size_t>(i));};
  return (1-a)*sample(static_cast<long long>(f))+a*sample(static_cast<long long>(f)+1);
 }
 Frame frame(Frame x,double value,double mix,double fb,double from,double to,double w){
  Frame wet{},tap{};
  if(rotary()){
   const double alpha=std::exp(-2*pi*800/sr);
   for(size_t c=0;c<ch;++c){const double sign=c?-1.:1.,h=sign*std::sin(2*pi*speedCycles),d=sign*std::sin(2*pi*drumCycles);
    const double H=read(main[c],double(main[c].size())-sr*(2.5+.75*h)/1000),L=read(drum[c],double(drum[c].size())-sr*(4+1.2*d)/1000);
    low[c]=alpha*low[c]+(1-alpha)*x[c];main[c].push_back(x[c]-low[c]);drum[c].push_back(low[c]);wet[c]=H*(.75+.25*h)+L*(.85+.15*d);
   }speedCycles+=value/sr;speedCycles-=std::floor(speedCycles);drumCycles+=value/(2*sr);drumCycles-=std::floor(drumCycles);
  }else{
   const size_t D1=static_cast<size_t>(std::round(sr*from/1000)),D2=static_cast<size_t>(std::round(sr*to/1000));
   for(size_t c=0;c<ch;++c){const auto& s=main[c];const auto at=[&](size_t d){return s.size()<d?0.:s[s.size()-d];};tap[c]=(1-w)*at(D1)+w*at(D2);}
   for(size_t c=0;c<ch;++c){main[c].push_back(x[c]+fb*tap[ping()&&ch==2?1-c:c]);wet[c]=ping()?tap[c]:.75*x[c]+.25*tap[c];}
  }
  for(size_t c=0;c<ch;++c)x[c]+=mix*(wet[c]-x[c]);return x;
 }
};
Frame signal(size_t i){return {.3*std::sin(i*.097)+.1*std::cos(i*.16),.2*std::cos(i*.073)-.08*std::sin(i*.11)};}
void fixture(double sr,size_t ch){
 const double v0=firstValue(),v1=nextValue(),v2=rotary()?.5:ping()?40:35;
 ModuleConfig cfg{kind,v0,1};BlockChain a(std::span(&cfg,1),ch,sr),b(std::span(&cfg,1),ch,sr);
 const size_t N=static_cast<size_t>(std::round(sr*.005)),offset=static_cast<size_t>(sr*.31),second=offset+N/2,n=offset+3*N+static_cast<size_t>(sr*.06);
 std::vector<Event> events{{offset,0,Parameter::value,v1},{offset,0,Parameter::mix,.65}};
 if(!rotary())events.push_back({offset,0,Parameter::feedback,.8});
 events.push_back({second,0,Parameter::value,v2});
 std::vector<double> l(n),r(n),u(n),v(n);for(size_t i=0;i<n;++i){const auto f=signal(i);l[i]=u[i]=f[0];r[i]=v[i]=f[1];}
 auto run=[&](BlockChain& c,std::vector<double>& x,std::vector<double>& y,size_t block){size_t e=0;for(size_t at=0;at<n;){const auto len=std::min(block,n-at);std::array<Event,4> shifted{};size_t m=0;while(e<events.size()&&events[e].offset<at+len){shifted[m]=events[e++];shifted[m++].offset-=at;}std::array<double*,2> p{x.data()+at,y.data()+at};req(c.process(std::span(p.data(),ch),len,std::span(shifted.data(),m)),"event processing");at+=len;}};
 run(a,l,r,257);run(b,u,v,73);Reference ref(sr,ch);
 for(size_t i=0;i<n;++i){const double t=i<offset?0:std::min(1.,double(i-offset+1)/N);
  double value=v0+(v1-v0)*t,from=v0,to=v0,w=0;
  if(rotary()&&i>=second){const double mid=v0+(v1-v0)*double(second-offset)/N;value=mid+(v2-mid)*std::min(1.,double(i-second+1)/N);}
  if(!rotary()&&i>=offset){if(i<offset+N){to=v1;w=double(i-offset+1)/N;}else if(i<offset+2*N){from=v1;to=v2;w=double(i-offset-N+1)/N;}else from=to=v2;}
  const auto y=ref.frame(signal(i),value,1-.35*t,rotary()?.25:.25+.55*t,from,to,w);
  near(l[i],y[0],"independent automation");if(ch==2)near(r[i],y[1],"independent stereo");req(l[i]==u[i]&&(ch==1||r[i]==v[i]),"partition exact");
 }
 req(a.latencyFrames()==0,"intentional delay latency");
 std::array<double,3>x{.1,.2,.3},y{-.1,.2,-.3},xx=x,yy=y;std::array<double*,2> p{x.data(),y.data()},q{xx.data(),yy.data()};
 const std::array<Event,2> bad{{{0,0,Parameter::mix,0},{2,0,Parameter::feedback,1.01}}};
 req(!a.process(std::span(p.data(),ch),3,bad)&&x==xx&&y==yy,"atomic event");
 x[2]=std::numeric_limits<double>::quiet_NaN();req(!a.process(std::span(p.data(),ch),3)&&x[0]==xx[0]&&x[1]==xx[1]&&y==yy,"atomic input");x=xx;
 req(a.process(std::span(p.data(),ch),3)&&b.process(std::span(q.data(),ch),3)&&x==xx&&y==yy,"atomic history");
 a.reset();cfg.value=v2;cfg.mix=.65;cfg.feedback=rotary()?.25:.8;BlockChain fresh(std::span(&cfg,1),ch,sr);
 x=xx={.1,.2,.3};y=yy={-.1,.2,-.3};req(a.process(std::span(p.data(),ch),3)&&fresh.process(std::span(q.data(),ch),3)&&x==xx&&y==yy,"reset fresh");
 a.reset();x={};y={};req(a.process(std::span(p.data(),ch),3)&&x==std::array<double,3>{}&&y==std::array<double,3>{},"reset silence");
 std::array<bool,3> bypass{true,true,true};x=xx={-.0,.3,-.2};y=yy={.1,-.2,.4};req(a.process(std::span(p.data(),ch),3,{},bypass)&&x==xx&&y==yy,"bypass exact");
 cfg.mix=0;BlockChain dry(std::span(&cfg,1),ch,sr);req(dry.process(std::span(p.data(),ch),3)&&x==xx&&y==yy,"dry exact");
}
void impulse(double sr,size_t ch){
 const double time=ping()?10:1;const size_t D=static_cast<size_t>(std::round(sr*time/1000)),echoes=600;
 ModuleConfig cfg{kind,time,1};cfg.feedback=.95;BlockChain c(std::span(&cfg,1),ch,sr);
 std::array<double,257> l{},r{};std::array<double*,2> p{l.data(),r.data()};
 double maxTail=0;
 for(size_t at=0;at<=D*echoes;){const size_t len=std::min(l.size(),D*echoes+1-at);l.fill(0);r.fill(0);if(at==0)l[0]=1;
  req(c.process(std::span(p.data(),ch),len),"impulse block");
  for(size_t j=0;j<len;++j){const size_t i=at+j,k=i/D;double a=0,b=0;if(i==0&&!ping())a=.75;
   if(i>0&&i%D==0){const double amp=std::pow(.95,double(k-1))*(ping()?1:.25);if(ping()&&ch==2&&k%2==0)b=amp;else a=amp;}
   near(l[j],a,"echo timing",1e-12);if(ch==2)near(r[j],b,"alternating channels",1e-12);
   if(i>=D*echoes)maxTail=std::max(std::abs(l[j]),std::abs(r[j]));
  }at+=len;
 }
 req(maxTail<1e-12,"600th echo decay");
 // Verify longest admitted delay using exact time with no feedback.
 cfg.value=ping()?1000:100;cfg.feedback=0;BlockChain longest(std::span(&cfg,1),ch,sr);const size_t M=static_cast<size_t>(std::round(sr*cfg.value/1000));
 for(size_t at=0;at<=M+1;){size_t n=std::min(l.size(),M+2-at);l.fill(0);r.fill(0);if(at==0)l[0]=1;req(longest.process(std::span(p.data(),ch),n),"max delay");
  for(size_t j=0;j<n;++j){const size_t i=at+j;near(l[j],i==M?(ping()?1:.25):i==0&&!ping()?.75:0,"max delay timing",1e-12);if(ch==2)near(r[j],0,"no feedback no cross",1e-12);}at+=n;}
 std::cout<<"D08_ECHO "<<kind<<" rate="<<sr<<" ch="<<ch<<" tap_frames="<<D<<" max_delay_frames="<<M<<" echo_600="<<maxTail<<"\n";
}
void rotaryQuality(double sr){
 // Two real chains fed quadrature tones expose complex amplitude and instantaneous
 // phase/frequency without inspecting production delay lines.
 for(double hz:{80.,4000.}){
  ModuleConfig cfg{kind,4,1};BlockChain a(std::span(&cfg,1),2,sr),b(std::span(&cfg,1),2,sr);
  std::array<double,1> l{},r{},q{},w{};std::array<double*,2> x{l.data(),r.data()},y{q.data(),w.data()};
  std::array<double,2> minAmp{1,1},maxAmp{},minHz{1e9,1e9},maxHz{};std::array<std::complex<double>,2> prev{};
  for(size_t i=0;i<static_cast<size_t>(sr*.75);++i){const double phi=2*pi*hz*i/sr;l[0]=r[0]=.2*std::cos(phi);q[0]=w[0]=.2*std::sin(phi);req(a.process(x,1)&&b.process(y,1),"rotary quadrature");
   const std::array<std::complex<double>,2> z{{{l[0],q[0]},{r[0],w[0]}}};
   if(i>static_cast<size_t>(sr*.05))for(size_t c=0;c<2;++c){const double amp=std::abs(z[c]),f=std::arg(z[c]*std::conj(prev[c]))*sr/(2*pi);minAmp[c]=std::min(minAmp[c],amp);maxAmp[c]=std::max(maxAmp[c],amp);minHz[c]=std::min(minHz[c],f);maxHz[c]=std::max(maxHz[c],f);}
   prev=z;
  }
  for(size_t c=0;c<2;++c){req(minAmp[c]>1e-5&&maxAmp[c]-minAmp[c]>.01&&maxHz[c]-minHz[c]>hz*.005,"rotary AM/Doppler measured");std::cout<<"D08_ROTARY rate="<<sr<<" tone="<<hz<<" ch="<<c<<" min_amp="<<minAmp[c]<<" max_amp="<<maxAmp[c]<<" min_Hz="<<minHz[c]<<" max_Hz="<<maxHz[c]<<"\n";}
 }
}
void benchmark(){
 ModuleConfig cfg{kind,firstValue(),1};BlockChain a(std::span(&cfg,1),2,192000);std::array<double,257> l{},r{};std::array<double*,2> p{l.data(),r.data()};std::array<double,5> t{};
 for(auto& v:t){auto start=std::chrono::steady_clock::now();for(size_t k=0;k<1024;++k){l.fill(.1);r.fill(-.2);req(a.process(p,l.size()),"benchmark");}v=std::chrono::duration<double,std::nano>(std::chrono::steady_clock::now()-start).count()/(1024.*257);}
 std::sort(t.begin(),t.end());std::cout<<"D08_BENCHMARK "<<kind<<" ns/stereo-frame="<<t[2]<<" budget=2500\n";req(t[2]>0&&t[2]<=2500,"budget");
}
}
int main(int argc,char** argv){try{req(argc==2,"kind");kind=argv[1];req(rotary()||ping()||kind=="feedback_delay","known kind");
 for(double sr:{44100.,48000.,88200.,96000.,192000.,384000.,768000.}){for(size_t ch:{1u,2u}){fixture(sr,ch);if(!rotary())impulse(sr,ch);}if(rotary())rotaryQuality(sr);}
 benchmark();std::cout<<"PASS D08 "<<kind<<" max_oracle_error="<<maxError<<"\n";return 0;
 }catch(const Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
