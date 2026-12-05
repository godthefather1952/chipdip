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
 return ok?0:1;
}
