'use strict';
// Offline, synthetic mono fixture comparisons only. No plugin or file intake.
const {createHash}=require('node:crypto');
const {normalize}=require('../project-engine/module-registry.cjs');

function prepare({input,reference,latency},sampleRate){
  if(!Number.isInteger(latency)||latency<0||latency>2048) throw Error('Invalid declared latency');
  if(!(input instanceof Float64Array)||input.length<256||input.length>65536||
     !(reference instanceof Float64Array)||reference.length!==input.length+latency)
    throw Error('Invalid frame counts');
  for(const data of [input,reference]){
    if(data.buffer instanceof SharedArrayBuffer) throw Error('Shared buffer');
    for(const x of data) if(!Number.isFinite(x)||Math.abs(x)>=1) throw Error('Invalid or clipped signal');
  }
  if(reference.subarray(0,latency).some(x=>x!==0)) throw Error('Unexpected pre-roll');
  const target=reference.subarray(latency);
  let energy=0,excitation=0;
  for(let i=0;i<input.length;i++){
    energy+=target[i]**2;
    excitation+=(input[i]-(input[i-1]??0))**2;
  }
  if(energy<1e-10||excitation<1e-10) throw Error('Insufficient signal');
  function score(cutoff){
    const a=cutoff===null?1:-Math.expm1(-2*Math.PI*cutoff/sampleRate);
    let y=0,error=0;
    for(let i=0;i<input.length;i++){
      y+=a*(input[i]-y);
      error+=(target[i]-y)**2;
    }
    return Math.sqrt(error/energy);
  }
  return {score,latency,inputHash:createHash('sha256').update(input).digest('hex'),
    referenceHash:createHash('sha256').update(reference).digest('hex')};
}

function fitOwnedLowpass({training,heldOut,sampleRate}){
  if(![44100,48000,88200,96000,192000].includes(sampleRate)) throw Error('Unsupported rate');
  const train=prepare(training,sampleRate),test=prepare(heldOut,sampleRate);
  if(train.inputHash===test.inputHash) throw Error('Duplicate evaluation input');
  // Bounded discrete search. No held-out score enters the fit.
  let lo=40,hi=18000,evaluations=0;
  const objective=hz=>{evaluations++;return train.score(hz);};
  while(hi-lo>6){
    const step=Math.floor((hi-lo)/3),a=lo+step,b=hi-step;
    if(objective(a)<=objective(b)) hi=b; else lo=a;
  }
  let cutoff=lo,best=Infinity;
  for(let hz=lo;hz<=hi;hz++){
    const error=objective(hz);
    if(error<best){best=error;cutoff=hz;}
  }
  const report=x=>({inputSha256:x.inputHash,referenceSha256:x.referenceHash,
    latencyFrames:x.latency,dryRelativeL2:x.score(null),fittedRelativeL2:x.score(cutoff)});
  return {version:1,sampleRate,cutoff,evaluations,training:report(train),heldOut:report(test),
    limitation:'Integer-Hz mono one-pole approximation only. Declared latency, zero initial state. No claim of source identity.',
    project:normalize({version:2,name:'Owned filter fit',inputDb:-18,toneHz:440,
      modules:[{id:'fit',kind:'lowpass',parameters:{value:cutoff,mix:1}}]})};
}
module.exports={fitOwnedLowpass};
