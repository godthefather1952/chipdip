// D07 independent absolute-index oracle, local controls and shared legacy path.
#include "catalog_modulation.hpp"
#include "block_chain.hpp"
#include <chrono>
#include <complex>
#include <iostream>
#include <limits>
#include <vector>
#include <cstdint>
using namespace chipdip::d07;
namespace {
constexpr double pi=3.14159265358979323846,tol=1e-8;
std::string kind;double error=0;
struct Mismatch{};
void req(bool b,const char* m){if(!b)throw std::runtime_error(m);}
void near(double a,double b,const char* m,double t=tol){if(!std::isfinite(a)||std::abs(a-b)>t){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<kind<<" "<<m<<" actual="<<a<<" expected="<<b<<"\n";throw Mismatch{};}error=std::max(error,std::abs(a-b));}
struct Oracle{
 double sr,cycles=0;size_t ch;std::array<std::vector<double>,2> history;std::array<std::array<double,4>,2> px{},py{};
 Oracle(double r,size_t c):sr(r),ch(c){}
 double read(size_t c,double d){const auto& w=history[c];const double i=double(w.size())-d,f=std::floor(i),a=i-f;const auto sample=[&](long long j){return j<0?0.:w.at(static_cast<size_t>(j));};return sample(static_cast<long long>(f))*(1-a)+sample(static_cast<long long>(f)+1)*a;}
 Frame tick(Frame x,Params p){const double sine=std::sin(2*pi*cycles);cycles+=p.rate/sr;cycles-=std::floor(cycles);
  for(size_t c=0;c<ch;++c){const double dry=x[c];double wet=0;
   if(kind=="chorus"){const double d=read(c,sr*(15+p.depth*sine)/1000);history[c].push_back(dry);wet=.65*dry+.35*d;}
   else if(kind=="vibrato"){wet=read(c,sr*(5+p.depth*sine)/1000);history[c].push_back(dry);}
   else if(kind=="flanger"){const double d=read(c,sr*(2.75+p.depth*sine)/1000);history[c].push_back(dry+p.feedback*d);wet=(dry+d)/2;}
   else if(kind=="phaser"){const double t=std::tan(pi*1000*std::pow(2.,p.depth*sine)/sr),a=(t-1)/(t+1);double u=dry;for(size_t k=0;k<4;++k){const double y=px[c][k]+a*(u-py[c][k]);px[c][k]=u;py[c][k]=y;u=y;}wet=(dry+u)/2;}
   else if(kind=="tremolo")wet=dry*(1-p.depth*(1-sine)/2);
   else wet=dry*sine;
   x[c]=dry+(wet-dry)*p.mix;
  }return x;
 }
};
Frame stimulus(size_t i){return {.53*std::sin(.019*i)+.12*std::cos(.13*i),-.41*std::cos(.023*i)+.1*std::sin(.17*i)};}
Params change(Params p){p.rate=kind=="ring_modulator"?1900:kind=="flanger"||kind=="phaser"?3:7;p.mix=.65;
 if(kind=="chorus")p.depth=8;if(kind=="flanger"){p.depth=1;p.feedback=.8;}if(kind=="phaser")p.depth=.7;if(kind=="tremolo")p.depth=.9;if(kind=="vibrato")p.depth=1.5;return p;}
Params ramp(Params a,Params b,double t){return {a.rate+(b.rate-a.rate)*t,a.depth+(b.depth-a.depth)*t,a.feedback+(b.feedback-a.feedback)*t,a.mix+(b.mix-a.mix)*t};}
void fixture(double sr,size_t ch){
 const auto p=defaults(kind),target=change(p);Node a(kind,sr,ch,p),b(kind,sr,ch,p);Oracle oracle(sr,ch);
 const size_t n=static_cast<size_t>(sr*.05)+257,steps=static_cast<size_t>(std::round(sr*.005)),offset=17,second=steps+31;
 const Node::Event ev1{offset,target},ev2{second,p};std::array<Node::Event,2> all{ev1,ev2};
 std::vector<Frame> audio(n),part(n);for(size_t i=0;i<n;++i)audio[i]=part[i]=stimulus(i);
 auto run=[&](Node& node,std::vector<Frame>& x,size_t block){
  size_t e=0;for(size_t at=0;at<n;){const size_t count=std::min(block,n-at);std::array<Node::Event,2> ev{};size_t m=0;while(e<all.size()&&all[e].offset<at+count){ev[m]=all[e++];ev[m++].offset-=at;}
   req(node.process(std::span(x).subspan(at,count),std::span(ev.data(),m)),"automated block");at+=count;}
 };
 run(a,audio,257);run(b,part,73);
 for(size_t i=0;i<n;++i){const auto s=i<offset?p:i<second?ramp(p,target,std::min(1.,double(i-offset+1)/steps)):ramp(target,p,std::min(1.,double(i-second+1)/steps));
  const auto y=oracle.tick(stimulus(i),s);for(size_t c=0;c<ch;++c)near(audio[i][c],y[c],"automated oracle");req(audio[i]==part[i],"partition exact");
 }
 req(a.parameters()==p&&a.latencyFrames()==0,"target/local latency");
 std::array<Frame,3>x{stimulus(2),stimulus(3),stimulus(4)},y=x;
 auto bad=target;bad.depth=100;const std::array<Node::Event,2> invalid{{{0,target},{2,bad}}};
 req(!a.process(x,invalid)&&x==y&&a.parameters()==p,"invalid event atomic");
 x[2][0]=std::numeric_limits<double>::quiet_NaN();req(!a.process(x)&&x[0]==y[0]&&x[1]==y[1],"invalid audio atomic");x=y;
 req(a.process(x)&&b.process(y)&&x==y,"rejected block history");
 a.reset();Node fresh(kind,sr,ch,p);x=y={stimulus(2),stimulus(3),stimulus(4)};req(a.process(x)&&fresh.process(y)&&x==y,"reset fresh");
 a.reset();x={};req(a.process(x)&&x==std::array<Frame,3>{},"reset silence");
 auto dry=p;dry.mix=0;Node d(kind,sr,ch,dry);x=y={stimulus(2),stimulus(3),stimulus(4)};req(d.process(x)&&x==y,"dry exact");
 // Explicit opt-in defaults must match the real legacy BlockChain output bit for bit.
 chipdip::v2::ModuleConfig cfg{kind,p.rate,p.mix};chipdip::v2::BlockChain legacy(std::span(&cfg,1),ch,sr);Node opt(kind,sr,ch,p);
 std::array<Frame,257> frames{};std::array<double,257> l{},r{};std::array<double*,2> ptr{l.data(),r.data()};
 for(size_t at=0;at<4096;at+=frames.size()){
  for(size_t i=0;i<frames.size();++i){frames[i]=stimulus(at+i);l[i]=frames[i][0];r[i]=frames[i][1];}
  req(opt.process(frames)&&legacy.process(std::span(ptr.data(),ch),frames.size()),"default parity block");
  for(size_t i=0;i<frames.size();++i){req(frames[i][0]==l[i]&&(ch==1||frames[i][1]==r[i]),"legacy default bits");}
 }
}
void quality(double sr,size_t ch){
 auto p=defaults(kind);
 if(kind=="ring_modulator"){
  p.rate=300;Node n(kind,sr,ch,p);std::array<Frame,1>x{};const size_t count=static_cast<size_t>(sr*.1);std::array<double,4> re{},im{};const std::array<double,4> f{700,1300,1000,300};
  for(size_t i=0;i<count;++i){x[0]={.5*std::sin(2*pi*1000*i/sr),0};req(n.process(x),"ring");for(size_t k=0;k<4;++k){re[k]+=x[0][0]*std::cos(2*pi*f[k]*i/sr);im[k]+=x[0][0]*std::sin(2*pi*f[k]*i/sr);}}
  std::array<double,4>a{};for(size_t k=0;k<4;++k){a[k]=2*std::hypot(re[k],im[k])/count;near(a[k],k<2?.25:0,"ring spectrum",1e-6);}
  std::cout<<"D07_RING rate="<<sr<<" ch="<<ch<<" lower="<<a[0]<<" upper="<<a[1]<<" input="<<a[2]<<" carrier="<<a[3]<<"\n";
 }else if(kind=="tremolo"){
  p.rate=10;p.depth=.8;Node n(kind,sr,ch,p);std::array<Frame,1>x{};double lo=1,hi=0;
  for(size_t i=0;i<static_cast<size_t>(sr*.1);++i){x[0]={.5,ch==2?-.25:0};req(n.process(x),"tremolo");lo=std::min(lo,2*x[0][0]);hi=std::max(hi,2*x[0][0]);if(ch==2)near(x[0][1],-.5*x[0][0],"linked phase");}
  near(lo,.2,"depth min",1e-6);near(hi,1,"depth max",1e-6);std::cout<<"D07_TREMOLO rate="<<sr<<" ch="<<ch<<" min="<<lo<<" max="<<hi<<"\n";
 }else if(kind=="vibrato"){
  // A linear ramp exposes exact fractional delay and its derivative. The
  // derivative of output time is the instantaneous pitch ratio of a tone.
  p.rate=5;p.depth=3.5;Node n(kind,sr,ch,p);std::array<Frame,1>x{};double prev=0,minRatio=2,maxRatio=0;
  const size_t count=static_cast<size_t>(sr*.25);
  for(size_t i=0;i<count;++i){x[0]={double(i)/sr,0};req(n.process(x),"vibrato ramp");
   if(i>static_cast<size_t>(sr*.02)){const double expected=double(i)/sr-.005-.0035*std::sin(2*pi*5*i/sr);near(x[0][0],expected,"wet-only delay",1e-8);
    const double ratio=(x[0][0]-prev)*sr;minRatio=std::min(minRatio,ratio);maxRatio=std::max(maxRatio,ratio);}
   prev=x[0][0];}
  const double extent=2*pi*5*.0035;near(minRatio,1-extent,"pitch min",1e-5);near(maxRatio,1+extent,"pitch max",1e-5);
  std::cout<<"D07_VIBRATO rate="<<sr<<" ch="<<ch<<" min_pitch_ratio="<<minRatio<<" max_pitch_ratio="<<maxRatio<<"\n";
 }else if(kind=="flanger"){
  p.rate=5;p.feedback=.8;Node n(kind,sr,ch,p);std::array<Frame,257>x{};double peak=0,tail=0;
  const size_t loud=static_cast<size_t>(sr*.2),end=loud+static_cast<size_t>(sr*.65);
  for(size_t at=0;at<end;){size_t count=std::min(x.size(),end-at);for(size_t i=0;i<count;++i)x[i]=at+i<loud?Frame{(i+at)%13<6?1.:-1.,ch==2?.7:0}:Frame{};
   req(n.process(std::span(x).first(count)),"feedback stress");for(size_t i=0;i<count;++i)for(size_t c=0;c<ch;++c){req(std::isfinite(x[i][c]),"finite feedback");peak=std::max(peak,std::abs(x[i][c]));if(at+i>loud+static_cast<size_t>(sr*.6))tail=std::max(tail,std::abs(x[i][c]));}at+=count;}
  req(peak<=3.000000001&&tail<1e-9,"feedback bound/tail");std::cout<<"D07_FLANGER rate="<<sr<<" ch="<<ch<<" peak="<<peak<<" tail="<<tail<<"\n";
 }else if(kind=="chorus"){
  p.depth=9;Node n(kind,sr,ch,p);std::array<Frame,1>x{};double peak=0,tail=0;
  for(size_t i=0;i<static_cast<size_t>(sr*.05);++i){x[0]={i==0?1.:0,0};req(n.process(x),"chorus impulse");if(i>0)peak=std::max(peak,std::abs(x[0][0]));if(i>static_cast<size_t>(sr*.024)+2)tail=std::max(tail,std::abs(x[0][0]));}
  req(peak>0&&tail==0,"chorus delay tail");std::cout<<"D07_CHORUS rate="<<sr<<" ch="<<ch<<" echo_peak="<<peak<<" late_tail="<<tail<<"\n";
 }
}
void movingNotch(){
 constexpr double sr=48000;auto p=defaults("phaser");p.rate=.5;p.depth=1.5;
 auto probe=[&](double hz,double time){Node n("phaser",sr,1,p);std::array<Frame,1>x{};double a=0,b=0;
  for(size_t i=0;i<static_cast<size_t>((time+.025)*sr);++i){const double v=.2*std::sin(2*pi*hz*i/sr);x[0]={v,0};req(n.process(x),"notch tone");if(i>=static_cast<size_t>((time-.025)*sr)){a+=v*v;b+=x[0][0]*x[0][0];}}return 10*std::log10(b/a);};
 auto hz=[&](double fc){return sr/pi*std::atan(std::tan(pi*fc/sr)*std::tan(pi/8));};
 const double high=hz(1000*std::pow(2.,1.5)),low=hz(1000/std::pow(2.,1.5));
 const double hh=probe(high,.5),hl=probe(high,1.5),ll=probe(low,1.5),lh=probe(low,.5);
 req(hh< -25&&ll< -25&&hl>hh+15&&lh>ll+15,"moving notch discrimination");
 std::cout<<"D07_PHASER high_Hz="<<high<<" high_notch_dB="<<hh<<" high_elsewhere_dB="<<hl<<" low_Hz="<<low<<" low_notch_dB="<<ll<<" low_elsewhere_dB="<<lh<<"\n";
}
void benchmark(){auto p=change(defaults(kind));Node n(kind,192000,2,p);std::array<Frame,257>x{};std::array<double,5> t{};
 for(auto& v:t){const auto start=std::chrono::steady_clock::now();for(size_t i=0;i<1024;++i){x.fill({.1,-.2});req(n.process(x),"benchmark");}v=std::chrono::duration<double,std::nano>(std::chrono::steady_clock::now()-start).count()/(1024.*257.);}
 std::sort(t.begin(),t.end());std::cout<<"D07_BENCHMARK "<<kind<<" ns/stereo-frame="<<t[2]<<" budget=2000\n";req(t[2]>0&&t[2]<=2000,"performance budget");
}
}
int main(int argc,char** argv){try{req(argc==2,"kind");kind=argv[1];defaults(kind);
 for(double r:{44100.,48000.,88200.,96000.,192000.,384000.,768000.})for(size_t ch:{1u,2u}){fixture(r,ch);quality(r,ch);}
 if(kind=="phaser")movingNotch();benchmark();std::cout<<"PASS D07 "<<kind<<" max_oracle_error="<<error<<"\n";return 0;
 }catch(const Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
