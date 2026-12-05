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
 return ok?0:1;
}
