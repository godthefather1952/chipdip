'use strict';
// AH.01: offline owned-fixture metrics only. Latencies are declared, never inferred.
const MAX_FRAMES=192000, MAX_LATENCY=8192;
function validate(x,name){
 if(!(x instanceof Float64Array)||x.buffer instanceof SharedArrayBuffer||x.length<32||x.length>MAX_FRAMES+MAX_LATENCY)throw Error('Invalid '+name+' fixture');
 for(const v of x)if(!Number.isFinite(v)||Math.abs(v)>=1)throw Error('Invalid or clipped '+name+' sample');
}
function scoreOwnedComparison({dry,reference,candidate,referenceLatency=0,candidateLatency=0,window=64}){
 validate(dry,'dry');validate(reference,'reference');validate(candidate,'candidate');
 for(const [a,l] of [[reference,referenceLatency],[candidate,candidateLatency]])if(!Number.isSafeInteger(l)||l<0||l>MAX_LATENCY||a.length!==dry.length+l)throw Error('Invalid declared latency or length');
 if(dry.length>MAX_FRAMES||!Number.isSafeInteger(window)||window<16||window>4096)throw Error('Invalid analysis bounds');
 const n=dry.length;
 let rr=0,dd=0,cc=0,de=0,ce=0,envD=0,envC=0,rd=0,cd=0,xd=0;
 for(let i=0;i<n;i++){
  const r=reference[i+referenceLatency],c=candidate[i+candidateLatency],d=dry[i];
  rr+=r*r;dd+=d*d;cc+=c*c;de+=(d-r)**2;ce+=(c-r)**2;
  rd+=r*r;cd+=c*c;xd+=d*d;
  if((i+1)%window===0||i===n-1){
   envD+=(Math.sqrt(xd)-Math.sqrt(rd))**2;
   envC+=(Math.sqrt(cd)-Math.sqrt(rd))**2;
   rd=cd=xd=0;
  }
 }
 if(rr/n<1e-12||dd/n<1e-12)throw Error('Silent reference or dry fixture');
 return {version:1,frames:n,referenceLatency,candidateLatency,window,
  baselineRelativeL2:Math.sqrt(de/rr),candidateRelativeL2:Math.sqrt(ce/rr),
  baselineEnvelopeError:Math.sqrt(envD/rr),candidateEnvelopeError:Math.sqrt(envC/rr),
  candidateLevelDeltaDb:cc===0?null:10*Math.log10(cc/rr),
  limitations:['Mono offline samples; declared latency; no tail comparison, spectral score or source identity claim.']};
}
module.exports={scoreOwnedComparison};
