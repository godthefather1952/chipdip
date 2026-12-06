#include "../src/dsp.hpp"
#include <iostream>
using namespace chipdip;
int main(){
 auto check=[](bool ok,const char* msg){if(!ok){std::cerr<<msg<<"\n";return false;}return true;};
 bool ok=true; Stage g("gain",6,48000), l("lowpass",1000,48000), s("saturation",3,48000);
 ok&=check(std::abs(g.process(0.1)-0.199526)<1e-5,"gain");
 ok&=check(l.process(0)==0,"silence");
 double y=0;for(int i=0;i<1000;++i)y=l.process(0.5);
 ok&=check(std::abs(y-0.5)<1e-6,"lowpass DC");
 ok&=check(s.process(0)==0&&std::abs(s.process(0.2)+s.process(-0.2))<1e-12,"saturation symmetry");
 Metrics m;m.push(0.5);m.push(-0.5);ok&=check(std::abs(m.rmsDb()+6.0206)<1e-4,"RMS");
 try{Stage invalid("gain",99,48000);ok=false;}catch(const std::invalid_argument&){}
 Stage hp("highpass",1000,48000);for(int i=0;i<2000;++i)y=hp.process(.5);ok&=check(std::abs(y)<1e-8,"highpass rejects DC");
 Stage c("compressor",-20,48000);for(int i=0;i<10000;++i)y=c.process(.5);ok&=check(std::abs(y-.5*std::pow(.1/.5,.75))<1e-8,"compressor 4:1");
 Stage limit("limiter",-6,48000);ok&=check(std::abs(limit.process(1)-linear(-6))<1e-10,"peak clipper ceiling");
 Stage gate("gate",-40,48000);ok&=check(gate.process(.001)==0,"gate rejects quiet signal");for(int i=0;i<3000;++i)y=gate.process(.5);ok&=check(y==.5,"gate opens");
 Stage delay("delay",10,48000);ok&=check(delay.process(1)==.75,"delay dry");for(int i=1;i<480;++i)ok&=check(delay.process(0)==0,"delay before echo");ok&=check(delay.process(0)==.25,"delay echo");
 delay.reset();for(int i=0;i<500;++i)ok&=check(delay.process(0)==0,"delay reset");
 for(double sr:{44100.,48000.,96000.})for(const auto& spec:std::vector<std::pair<std::string,double>>{{"gain",0},{"lowpass",1000},{"saturation",2},{"highpass",100},{"compressor",-18},{"limiter",-1},{"gate",-45},{"delay",75},{"tremolo",3},{"chorus",.8},{"ambience",.5}}){
  Stage a(spec.first,spec.second,sr),b(spec.first,spec.second,sr);
  for(int i=0;i<10000;++i){double x=.2*std::sin(i*.1);double z=a.process(x);ok&=check(std::isfinite(z)&&z==b.process(x),"finite repeatable DSP");}
  a.reset();ok&=check(a.process(0)==0,"reset silence");
 }
 return ok?0:1;
}
