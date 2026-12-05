#include "../src/analysis.hpp"
#include <iostream>
using namespace chipdip;
int main(){
 bool ok=true;auto check=[&](bool v,const char* msg){if(!v){std::cerr<<msg<<"\n";ok=false;}};
 auto flat=probe({},1000,-18);
 check(std::abs(db(flat.fundamental)+18)<1e-6,"identity amplitude");
 check(thd8(flat)<1e-7,"identity THD");
 auto gain=probe({Stage("gain",6,48000)},1000,-18);
 check(std::abs(db(gain.fundamental)+12)<1e-6,"gain response");
 auto low=probe({Stage("lowpass",1000,48000)},100,-18);
 auto high=probe({Stage("lowpass",1000,48000)},8000,-18);
 check(low.fundamental>high.fundamental*4,"filter attenuation");
 auto sat=probe({Stage("saturation",8,48000)},1000,-6);
 check(thd8(sat)>5,"nonlinear harmonics");
 CoherentProbe incomplete(1000);bool rejected=false;
 try{incomplete.finish();}catch(const std::runtime_error&){rejected=true;}
 check(rejected,"incomplete capture rejected");
 CoherentProbe capture(1000);
 for(int i=0;i<2*measurementFrames;++i)capture.push(0.1*std::sin(2*std::numbers::pi*1000*i/measurementRate),i);
 check(std::abs(capture.finish().fundamental-0.1)<1e-9,"shared coherent capture");
 return ok?0:1;
}
