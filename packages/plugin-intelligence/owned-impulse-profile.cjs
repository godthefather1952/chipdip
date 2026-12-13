'use strict';
// Review candidate: offline analysis of already-captured, synthetic owned fixtures.
// No loader, worker spawning, filesystem, network, arbitrary callback or desktop IPC.
const {createHash}=require('node:crypto');
const RATES=Object.freeze([44100,48000,88200,96000,192000,384000,768000]);
const FREQUENCIES=Object.freeze([100,500,1000,3000,8000]);
const FRAMES=8192, PEAK=.25, REPEATS=3, MAX_ABS=16, ARRIVAL_THRESHOLD=1e-8;
const HEX=/^[a-f0-9]{64}$/;
function check(ok,message){if(!ok)throw new Error(message);}
function exact(v,keys){return v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));}
function makeProtocol(sampleRate,blockSize,channels){
 check(RATES.includes(sampleRate),'Unsupported sample rate');
 check(Number.isInteger(blockSize)&&blockSize>=16&&blockSize<=1024,'Invalid block size');
 check(channels===1||channels===2,'Invalid channel count');
 return Object.freeze({version:1,protocol:'owned-impulse-profile-v1',sampleRate,blockSize,channels,frames:FRAMES,inputPeak:PEAK,repetitions:REPEATS,warmupFrames:FRAMES,reset:'before-each-input-and-repetition',stimulus:'isolated-channel-unit-scaled-impulse',frequenciesHz:FREQUENCIES});
}
function validateProtocol(p){
 check(p&&typeof p==='object','Invalid protocol');const expected=makeProtocol(p.sampleRate,p.blockSize,p.channels);
 check(exact(p,Object.keys(expected))&&Object.keys(expected).every(k=>k==='frequenciesHz'?Array.isArray(p[k])&&p[k].length===FREQUENCIES.length&&FREQUENCIES.every((v,i)=>p[k][i]===v):p[k]===expected[k]),'Invalid protocol');return expected;
}
function validateSource(s){
 check(exact(s,['kind','fixtureId','sourceSha256','revision','environment'])&&s.kind==='owned-synthetic-fixture','Only owned synthetic fixture records admitted');
 check(typeof s.fixtureId==='string'&&/^[a-z0-9][a-z0-9._-]{0,79}$/.test(s.fixtureId),'Invalid fixture ID');
 check(typeof s.sourceSha256==='string'&&HEX.test(s.sourceSha256),'Invalid source digest');
 check(typeof s.revision==='string'&&/^[a-f0-9]{40}$/.test(s.revision),'Invalid revision');
 check(typeof s.environment==='string'&&/^[a-zA-Z0-9 ._+/-]{1,120}$/.test(s.environment),'Invalid environment');
 return {...s};
}
// Captures: [repetition][excited input][observed output] -> Float64Array.
// All captures must be complete; no partial results on invalid input.
function profileOwnedImpulse(protocol,source,captures){
 const p=validateProtocol(protocol),provenance=validateSource(source);
 check(Array.isArray(captures)&&captures.length===REPEATS,'Invalid repetitions');
 const hash=createHash('sha256'),bytes=Buffer.allocUnsafe(8);
 for(const repeat of captures){
  check(Array.isArray(repeat)&&repeat.length===p.channels,'Invalid input channels');
  for(const input of repeat){
   check(Array.isArray(input)&&input.length===p.channels,'Invalid output channels');
   for(const signal of input){
    check(signal instanceof Float64Array&&signal.length===FRAMES,'Invalid capture length/type');
    for(const x of signal){check(Number.isFinite(x)&&Math.abs(x)<=MAX_ABS,'Invalid capture sample');bytes.writeDoubleLE(x);hash.update(bytes);}
   }
  }
 }
 const paths=[];
 for(let input=0;input<p.channels;input++)for(let output=0;output<p.channels;output++){
  const signals=captures.map(r=>r[input][output]),mean=new Float64Array(FRAMES);let maxRepeatDeviation=0;
  for(let i=0;i<FRAMES;i++){mean[i]=signals[0][i]+((signals[1][i]-signals[0][i])+(signals[2][i]-signals[0][i]))/3;for(const s of signals)maxRepeatDeviation=Math.max(maxRepeatDeviation,Math.abs(s[i]-mean[i]));}
  let first=null,last=null,peak=0;
  for(let i=0;i<FRAMES;i++){const a=Math.abs(mean[i]);peak=Math.max(peak,a);if(a>=ARRIVAL_THRESHOLD){if(first===null)first=i;last=i;}}
  function response(signal,hz){
   const w=2*Math.PI*hz/p.sampleRate;let re=0,im=0,nre=0,nim=0;
   for(let i=0;i<FRAMES;i++){const h=signal[i]/PEAK,c=Math.cos(w*i),s=-Math.sin(w*i);re+=h*c;im+=h*s;nre+=i*h*c;nim+=i*h*s;}
   const power=re*re+im*im,mag=Math.sqrt(power);
   if(mag<1e-12)return {magnitude:mag,gainDb:null,phaseRad:null,groupDelayFrames:null};
   return {magnitude:mag,gainDb:20*Math.log10(mag),phaseRad:Math.atan2(im,re),groupDelayFrames:(nre*re+nim*im)/power};
  }
  const frequencyResponse=FREQUENCIES.map(hz=>{const measured=response(mean,hz),mags=signals.map(s=>response(s,hz).magnitude);return {hz,...measured,repeatMagnitudeRange:[Math.min(...mags),Math.max(...mags)]};});
  paths.push({input,output,peak,firstArrivalFrame:first,lastAboveThresholdFrame:last,windowEndsAboveThreshold:last===FRAMES-1,repeatMaxSampleDeviation:maxRepeatDeviation,frequencyResponse});
 }
 return {version:1,kind:'measured-capture-summary',protocol:p,source:provenance,rawCaptureSha256:hash.digest('hex'),rawCaptureEncoding:'float64le/repetition,input,output,frame',paths,limitations:['Finite-window impulse response; not a nonlinear or time-varying transfer characterization.','Arrival is threshold-based, not host-reported latency. Tail beyond capture window is unknown.','Repeat ranges are descriptive, not statistical confidence intervals.','Caller-supplied source digest and reset/warmup claims require independent host provenance; this module does not authenticate them.']};
}
module.exports={makeProtocol,profileOwnedImpulse};
