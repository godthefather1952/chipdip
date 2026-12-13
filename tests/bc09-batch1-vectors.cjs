'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {registry}=require('../packages/project-engine/module-registry.cjs');
const kinds=['dc_blocker','stereo_width','stereo_balance','low_shelf','high_shelf','parametric_bell','notch','bandpass','allpass'];
const advancedKinds=['resonant_lowpass','resonant_highpass','tilt_eq','lowpass_24','highpass_24','de_esser'];
const distortionKinds=['soft_clipper','hard_clipper','overdrive','tube_saturation','tape_saturation','waveshaper','bitcrusher','sample_rate_reducer'];
const modulationKinds=['vibrato','flanger','phaser','ring_modulator','auto_filter','harmonic_tremolo','auto_pan','stereo_tremolo'];
const a9Kinds=['transient_shaper','upward_compressor'];
// Master Plan V4 catalog utilities DSP-044 pan, DSP-046 mono, DSP-047 polarity: exact real 2x2 stereo matrices.
const graphicCenters=[62.5,125,250,500,1000,2000,4000,8000],graphicKeys=graphicCenters.slice(1).map(f=>'graphic_band_'+f);
const utilityKinds=['pan','mono','polarity_invert','mid_side'];
const gainKinds=new Set([...kinds.slice(3,6),'tilt_eq']),qKinds=new Set([...kinds.slice(3),'resonant_lowpass','resonant_highpass']),q0=Math.SQRT1_2;
const delayKinds=['feedback_delay','ping_pong_delay','rotary_speaker'];
const reverbKinds=['plate_reverb','room_reverb','hall_reverb'];
const mutations={
 graphic_eq:['block_chain.hpp','if(db[k]!=0)wet=stage.process(wet);','if(db[k]!=0&&k!=3)wet=stage.process(wet);'],
 feedback_delay:['dsp.hpp','buffer[cursor]=x+delayFeedback*y;cursor=(cursor+1)%buffer.size();return .75*x+.25*y;','buffer[cursor]=x+.8*delayFeedback*y;cursor=(cursor+1)%buffer.size();return .75*x+.25*y;'],
 ping_pong_delay:['block_chain.hpp','fb*tap[channels.size()==2?1-c:c]','fb*tap[c]'],
 rotary_speaker:['dsp.hpp','rate*(.0025+.00075*horn)','rate*(.0025+.0005*horn)'],
 transient_shaper:['dynamics.hpp','db=settings.threshold*onset+settings.makeupDb*tail;','db=settings.threshold*.8*onset+settings.makeupDb*tail;'],
 upward_compressor:['dynamics.hpp','(settings.threshold-level)*(1-1/settings.ratio)','(settings.threshold-level)*(1-1/(settings.ratio+1))'],
 plate_reverb:['catalog_reverb.hpp','case Kind::plate:return {11,13,17,19,23,29,31,37};','case Kind::plate:return {12,13,17,19,23,29,31,37};'],
 room_reverb:['catalog_reverb.hpp','reflected[c]=.32*early[c].tap','reflected[c]=.24*early[c].tap'],
 hall_reverb:['catalog_reverb.hpp','case Kind::hall:return {37,43,53,61,71,79,89,101};','case Kind::hall:return {39,43,53,61,71,79,89,101};'],
 dc_blocker:['dsp.hpp','b0=inv;b1=-inv;','b0=inv;b1=inv;'],
 stereo_width:['block_chain.hpp','wl=mid+value*side;wr=mid-value*side;','wl=mid+value*.98*side;wr=mid-value*.98*side;'],
 stereo_balance:['block_chain.hpp','wl=l*(1-std::max(0.,value));wr=r*(1+std::min(0.,value));','wl=l*(1-std::max(0.,-value));wr=r*(1+std::min(0.,-value));'],
 low_shelf:['dsp.hpp','biquad(A,A*d,A*A,A,d,1,k)','biquad(A,A*d,A*A*.98,A,d,1,k)'],
 high_shelf:['dsp.hpp','biquad(A*A,A*d,A,1,d,A,k)','biquad(A*A*.98,A*d,A,1,d,A,k)'],
 parametric_bell:['dsp.hpp','biquad(1,A/quality,1,1,1/(A*quality),1,k)','biquad(1,A*.98/quality,1,1,1/(A*quality),1,k)'],
 notch:['dsp.hpp','b0=b2=(1+k2)*inv;b1=a1;','b0=b2=(1+k2)*inv;b1=0;'],
 bandpass:['dsp.hpp','b2=-b0;','b2=b0;'],
 allpass:['dsp.hpp','b0=a2;b1=a1;b2=1;','b0=1;b1=a1;b2=1;'],
 resonant_lowpass:['dsp.hpp','biquad(0,0,1,1,1/quality,1,k)','biquad(0,0,1,1,1/(quality*.8),1,k)'],
 resonant_highpass:['dsp.hpp','biquad(1,0,0,1,1/quality,1,k)','biquad(.98,0,0,1,1/quality,1,k)'],
 tilt_eq:['dsp.hpp','const double A=std::pow(10.,gainDb/20.),den=1+A*k;','const double A=std::pow(10.,-gainDb/20.),den=1+A*k;'],
 lowpass_24:['dsp.hpp','if(kind==Kind::lowpass_24){const double v=b02*y+z12;','if(kind==Kind::lowpass_24){const double v=y;'],
 highpass_24:['dsp.hpp','if(kind==Kind::highpass_24){const double v=b02*y+z12;','if(kind==Kind::highpass_24){const double v=y;'],
 de_esser:['dynamics.hpp','peak=channels==2?std::max(std::abs(filtered[0]),std::abs(filtered[1])):std::abs(filtered[0]);','peak=std::abs(filtered[0]);'],
 soft_clipper:['dsp.hpp','return coefficient*std::tanh(x/coefficient);','return coefficient*std::tanh(x/(coefficient*1.02));'],
 hard_clipper:['dsp.hpp','return std::min(std::max(x,-coefficient),coefficient);','return std::min(std::max(x,-coefficient),coefficient*.98);'],
 overdrive:['dsp.hpp','std::tanh(1.5*u)/1.5;','std::tanh(1.5*u)/1.4;'],
 tube_saturation:['dsp.hpp','std::tanh(u-.25*u*u);','std::tanh(u-.2*u*u);'],
 tape_saturation:['dsp.hpp','std::atan(1.5707963267948966*u)*.6366197723675814;','std::atan(1.5707963267948966*u)*.64;'],
 waveshaper:['dsp.hpp','(1+coefficient)*x/(1+coefficient*std::abs(x));','(1+coefficient)*x/(1+coefficient*.98*std::abs(x));'],
 bitcrusher:['dsp.hpp','std::round(x/coefficient)*coefficient;','std::floor(x/coefficient)*coefficient;'],
 sample_rate_reducer:['dsp.hpp','if(phase>=rate){phase-=rate;state=x;}','if(phase>rate){phase-=rate;state=x;}'],
 pan:['block_chain.hpp','wl=l*std::numbers::sqrt2*std::cos(theta);wr=r*std::numbers::sqrt2*std::sin(theta);','wl=l*std::numbers::sqrt2*std::cos(theta);wr=r*std::numbers::sqrt2*.98*std::sin(theta);'],
 mono:['block_chain.hpp','wl=wr=mode==1?l:mode==2?r:(l+r)*.5;','wl=wr=mode==1?l:mode==2?r:(l+r)*.49;'],
 mid_side:['block_chain.hpp','wl=Mg*mid+Sg*side;wr=Mg*mid-Sg*side;','wl=Mg*mid+Sg*side;wr=Mg*mid-Sg*.98*side;'],
 polarity_invert:['block_chain.hpp','wl=(mode==1||mode==3)?-l:l;wr=(mode==2||mode==3)?-r:r;','wl=(mode==1||mode==3)?-l:l;wr=(mode==3)?-r:r;'],
 vibrato:['dsp.hpp','rate*(.005+.003*std::sin(advancePhase()))','rate*(.005+.0031*std::sin(advancePhase()))'],
 flanger:['dsp.hpp','buffer[cursor]=x+.5*y;','buffer[cursor]=x+.45*y;'],
 phaser:['dsp.hpp','fc=1000*std::exp2(1.5*std::sin(advancePhase()))','fc=1000*std::exp2(1.4*std::sin(advancePhase()))'],
 ring_modulator:['dsp.hpp','return x*std::sin(advancePhase());','return x*std::cos(advancePhase());'],
 auto_filter:['dsp.hpp','fc=1000*std::exp2(2*std::sin(advancePhase()))','fc=1000*std::exp2(1.9*std::sin(advancePhase()))'],
 harmonic_tremolo:['dsp.hpp','lowState*(.75+.25*s)+(x-lowState)*(.75-.25*s)','lowState*(.75+.25*s)+(x-lowState)*(.75+.25*s)'],
 auto_pan:['dsp.hpp','(channel?std::sin(theta):std::cos(theta))','(channel?std::cos(theta):std::sin(theta))'],
 stereo_tremolo:['dsp.hpp','(channel?.75-.25*s:.75+.25*s)','(channel?.75+.25*s:.75+.25*s)']
};
// BC09-04 rates/carriers (float32-exact) and an independent whole-array oracle for stereo exports.
const modulationValues={vibrato:[5,.75],flanger:[.3,3],phaser:[.5,4],ring_modulator:[440,1900],auto_filter:[1,7],harmonic_tremolo:[3,.25],auto_pan:[1,9],stereo_tremolo:[4,17]};
function modulationWet(kind,f,rate,x,ch){
 const n=x.length,y=new Float64Array(n),lfo=i=>Math.sin((2*Math.PI*f*i/rate)%(2*Math.PI)),at=(s,i)=>i<0?0:s[i],interp=(s,p)=>{const i0=Math.floor(p),fr=p-i0;return at(s,i0)*(1-fr)+at(s,i0+1)*fr;};
 switch(kind){
 case 'vibrato':for(let i=0;i<n;i++)y[i]=interp(x,i-rate*(.005+.003*lfo(i)));return y;
 case 'flanger':{const w=new Float64Array(n);for(let i=0;i<n;i++){const d=interp(w,i-rate*(.00275+.00225*lfo(i)));w[i]=x[i]+d/2;y[i]=(x[i]+d)/2;}return y;}
 case 'phaser':{const px=[0,0,0,0],py=[0,0,0,0];for(let i=0;i<n;i++){const t=Math.tan(Math.PI*1000*2**(1.5*lfo(i))/rate),a=(t-1)/(t+1);let u=x[i];for(let s=0;s<4;s++){const v=a*(u-py[s])+px[s];px[s]=u;py[s]=v;u=v;}y[i]=(x[i]+u)/2;}return y;}
 case 'ring_modulator':for(let i=0;i<n;i++)y[i]=x[i]*lfo(i);return y;
 case 'auto_filter':{let lp=0;for(let i=0;i<n;i++){const c=1-Math.exp(-2*Math.PI*1000*2**(2*lfo(i))/rate);lp=(1-c)*lp+c*x[i];y[i]=lp;}return y;}
 case 'harmonic_tremolo':{const c=1-Math.exp(-2*Math.PI*800/rate);let lp=0;for(let i=0;i<n;i++){lp=(1-c)*lp+c*x[i];const s=lfo(i);y[i]=lp*(3+s)/4+(x[i]-lp)*(3-s)/4;}return y;}
 case 'auto_pan':for(let i=0;i<n;i++){const th=Math.PI/4*(1+lfo(i));y[i]=x[i]*Math.SQRT2*(ch?Math.sin(th):Math.cos(th));}return y;
 case 'stereo_tremolo':for(let i=0;i<n;i++){const s=lfo(i);y[i]=x[i]*(ch?(3-s)/4:(3+s)/4);}return y;
 default:throw Error('unknown modulation '+kind);
 }
}
// Exact integer segment boundaries (mirrors native/tests/batch1_vectors.hpp; floating t/.03 is compiler-dependent on a boundary).
function integralRate(rate){if(!Number.isSafeInteger(rate)||rate<1)throw Error('integral stimulus rate required');return rate;}
function modulationStimulus(rate,frame,ch){const t=frame/rate,seg=Math.floor(frame*100/(3*integralRate(rate)))%4;let x;
 switch(seg){case 0:x=.4*Math.sin(2*Math.PI*(ch?330:220)*t)+.2*Math.sin(2*Math.PI*1760*t+ch);break;case 1:x=ch?-.3:.45;break;case 2:x=0;break;default:x=(ch?-.6:.6)*Math.sin(2*Math.PI*97*t)*Math.sin(2*Math.PI*5*t);}
 return Math.fround(x);}
