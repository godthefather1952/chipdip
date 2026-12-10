// Cross-lane executable: requires the exact D11 header, not a substitute detector.
#include "catalog_vocal.hpp"
#include "catalog_pitch.hpp"
#include <iostream>
#include <string>
using namespace chipdip::vocal;
using Bank=Ensemble<chipdip::pitch::Detector,chipdip::pitch::Voice>;
constexpr double pi=std::numbers::pi;
void req(bool ok,const char* m){if(!ok)throw std::runtime_error(m);}
void render(Processor<Bank>& p,std::vector<Frame>& x,size_t block){for(size_t i=0;i<x.size();i+=block)req(p.process(std::span(x).subspan(i,std::min(block,x.size()-i))),"pitch block");}
double amplitude(const std::vector<Frame>& x,uint32_t sr,size_t channel,double hz){size_t n=sr,start=x.size()-n;double re=0,im=0,weight=0;for(size_t i=0;i<n;++i){double w=.5-.5*std::cos(2*pi*i/n),theta=2*pi*hz*i/sr;re+=w*x[start+i][channel]*std::cos(theta);im+=w*x[start+i][channel]*std::sin(theta);weight+=w;}return 2*std::hypot(re,im)/weight;}
void harmonizer(uint32_t sr,size_t ch){Settings s;s.mix=1;s.levelA=.25;s.levelB=.65;s.intervalA=7;s.intervalB=-5;Processor<Bank> p(sr,ch,s,false);std::vector<Frame>x(static_cast<size_t>(1.3*sr));for(size_t i=0;i<x.size();++i){double v=.4*std::sin(2*pi*220*i/sr);x[i]={v,v*.7};}render(p,x,257);const double fa=220*std::pow(2.,7./12),fb=220*std::pow(2.,-5./12),a=amplitude(x,sr,0,fa),b=amplitude(x,sr,0,fb),dry=amplitude(x,sr,0,220);req(std::abs(a-.1)<.012&&std::abs(b-.26)<.012&&dry<.012,"harmony spectral amplitudes");if(ch==2)req(std::abs(amplitude(x,sr,1,fa)-.7*a)<.003,"linked stereo harmony");std::cout<<"D12_ACTUAL_HARMONY rate="<<sr<<" ch="<<ch<<" fA="<<fa<<" A="<<a<<" fB="<<fb<<" B="<<b<<" dry="<<dry<<"\n";}
void doubler(uint32_t sr,size_t ch){Settings s;s.mix=1;s.detune=25;s.width=1;s.delayA=13;s.delayB=27;Processor<Bank> p(sr,ch,s,true);std::vector<Frame>x(static_cast<size_t>(1.3*sr));for(size_t i=0;i<x.size();++i){double v=.4*std::sin(2*pi*440*i/sr);x[i]={v,v};}render(p,x,73);const double fa=440*std::pow(2.,-.25/12),fb=440*std::pow(2.,.25/12),a=amplitude(x,sr,0,fa),b=amplitude(x,sr,ch==2?1:0,fb);req(std::abs(a-(ch==2?.4:.2))<.025&&std::abs(b-(ch==2?.4:.2))<.025,"detune spectral amplitudes");if(ch==2){req(amplitude(x,sr,0,fb)<.02&&amplitude(x,sr,1,fa)<.02,"stereo isolation");}
 // Unvoiced impulse, zero detune. Proves real shared voice latency plus doubler delays.
 s.detune=0;Processor<Bank> d(sr,ch,s,true);size_t L=d.latencyFrames(),da=std::lround(sr*.013),db=std::lround(sr*.027);s.delayA=1000.*da/sr;s.delayB=1000.*db/sr;Processor<Bank> q(sr,ch,s,true);x.assign(L+db+5,{});x[0]={1,1};render(q,x,257);for(size_t i=0;i<x.size();++i){double a=i==L+da?1.:0.,b=i==L+db?1.:0.;req(std::abs(x[i][0]-(ch==2?a:.5*(a+b)))<1e-8,"actual impulse delay L");if(ch==2)req(std::abs(x[i][1]-b)<1e-8,"actual impulse delay R");}std::cout<<"D12_ACTUAL_DOUBLE rate="<<sr<<" ch="<<ch<<" fA="<<fa<<" A="<<a<<" fB="<<fb<<" B="<<b<<" delays="<<da<<","<<db<<"\n";}
int main(){try{for(uint32_t sr:{44100u,48000u,88200u,96000u,192000u,384000u,768000u})for(size_t ch:{1u,2u}){harmonizer(sr,ch);doubler(sr,ch);}std::cout<<"PASS D12 actual D11 composition 28 fixtures\n";return 0;}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
