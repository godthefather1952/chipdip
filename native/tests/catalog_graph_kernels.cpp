// D04 independent oracles; these are kernel tests, not graph/export tests.
#include "catalog_graph_kernels.hpp"
#include <bit>
#include <chrono>
#include <iostream>
#include <limits>
#include <string>
#include <vector>
#include <type_traits>
#include <cstdint>
using namespace chipdip::d04;
namespace {
std::string kind;struct Mismatch{};double maxError=0;
constexpr double tol=2e-10,pi=3.14159265358979323846;
void req(bool ok,const char* msg){if(!ok)throw std::runtime_error(msg);}
void near(double a,double b,const char* msg){
 if(!std::isfinite(a)||std::abs(a-b)>tol){std::cerr<<"GOLDEN_AUDIO_MISMATCH "<<kind<<" "<<msg<<" actual="<<a<<" expected="<<b<<"\n";throw Mismatch{};}
 maxError=std::max(maxError,std::abs(a-b));
}
void compare(const Frame& a,const Frame& b){for(size_t c=0;c<2;++c)near(a[c],b[c],"frame");}
template<size_t N>void compare(const std::array<Frame,N>& a,const std::array<Frame,N>& b){for(size_t k=0;k<N;++k)compare(a[k],b[k]);}
double amp(double d){return std::exp(d*std::log(10.)/20.);}
Frame signal(size_t i,double rate,size_t ch){
 const double t=double(i)/rate;
 return {.21*std::sin(2*pi*80*t)+.12*std::cos(2*pi*1000*t)+.08*std::sin(2*pi*6500*t),ch==2?.14*std::cos(2*pi*100*t)-.18*std::sin(2*pi*5500*t):0.};
}
struct ReferenceSplit{
 Frame lo{},mid{};
 Bands tick(Frame x,double rate,size_t channels,double f1,double f2){
  Bands y{};const double a=std::exp(-2*pi*f1/rate),b=std::exp(-2*pi*f2/rate);
  for(size_t c=0;c<channels;++c){
   lo[c]=a*lo[c]+(1-a)*x[c];mid[c]=b*mid[c]+(1-b)*(x[c]-lo[c]);
   y[0][c]=lo[c];y[1][c]=mid[c];y[2][c]=x[c]-lo[c]-mid[c];
  }return y;
 }
};
template<class K,class Make,class Ref>void fixture(K k,typename K::Params p,typename K::Params target,Make make,Ref reference){
 using N=Node<K>;using I=typename K::Input;using O=typename K::Output;
 N a(k,p),b(k,p);const size_t n=static_cast<size_t>(k.rate*.022)+257,offset=17,steps=static_cast<size_t>(std::round(k.rate*.005));
 std::vector<I> input(n);std::vector<O> actual(n),partition(n);for(size_t i=0;i<n;++i)input[i]=make(i);
 for(size_t at=0;at<n;){const size_t count=std::min<size_t>(257,n-at);typename N::Event ev{offset,target};
  auto events=at==0&&!p.empty()?std::span<const typename N::Event>(&ev,1):std::span<const typename N::Event>{};
  req(a.process(std::span(input).subspan(at,count),std::span(actual).subspan(at,count),events),"block process");at+=count;
 }
 for(size_t at=0;at<n;){const size_t count=std::min<size_t>(at%2?73:113,n-at);typename N::Event ev{offset,target};
  auto events=at==0&&!p.empty()?std::span<const typename N::Event>(&ev,1):std::span<const typename N::Event>{};
  req(b.process(std::span(input).subspan(at,count),std::span(partition).subspan(at,count),events),"partition process");at+=count;
 }
 for(size_t i=0;i<n;++i){auto settings=p;const double t=i<offset?0:std::min(1.,double(i-offset+1)/steps);
  for(size_t j=0;j<p.size();++j)settings[j]=p[j]+(target[j]-p[j])*t;
  compare(actual[i],reference(input[i],settings));req(actual[i]==partition[i],"bit-exact partition");
 }
 req(a.parameters()==target&&a.latencyFrames()==0,"parameter target / local latency");
 std::array<I,3> probe{make(1),make(2),make(3)};std::array<O,3> sentinel{actual[0],actual[1],actual[2]},out=sentinel,other=sentinel;
 typename N::Event bad{1,target};if(!target.empty())bad.target[0]=std::numeric_limits<double>::quiet_NaN();
 req(!a.process(probe,out,std::span(&bad,1))&&out==sentinel&&a.parameters()==target,"invalid event atomic");
 auto corrupt=probe;
 if constexpr(std::is_same_v<I,Frame>)corrupt[2][0]=std::numeric_limits<double>::quiet_NaN();
 else if constexpr(std::is_same_v<I,DuckerInput>)corrupt[2].sidechain[0]=std::numeric_limits<double>::quiet_NaN();
 else corrupt[2][0][0]=std::numeric_limits<double>::quiet_NaN();
 req(!a.process(corrupt,out)&&out==sentinel,"invalid input atomic");
 req(a.process(probe,out)&&b.process(probe,other)&&out==other,"invalid block did not change history");
 a.reset();N fresh(k,target);req(a.process(probe,out)&&fresh.process(probe,other)&&out==other,"reset parity");
 if constexpr(std::is_same_v<I,O>){auto alias=probe;req(!a.process(alias,alias)&&alias==probe,"alias rejection");}
}
void crossover(double rate,size_t ch){
 Crossover k(rate,ch);auto p=k.defaults(),target=p;target={500,4000};if(rate<9000)target[1]=3500;
 ReferenceSplit ref;fixture(k,p,target,[&](size_t i){return signal(i,rate,ch);},[&](Frame x,const auto& s){return ref.tick(x,rate,ch,s[0],s[1]);});
 Node<Crossover> node(k);std::array<Frame,1> x{};std::array<Bands,1> y{};double flat=0;
 for(size_t i=0;i<static_cast<size_t>(rate*.08);++i){x[0]=signal(i,rate,ch);req(node.process(x,y),"crossover sample");
  for(size_t c=0;c<ch;++c){const double z=y[0][0][c]+y[0][1][c]+y[0][2][c];near(z,x[0][c],"flat recombination");flat=std::max(flat,std::abs(z-x[0][c]));}}
 auto measure=[&](double hz,size_t band){node.reset();double in=0,out=0;const size_t n=static_cast<size_t>(rate*.12);
  for(size_t i=0;i<n;++i){x[0]={.2*std::sin(2*pi*hz*i/rate),0};req(node.process(x,y),"tone");if(i>=n/2){in+=x[0][0]*x[0][0];out+=y[0][band][0]*y[0][band][0];}}return std::sqrt(out/in);};
 const double low=measure(60,0),mid=measure(1000,1),high=measure(9000,2);
 req(low>.9&&mid>.65&&high>.45,"band separation");
 node.reset();x[0]={};req(node.process(x,y)&&y[0]==Bands{},"reset silence");
 std::cout<<"D04_CROSSOVER rate="<<rate<<" ch="<<ch<<" recombination_error="<<flat<<" low="<<low<<" mid="<<mid<<" high="<<high<<"\n";
}
void multiband(double rate,size_t ch){
 Multiband k(rate,ch);auto p=k.defaults(),target=p;
 p[4]=4;p[8]=2;p[12]=6;p[3]=-24;p[7]=-30;p[11]=-18;
 target=p;target[4]=2;target[8]=6;target[11]=-30;target[2]=.65;
 ReferenceSplit ref;std::array<double,3> gain{};
 fixture(k,p,target,[&](size_t i){return signal(i,rate,ch);},[&](Frame x,const auto& s){
  const auto bands=ref.tick(x,rate,ch,s[0],s[1]);Frame y=x;
  for(size_t b=0;b<3;++b){const size_t j=3+4*b;double peak=0;for(size_t c=0;c<ch;++c)peak=std::max(peak,std::abs(bands[b][c]));
   const double goal=-std::max(0.,20*std::log10(std::max(peak,1e-30))-s[j])*(s[j+1]-1)/s[j+1];
   const double tau=goal<gain[b]?s[j+2]:s[j+3];gain[b]+=(goal-gain[b])*(-std::expm1(-1000/(rate*tau)));
   for(size_t c=0;c<ch;++c)y[c]+=s[2]*bands[b][c]*(amp(gain[b])-1);
  }return y;
 });
 Node<Multiband> neutral(k);std::array<Frame,1>x{},y{};
 for(size_t i=0;i<1024;++i){x[0]=signal(i,rate,ch);req(neutral.process(x,y)&&y==x,"neutral exact");}
 auto selective=k.defaults();selective[3]=-40;selective[4]=8;selective[5]=.1;selective[6]=5;
 Node<Multiband> band(k,selective);
 auto measure=[&](double hz){band.reset();double a=0,b=0;const size_t n=static_cast<size_t>(rate*.16);
  for(size_t i=0;i<n;++i){x[0]={.2*std::sin(2*pi*hz*i/rate),0};req(band.process(x,y),"band tone");if(i>=n/2){a+=x[0][0]*x[0][0];b+=y[0][0]*y[0][0];}}return 10*std::log10(b/a);};
 const double low=measure(60),high=measure(9000);req(low< -6&&high> -1,"independent low band reduction");
 selective[2]=0;Node<Multiband> dry(k,selective);x[0]={.2,ch==2?-.3:0};req(dry.process(x,y)&&y==x,"dry identity");
 band.reset();x[0]={};req(band.process(x,y)&&y[0]==Frame{},"reset silence");
 std::cout<<"D04_MULTIBAND rate="<<rate<<" ch="<<ch<<" low_dB="<<low<<" high_dB="<<high<<"\n";
}
void ducker(double rate,size_t ch){
 Ducker k(rate,ch);auto p=k.defaults(),target=p;target={-30,18,2,25,.65};
 double env=0;fixture(k,p,target,[&](size_t i){return DuckerInput{signal(i,rate,ch),{i%101<60?.2:0.,ch==2&&i%101>=60?-.3:0.}};},[&](const DuckerInput& x,const auto& s){
  const double peak=ch==2?std::max(std::abs(x.sidechain[0]),std::abs(x.sidechain[1])):std::abs(x.sidechain[0]);
  const double goal=peak>=amp(s[0])?s[1]:0,tau=goal>env?s[2]:s[3];env+=(goal-env)*(-std::expm1(-1000/(rate*tau)));
  Frame y{};for(size_t c=0;c<ch;++c)y[c]=x.main[c]*(1+s[4]*(amp(-env)-1));return y;
 });
 Node<Ducker> node(k);std::array<DuckerInput,1>x{{{{.25,ch==2?-.125:0},{0,0}}}};std::array<Frame,1>y{};
 for(size_t i=0;i<257;++i)req(node.process(x,y)&&y[0]==x[0].main,"main alone cannot trigger");
 x[0].sidechain=ch==2?Frame{0,.5}:Frame{.5,0};
 const size_t attack=static_cast<size_t>(std::round(rate*.01)),release=static_cast<size_t>(std::round(rate*.1));
 for(size_t i=0;i<attack;++i)req(node.process(x,y),"side attack");
 const double on=20*std::log10(y[0][0]/.25),expected=-12*(1-std::exp(-1000.*attack/(rate*10)));near(on,expected,"attack time");
 if(ch==2)near(y[0][1],-.5*y[0][0],"stereo linked gain");
 x[0].sidechain={};for(size_t i=0;i<release;++i)req(node.process(x,y),"release");
 const double off=20*std::log10(y[0][0]/.25);near(off,expected*std::exp(-1000.*release/(rate*100)),"release time");
 node.reset();x[0].main={};x[0].sidechain={.5,.5};req(node.process(x,y)&&y[0]==Frame{},"control audio never leaks");
 p[4]=0;Node<Ducker> dry(k,p);x[0].main={.25,ch==2?-.125:0};req(dry.process(x,y)&&y[0]==x[0].main,"ducker dry");
 std::cout<<"D04_DUCKER rate="<<rate<<" ch="<<ch<<" attack_dB="<<on<<" release_dB="<<off<<"\n";
}
void mixer(double rate,size_t ch){
 std::array<size_t,maxPorts> arrivals{};arrivals.fill(32);
 Mixer k(rate,ch,3,arrivals);auto p=k.defaults(),target=p;p[0]=.5;p[1]=1.5;p[2]=.25;target=p;target[0]=2;target[maxPorts]=.75;
 fixture(k,p,target,[&](size_t i){Ports x{};x[0]=signal(i,rate,ch);x[1]={-.5,ch==2?.2:0};x[2]={.25,ch==2?-.125:0};return x;},
 [&](const Ports& x,const auto& s){Frame y{};for(size_t c=0;c<ch;++c)y[c]=x[0][c]*(s[0]*s[maxPorts])+x[1][c]*(s[1]*s[maxPorts])+x[2][c]*(s[2]*s[maxPorts]);return y;});
 Node<Mixer> unity(k);std::array<Ports,1>x{};std::array<Frame,1>y{};for(size_t j=0;j<3;++j)x[0][j]={1,ch==2?-1.:0};req(unity.process(x,y),"default sum");near(y[0][0],1,"default headroom"); 
 auto full=k.defaults();full[0]=full[1]=full[2]=2;full[maxPorts]=1;Node<Mixer> hot(k,full);req(hot.process(x,y),"unclipped mix");near(y[0][0],6,"headroom no clipping");
 arrivals[1]=33;bool rejected=false;try{Mixer unaligned(rate,ch,3,arrivals);}catch(const std::invalid_argument&){rejected=true;}req(rejected,"unaligned arrival must reject");
 x[0]={};req(hot.process(x,y)&&y[0]==Frame{},"silence");
 std::cout<<"D04_MIXER rate="<<rate<<" ch="<<ch<<" aligned_arrival=32 headroom_sample=6\n";
}
void splitter(double rate,size_t ch){
 Splitter k(rate,ch,8);auto p=k.defaults();fixture(k,p,p,[&](size_t i){return signal(i,rate,ch);},[&](Frame x,const auto&){Ports y{};y.fill(x);return y;});
 Node<Splitter> node(k);std::array<Frame,1>x{{{-0.,ch==2?-.125:0}}};std::array<Ports,1>y{};req(node.process(x,y),"fanout");
 for(const auto& port:y[0])for(size_t c=0;c<ch;++c)req(std::bit_cast<uint64_t>(port[c])==std::bit_cast<uint64_t>(x[0][c]),"fanout exact bits");
 std::cout<<"D04_SPLITTER rate="<<rate<<" ch="<<ch<<" exact_ports=8\n";
}
template<class K>void benchmark(K k,typename K::Input input,double budget){
 Node<K> node(k);constexpr size_t n=257,blocks=1024;std::array<typename K::Input,n>x{};x.fill(input);std::array<typename K::Output,n>y{};std::array<double,5> times{};
 for(auto& t:times){const auto start=std::chrono::steady_clock::now();for(size_t i=0;i<blocks;++i)req(node.process(x,y),"benchmark");t=std::chrono::duration<double,std::nano>(std::chrono::steady_clock::now()-start).count()/double(n*blocks);}
 std::sort(times.begin(),times.end());std::cout<<"D04_BENCHMARK "<<kind<<" ns/frame="<<times[2]<<" budget="<<budget<<"\n";req(times[2]>0&&times[2]<=budget,"benchmark budget");
}
}
int main(int argc,char** argv){try{req(argc==2,"kind required");kind=argv[1];for(double r:{44100.,48000.,88200.,96000.,192000.,384000.,768000.})for(size_t ch:{1u,2u}){
 if(kind=="crossover")crossover(r,ch);else if(kind=="multiband_compressor")multiband(r,ch);else if(kind=="ducker")ducker(r,ch);else if(kind=="mixer")mixer(r,ch);else if(kind=="splitter")splitter(r,ch);else throw std::runtime_error("unknown kind");
 }
 constexpr double r=192000;Ports ports{};ports.fill({.1,-.2});
 if(kind=="crossover")benchmark(Crossover(r,2),Frame{.1,-.2},1500);
 if(kind=="multiband_compressor")benchmark(Multiband(r,2),Frame{.1,-.2},3000);
 if(kind=="ducker")benchmark(Ducker(r,2),DuckerInput{{.1,-.2},{.2,0}},1500);
 if(kind=="mixer")benchmark(Mixer(r,2,8,{}),ports,1500);
 if(kind=="splitter")benchmark(Splitter(r,2,8),Frame{.1,-.2},1500);
 std::cout<<"PASS D04 "<<kind<<" max_oracle_error="<<maxError<<"\n";return 0;
 }catch(const Mismatch&){return 42;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