// BC09-03 values are exactly representable in float32 so AU/VST3 parameter paths stay exact.
const distortionValues={soft_clipper:[-6,-18],hard_clipper:[-6,-1],overdrive:[12,30],tube_saturation:[6,20],tape_saturation:[6,18],waveshaper:[.5,.75],bitcrusher:[8,3.5]};
const holdRates={44100:[8000,11025,48000],48000:[6000,7001],96000:[12000,24000]};
function distortionTransfer(kind,v,x){
 const tanh=y=>y>20?1:y<-20?-1:(Math.exp(2*y)-1)/(Math.exp(2*y)+1),g=10**(v/20),u=g*x;
 switch(kind){
 case 'soft_clipper':return g*tanh(x/g);
 case 'hard_clipper':return x>g?g:x<-g?-g:x;
 case 'overdrive':return u<0?tanh(1.5*u)*(2/3):tanh(u);
 case 'tube_saturation':return u<0?tanh(u*(1-u/4)):tanh(u);
 case 'tape_saturation':return Math.atan2(Math.PI*u/2,1)*2/Math.PI;
 case 'waveshaper':{const k=2*v/(1-v);return x*(1+k)/(1+k*Math.abs(x));}
 case 'bitcrusher':{const step=2**(1-v),m=Math.floor(Math.abs(x)/step+.5)*step;return x<0?-m:m;}
 default:throw Error('unknown distortion '+kind);
 }
}
function project(kind){const spec=registry[kind].parameters;return {version:2,name:'Batch '+kind,toneHz:440,inputDb:-18,modules:[{id:'batch-'+kind,kind,parameters:Object.fromEntries(Object.entries(spec).map(([k,v])=>[k,v.default]))}]};}
function entries(){return [...kinds,...advancedKinds,...distortionKinds,...modulationKinds].flatMap((kind,i)=>[false,true].map(defect=>({p:project(kind),id:'batch'+i+(defect?'mutant':'good'),subtype:'B'+String(i*2+Number(defect)).padStart(3,'0'),batch:kind,defect}))).concat(a9Kinds.flatMap((kind,i)=>[false,true].map(defect=>({p:project(kind),id:'a9d'+i+(defect?'mutant':'good'),subtype:'N'+String(i*2+Number(defect)).padStart(3,'0'),batch:kind,defect})))).concat(reverbKinds.flatMap((kind,i)=>[false,true].map(defect=>({p:project(kind),id:'a12verb'+i+(defect?'mutant':'good'),subtype:'R'+String(i*2+Number(defect)).padStart(3,'0'),batch:kind,defect})))).concat(delayKinds.flatMap((kind,i)=>[false,true].map(defect=>({p:project(kind),id:'a11time'+i+(defect?'mutant':'good'),subtype:'T'+String(i*2+Number(defect)).padStart(3,'0'),batch:kind,defect})))).concat(utilityKinds.flatMap((kind,i)=>[false,true].map(defect=>({p:project(kind),id:'a8util'+i+(defect?'mutant':'good'),subtype:'U'+String(i*2+Number(defect)).padStart(3,'0'),batch:kind,defect})))).concat([false,true].map(defect=>({p:project('graphic_eq'),id:'a10eq'+(defect?'mutant':'good'),subtype:defect?'Q001':'Q000',batch:'graphic_eq',defect})));}
async function mutate(folder,kind){const [name,before,after]=mutations[kind],file=path.join(folder,name),s=await fs.readFile(file,'utf8');assert.equal(s.split(before).length,2,'unique mutation anchor '+kind);await fs.writeFile(file,s.replace(before,after));}
const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
const C=(r,i=0)=>[r,i],add=(a,b)=>C(a[0]+b[0],a[1]+b[1]),scale=(a,x)=>C(a[0]*x,a[1]*x),div=(a,b)=>{const d=b[0]**2+b[1]**2;return C((a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d);};
function utilityMatrix(kind,value,gain=0){
 if(kind==='mid_side'){const a=10**(value/20),b=10**(gain/20);return [(a+b)/2,(a-b)/2,(a-b)/2,(a+b)/2];}
 if(kind==='pan'){if(value<=-1)return [Math.SQRT2,0,0,0];if(value>=1)return [0,0,0,Math.SQRT2];const t=Math.PI/4*(value+1);return [Math.SQRT2*Math.cos(t),0,0,Math.SQRT2*Math.sin(t)];}
 if(kind==='mono'){const m=Math.round(value);return m===1?[1,0,1,0]:m===2?[0,1,0,1]:[.5,.5,.5,.5];}
 const m=Math.round(value);return [m===1||m===3?-1:1,0,0,m===2||m===3?-1:1];
}
function matrix(kind,rate,value,mix,gain,q,hz){
 if(utilityKinds.includes(kind)){const u=utilityMatrix(kind,value,gain),I=[1,0,0,1];return u.map((x,k)=>C((1-mix)*I[k]+mix*x));}
 if(kind==='stereo_width'){const cross=mix*(1-value)/2;return [C(1-cross),C(cross),C(cross),C(1-cross)];}
 if(kind==='stereo_balance')return [C(1-mix*Math.max(0,value)),C(0),C(0),C(1+mix*Math.min(0,value))];
 const t=Math.tan(Math.PI*hz/rate)/Math.tan(Math.PI*value/rate),p=C(0,t),p2=C(-t*t),one=C(1),A=10**(gain/40),D=Math.sqrt(A)/q;
 const sum=(...a)=>a.reduce(add,C(0));let h;
 switch(kind){
 case 'dc_blocker':h=div(p,add(one,p));break;
 case 'low_shelf':h=scale(div(sum(p2,scale(p,D),C(A)),sum(scale(p2,A),scale(p,D),one)),A);break;
 case 'high_shelf':h=scale(div(sum(scale(p2,A),scale(p,D),one),sum(p2,scale(p,D),C(A))),A);break;
 case 'parametric_bell':h=div(sum(p2,scale(p,A/q),one),sum(p2,scale(p,1/(A*q)),one));break;
 case 'notch':h=div(add(p2,one),sum(p2,scale(p,1/q),one));break;
 case 'bandpass':h=div(scale(p,1/q),sum(p2,scale(p,1/q),one));break;
 case 'allpass':h=div(sum(p2,scale(p,-1/q),one),sum(p2,scale(p,1/q),one));break;
 case 'resonant_lowpass':h=div(one,sum(p2,scale(p,1/q),one));break;
 case 'resonant_highpass':h=div(p2,sum(p2,scale(p,1/q),one));break;
 case 'tilt_eq':{const a=10**(gain/20);h=div(add(scale(p,a),one),add(p,C(a)));break;}
 case 'lowpass_24':case 'highpass_24':{const p3=mul(p2,p),p4=mul(p2,p2);const denom=sum(p4,scale(p3,2.613125929752753),scale(p2,3.414213562373095),scale(p,2.613125929752753),one);h=div(kind==='lowpass_24'?one:p4,denom);break;}
 default:throw Error('unknown fixture');
 }
 const wet=add(C(1-mix),scale(h,mix));return [wet,C(0),C(0),wet];
}
function cases(kind){
 if(kind==='graphic_eq')return [44100,48000,88200,96000,192000].flatMap(rate=>[[[0,0,0,0,0,0,0,0],1,1000],[[6,-5,4,-3,2,-7,8,-9],.65,500],[[0,0,0,12,0,0,0,0],1,500],[[0,0,0,0,0,0,0,-12],1,8000],[[12,0,0,0,0,0,0,0],1,62.5],[[6,-5,4,-3,2,-7,8,-9],0,250]].map(([g,mix,hz])=>({kind,rate,value:g[0],mix,gain:0,q:q0,hz,matrix:[...g.slice(1),0],...Object.fromEntries(graphicKeys.map((k,i)=>[k,g[i+1]]))})));
 if(delayKinds.includes(kind))return [44100,48000,88200,96000,192000].flatMap(rate=>{
 const settings=kind==='rotary_speaker'?[[1.5,1,.25],[4,.5,.25],[4,0,.25],[6,1,.25]]:kind==='feedback_delay'?[[75,1,.25],[20,.5,.5],[20,0,.8],[20,1,.8]]:[[250,1,.25],[40,.5,.5],[40,0,.8],[40,1,.8]];
 return settings.map(([value,mix,feedback])=>({kind,rate,value,mix,feedback,gain:0,q:q0,hz:0,matrix:[feedback,0,0,0,0,0,0,0]}));});
 if(a9Kinds.includes(kind))return [44100,48000,88200,96000,192000].flatMap(rate=>(kind==='transient_shaper'?[[0,1,0,4,10,100,12],[12,.65,-9,4,10,100,12],[-12,1,9,4,10,100,12],[18,0,18,4,10,100,12]]:[[-30,1,0,4,10,100,12],[-24,.65,0,3,2,25,9],[-18,1,0,8,.1,5,24],[-30,0,0,4,10,100,12]]).map(([value,mix,gain,ratio,attack,release,range])=>({kind,rate,value,mix,gain,ratio,attack,release,range,q:q0,hz:0,matrix:[ratio,attack,release,range,0,0,0,0]})));
 const base=registry[kind].parameters.value.default;
 if(reverbKinds.includes(kind))return [44100,48000,88200,96000,192000].flatMap(rate=>[[base,1,.35],[base*1.5,.5,.75],[base*.5,1,0],[base,0,1]].map(([value,mix,damping])=>({kind,rate,value,mix,damping,gain:0,q:q0,hz:0,matrix:[damping,0,0,0,0,0,0,0]})));
 if(modulationKinds.includes(kind))return [44100,48000,96000].flatMap(rate=>modulationValues[kind].flatMap(value=>[1,.5,0].map(mix=>({kind,rate,value,mix,gain:0,q:q0,hz:0,matrix:[0,0,0,0,0,0,0,0]}))));
 if(distortionKinds.includes(kind))return [44100,48000,96000].flatMap(rate=>(kind==='sample_rate_reducer'?holdRates[rate]:distortionValues[kind]).flatMap(value=>[1,.5,0].map(mix=>({kind,rate,value,mix,gain:0,q:q0,hz:0,matrix:[0,0,0,0,0,0,0,0]}))));
 if(kind==='de_esser')return [44100,48000,96000].flatMap(rate=>[[ -38,1,6000,12,2,60],[-30,.65,3000,8,4,100],[-45,1,10000,24,.1,5],[-38,0,6000,12,2,60]].map(([value,mix,gain,q,attack,release])=>({kind,rate,value,mix,gain,q,hz:0,frequency:gain,range:q,attack,release,matrix:[attack,release,0,0,0,0,0,0]})));
 let variants;
 if(gainKinds.has(kind))variants=[[base,1,18,q0],[base,.65,-18,q0],[base,1,0,q0],[base,.65,12,.25],[base,1,-12,8],[base,0,18,8]];
 else if(qKinds.has(kind))variants=[[base,1,0,.25],[base,.65,0,8],[base,1,0,8],[base,0,0,.25]];
 else if(kind==='lowpass_24'||kind==='highpass_24')variants=[[base,1,0,q0],[base,.65,0,q0],[base*2,1,0,q0],[base,0,0,q0]];
 else if(kind==='stereo_width')variants=[[.35,1,0,q0],[1.7,.65,0,q0],[1,1,0,q0],[.35,0,0,q0]];
 else if(kind==='stereo_balance')variants=[[.65,1,0,q0],[-.4,.65,0,q0],[0,1,0,q0],[.65,0,0,q0]];
 else if(kind==='pan')variants=[[0,1,0,q0],[-.6,1,0,q0],[.35,.65,0,q0],[-1,1,0,q0],[1,.5,0,q0],[.5,0,0,q0]];
 else if(kind==='mid_side')variants=[[0,1,0,q0],[-6,1,6,q0],[6,.65,-18,q0],[-18,1,18,q0],[3,0,-3,q0]];
 else if(kind==='mono')variants=[[0,1,0,q0],[1,1,0,q0],[2,.65,0,q0],[0,0,0,q0]];
 else if(kind==='polarity_invert')variants=[[3,1,0,q0],[1,1,0,q0],[2,.65,0,q0],[0,1,0,q0],[3,0,0,q0]];
 else variants=[[20,1,0,q0],[75,.65,0,q0],[75,0,0,q0]];
 return [44100,48000,96000].flatMap(rate=>variants.flatMap(([value,mix,gain,q])=>{
  const frequencies=kind.startsWith('stereo_')||utilityKinds.includes(kind)?[1000]:kind==='dc_blocker'?[0,value*.2,value,value*3]:[value*.2,value,Math.min(value*3,rate*.42)];
  return frequencies.map(hz=>({rate,value,mix,gain,q,hz,matrix:matrix(kind,rate,value,mix,gain,q,hz).flat()}));
 }));
}
async function writeVectors(file,kind,params){const rows=cases(kind);assert(rows.length>0);const header=[kind,params.length,rows.length].join(' ');const meta=params.map(p=>[p.id,p.min,p.max,p.key].join(' '));const data=rows.map(x=>[x.rate,x.value,x.mix,x.gain,x.q,x.hz,...x.matrix].join(' '));await fs.writeFile(file,[header,...meta,...data].join('\n')+'\n');}
function distortionStimulus(rate,frame,ch){const t=frame/rate,R=integralRate(rate),q=frame*40,seg=Math.floor(q/R)%5,local=(q%R)/R;let x;
 switch(seg){case 0:x=(ch?-1:1)*1.4*local*Math.sin(2*Math.PI*(ch?331:220)*t);break;case 1:x=ch?-.4:.7;break;case 2:x=0;break;case 3:x=.5*Math.sin(2*Math.PI*220*t+ch)+.4*Math.sin(2*Math.PI*1330*t);break;default:x=(ch?.03:-.02)*Math.sin(2*Math.PI*97*t);}
 return Math.fround(x);}
function a9Sample(rate,i){const n=i%Math.floor(rate/5),seg=Math.floor(n*1000/rate);let p=seg===0?.5:seg<20?.125:seg<75?.015625:seg<120?.25:seg<160?2**-20:0;if(n%Math.floor(rate/100)===0&&seg<75)p=.5;return i%2?[p/4,-p]:[-p,p/4];}
function sample(row,frame){if(a9Kinds.includes(row.kind))return a9Sample(row.rate,frame);if(delayKinds.includes(row.kind)||reverbKinds.includes(row.kind)||modulationKinds.includes(row.kind))return [modulationStimulus(row.rate,frame,0),modulationStimulus(row.rate,frame,1)];if(distortionKinds.includes(row.kind))return [distortionStimulus(row.rate,frame,0),distortionStimulus(row.rate,frame,1)];if(row.kind==='de_esser'){const phase=2*Math.PI*frame/row.rate,segment=Math.floor(frame/(row.rate*.1))%4,lo=.035*Math.sin(phase*250),hi=.18*Math.sin(phase*9000);return segment===0?[lo,hi]:segment===1?[hi,lo]:segment===2?[lo,-lo]:[hi,-hi*.7];}const w=2*Math.PI*row.hz*frame/row.rate;return [.08*Math.cos(w),.055*Math.cos(w+.8)];}
// Independent full-history, dense matrix oracle; no production C++ or ring buffer.
function reverbOracle(row){
 const n=Math.floor(row.rate*.4)+2048,sr=row.rate,kind=row.kind;
 const H=[[1,1,1,1,1,1,1,1],[1,-1,1,-1,1,-1,1,-1],[1,1,-1,-1,1,1,-1,-1],[1,-1,-1,1,1,-1,-1,1],[1,1,1,1,-1,-1,-1,-1],[1,-1,1,-1,-1,1,-1,1],[1,1,-1,-1,-1,-1,1,1],[1,-1,-1,1,-1,1,1,-1]];
 const ms=kind==='plate_reverb'?[11,13,17,19,23,29,31,37]:kind==='room_reverb'?[13,17,21,25,29,31,37,41]:[37,43,53,61,71,79,89,101];
 const length=x=>Math.max(1,Math.floor(sr*x/1000+.5)),prime=d=>{if(d<2)return false;for(let k=2;k*k<=d;k++)if(d%k===0)return false;return true;};
 let last=1;const D=ms.map(x=>{let d=Math.max(last+1,length(x));while(!prime(d))++d;return last=d;});
 const A=(kind==='plate_reverb'?[2.1,3.7,5.3]:kind==='room_reverb'?[2.9]:[4.3,7.1]).map(length);
 const E=[3.1,5.9,11.3,17.7].map(length),pre=kind==='hall_reverb'?length(23):0,scale=1/Math.sqrt(8);
 const w=Array.from({length:8},()=>new Float64Array(n)),diff=Array.from({length:2},()=>Array.from({length:A.length+1},()=>new Float64Array(n))),raw=[new Float64Array(n),new Float64Array(n)],low=new Float64Array(8),loop=new Float64Array(8),g=D.map(d=>Math.exp(-Math.log(1000)*d/(sr*row.value))),alpha=Math.exp(-2*Math.PI*3000/sr),out=new Float64Array(n*2);
 const past=(a,i,d)=>i<d?0:a[i-d];
 for(let i=0;i<n;i++){
  const x=sample(row,i),input=[0,0],wet=[0,0];for(let c=0;c<2;c++){raw[c][i]=x[c];if(kind==='room_reverb')wet[c]=.32*past(raw[c],i,E[0])+.22*past(raw[1-c],i,E[1])-.15*past(raw[c],i,E[2])+.11*past(raw[1-c],i,E[3]);
   let u=pre?past(raw[c],i,pre):x[c];diff[c][0][i]=u;for(let j=0;j<A.length;j++){u=-.55*u+past(diff[c][j],i,A[j])+.55*past(diff[c][j+1],i,A[j]);diff[c][j+1][i]=u;}input[c]=u;}
  for(let j=0;j<8;j++){const z=past(w[j],i,D[j]);low[j]=alpha*low[j]+(1-alpha)*z;loop[j]=g[j]*((1-row.damping)*z+row.damping*low[j]);wet[0]+=.6*scale*H[5][j]*z;wet[1]+=.6*scale*H[6][j]*z;}
  for(let j=0;j<8;j++){let v=0;for(let k=0;k<8;k++)v+=H[j][k]*loop[k];w[j][i]=scale*(v+.35*(input[0]+H[3][j]*input[1]));}
  for(let c=0;c<2;c++)out[2*i+c]=x[c]+row.mix*(wet[c]-x[c]);
 }return out;
}
function expected(row,frame){if(row.kind==='graphic_eq'){
 if(!row.graphicH){let H=C(1);for(let k=0;k<8;k++){const p=C(0,Math.tan(Math.PI*row.hz/row.rate)/Math.tan(Math.PI*graphicCenters[k]/row.rate)),A=10**((k?row.matrix[k-1]:row.value)/40),p2=mul(p,p),d=Math.SQRT2;H=mul(H,div(add(add(p2,scale(p,A/d)),C(1)),add(add(p2,scale(p,1/(A*d))),C(1))));}row.graphicH=add(C(1-row.mix),scale(H,row.mix));}
 const w=2*Math.PI*row.hz*frame/row.rate,[re,im]=row.graphicH;return [.08*(re*Math.cos(w)-im*Math.sin(w)),.055*(re*Math.cos(w+.8)-im*Math.sin(w+.8))];
 }
 if(delayKinds.includes(row.kind)){
  if(!row.oracle){const n=Math.floor(row.rate*.4)+2048;row.oracle=new Float64Array(n*2);
   const w=[new Float64Array(n),new Float64Array(n)],lo=[new Float64Array(n),new Float64Array(n)],low=[0,0],a=Math.exp(-2*Math.PI*800/row.rate),D=Math.round(row.rate*row.value/1000);
   const at=(s,i)=>i<0?0:s[i],read=(s,p)=>{const i=Math.floor(p),f=p-i;return at(s,i)*(1-f)+at(s,i+1)*f;};
   for(let i=0;i<n;i++){const x=sample(row,i),wet=[0,0];
    if(row.kind==='rotary_speaker'){for(let c=0;c<2;c++){const sign=c?-1:1,h=sign*Math.sin(2*Math.PI*row.value*i/row.rate),d=sign*Math.sin(Math.PI*row.value*i/row.rate);
     low[c]=a*low[c]+(1-a)*x[c];w[c][i]=x[c]-low[c];lo[c][i]=low[c];
     wet[c]=read(w[c],i-row.rate*(2.5+.75*h)/1000)*(.75+.25*h)+read(lo[c],i-row.rate*(4+1.2*d)/1000)*(.85+.15*d);}}
    else{const tap=[at(w[0],i-D),at(w[1],i-D)];for(let c=0;c<2;c++){w[c][i]=x[c]+row.feedback*tap[row.kind==='ping_pong_delay'?1-c:c];wet[c]=row.kind==='feedback_delay'?.75*x[c]+.25*tap[c]:tap[c];}}
    for(let c=0;c<2;c++)row.oracle[2*i+c]=x[c]+row.mix*(wet[c]-x[c]);
   }
  }return [row.oracle[2*frame],row.oracle[2*frame+1]];
 }
 if(reverbKinds.includes(row.kind)){if(!row.oracle)row.oracle=reverbOracle(row);return [row.oracle[2*frame],row.oracle[2*frame+1]];}
 if(a9Kinds.includes(row.kind)){
 if(!row.oracle){const n=Math.floor(row.rate*.4)+2048;row.oracle=new Float64Array(n*2);let fast=0,slow=0,lift=0;const alpha=t=>-Math.expm1(-1000/(row.rate*t)),af=alpha(1),as=alpha(30),at=alpha(row.attack),rel=alpha(row.release);for(let i=0;i<n;i++){const x=a9Sample(row.rate,i),p=Math.max(Math.abs(x[0]),Math.abs(x[1]));let d=0;if(row.kind==='transient_shaper'){fast+=(p-fast)*af;slow+=(p-slow)*as;d=fast>slow?row.value*(fast-slow)/Math.max(fast,1e-12):row.gain*(slow-fast)/Math.max(slow,1e-12);}else{if(p<=1e-5||p>=10**(row.value/20)||row.ratio===1||row.range===0)lift=0;else{const level=20*Math.log10(p),target=Math.min(row.range,(row.value-level)*(row.ratio-1)/row.ratio)*Math.min(1,Math.max(0,(level+100)/20));lift=Math.min(row.range,lift+(target-lift)*(target>lift?at:rel));}d=lift;}const g=1+row.mix*(10**(d/20)-1);for(let ch=0;ch<2;ch++)row.oracle[i*2+ch]=x[ch]*g;}}
 return [row.oracle[frame*2],row.oracle[frame*2+1]];
 }if(modulationKinds.includes(row.kind)){
 if(!row.oracle){const n=Math.floor(row.rate*.4)+2048;row.oracle=new Float64Array(n*2);
  for(let c=0;c<2;c++){const x=new Float64Array(n);for(let i=0;i<n;i++)x[i]=sample(row,i)[c];const y=modulationWet(row.kind,row.value,row.rate,x,c);for(let i=0;i<n;i++)row.oracle[i*2+c]=x[i]+(y[i]-x[i])*row.mix;}}
 return [row.oracle[frame*2],row.oracle[frame*2+1]];}
 if(distortionKinds.includes(row.kind)){
 if(!row.oracle){const n=Math.floor(row.rate*.4)+2048;row.oracle=new Float64Array(n*2);
  for(let c=0;c<2;c++){let held=0;const hz=Math.min(row.rate,Math.round(row.value));
   for(let i=0;i<n;i++){const x=sample(row,i)[c];let y;if(row.kind==='sample_rate_reducer'){if(Math.floor((i+1)*hz/row.rate)>Math.floor(i*hz/row.rate))held=x;y=held;}else y=distortionTransfer(row.kind,row.value,x);row.oracle[i*2+c]=x+(y-x)*row.mix;}}}
 return [row.oracle[frame*2],row.oracle[frame*2+1]];}
 if(row.kind==='de_esser'){if(!row.oracle){const n=Math.floor(row.rate*.4)+2048;row.oracle=new Float64Array(n*2);const a=Math.exp(-2*Math.PI*row.frequency/row.rate),at=Math.exp(-1000/(row.rate*row.attack)),rel=Math.exp(-1000/(row.rate*row.release));let prior=[0,0],hp=[0,0],g=0;for(let i=0;i<n;i++){const x=sample(row,i);for(let c=0;c<2;c++){hp[c]=a*(hp[c]+x[c]-prior[c]);prior[c]=x[c];}const peak=Math.max(Math.abs(hp[0]),Math.abs(hp[1])),target=-Math.min(row.range,Math.max(0,20*Math.log10(Math.max(peak,1e-30))-row.value)*.75),coef=target<g?at:rel;g=coef*g+(1-coef)*target;const gain=1-row.mix+row.mix*10**(g/20);for(let c=0;c<2;c++)row.oracle[i*2+c]=x[c]*gain;}}return [row.oracle[frame*2],row.oracle[frame*2+1]];}const w=2*Math.PI*row.hz*frame/row.rate,v=row.matrix;const term=(i,phase,amp)=>amp*(v[i]*Math.cos(w+phase)-v[i+1]*Math.sin(w+phase));return [term(0,0,.08)+term(2,.8,.055),term(4,0,.08)+term(6,.8,.055)];}
module.exports={kinds,utilityKinds,utilityMatrix,a9Kinds,delayKinds,advancedKinds,reverbKinds,distortionKinds,distortionTransfer,modulationKinds,modulationWet,entries,project,mutate,cases,writeVectors,sample,expected};
