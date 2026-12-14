'use strict';
// AG.01: deterministic original two-stage candidate search on owned mono fixtures.
// Not an AI provider, arbitrary plugin loader, or assertion of reference identity.
const {createHash}=require('node:crypto');
const {normalize}=require('../project-engine/module-registry.cjs');
function fixture(f){
 if(!f||!(f.input instanceof Float64Array)||!(f.reference instanceof Float64Array)||f.input.buffer instanceof SharedArrayBuffer||f.reference.buffer instanceof SharedArrayBuffer||f.input.length!==f.reference.length||f.input.length<256||f.input.length>16384)throw Error('Invalid fit fixture');
 let energy=0,excitation=0;for(let i=0;i<f.input.length;i++){
 const x=f.input[i],y=f.reference[i];if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>=1||Math.abs(y)>=1)throw Error('Invalid fit sample');
 energy+=y*y;excitation+=x*x;
 }
 if(energy<1e-10||excitation<1e-10)throw Error('Silent fit fixture');
 return {input:f.input,reference:f.reference,energy,hash:createHash('sha256').update(f.input).digest('hex')};
}
function fitOwnedGainLowpass({training,heldOut,sampleRate}){
 if(![44100,48000,88200,96000,192000].includes(sampleRate))throw Error('Unsupported fit rate');
 const a=fixture(training),b=fixture(heldOut);if(a.hash===b.hash)throw Error('Duplicate evaluation input');
 const min=10**(-36/20),max=10**(12/20);
 const evaluate=(f,hz,fixedGain)=>{
  const alpha=hz===null?1:-Math.expm1(-2*Math.PI*hz/sampleRate),buf=new Float64Array(f.input.length);
  let x=0,xx=0,xy=0;for(let i=0;i<buf.length;i++){x+=alpha*(f.input[i]-x);buf[i]=x;xx+=x*x;xy+=x*f.reference[i];}
  const gain=fixedGain??Math.max(min,Math.min(max,xx?xy/xx:min));let error=0;for(let i=0;i<buf.length;i++)error+=(buf[i]*gain-f.reference[i])**2;
  return {gain,error:Math.sqrt(error/f.energy)};
 };
 let best={hz:null,...evaluate(a,null)},count=1;
 function consider(hz){const q=evaluate(a,hz);count++;if(q.error<best.error-1e-12)best={hz,...q};}
 for(let i=0;i<=64;i++)consider(Math.round(40*(18000/40)**(i/64)));
 if(best.hz!==null){let step=Math.max(1,Math.ceil(best.hz*.12));while(step>=1){const center=best.hz;for(let j=-4;j<=4;j++){const hz=Math.max(40,Math.min(18000,center+j*step));consider(hz);}if(step===1)break;step=Math.max(1,Math.floor(step/2));}}
 const gainDb=20*Math.log10(best.gain),modules=[];
 if(best.hz!==null)modules.push({id:'fit-lp',kind:'lowpass',parameters:{value:best.hz,mix:1}});
 modules.push({id:'fit-gain',kind:'gain',parameters:{value:Math.max(-36,Math.min(12,gainDb)),mix:1}});
 return {version:1,project:normalize({version:2,name:'Owned two-stage fit',toneHz:440,inputDb:-18,modules}),evaluations:count,
 training:{inputSha256:a.hash,relativeL2:best.error},heldOut:{inputSha256:b.hash,relativeL2:evaluate(b,best.hz,best.gain).error,dryRelativeL2:evaluate(b,null,1).error,gainOnlyRelativeL2:evaluate(b,null,evaluate(a,null).gain).error},
 limitations:['Linear gain and one-pole lowpass candidates only, zero initial state, no automatic topology discovery beyond these two options. Native export accuracy and other DSP classes require separate tests.']};
}
module.exports={fitOwnedGainLowpass};
