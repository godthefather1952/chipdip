'use strict';
// Offline summary intake, not a profiler or proof of runtime performance.
const rates=Object.freeze([44100,48000,88200,96000,192000,384000,768000]);
const blocks=Object.freeze([16,32,64,128,256,512,1024]);
const workloads=Object.freeze(['serial-baseline','oversampling','convolution','pitch-doubler','reverb-tail','polyphony','complex-graph','dense-automation-midi','multiple-instances','device-change']);
const thresholds=Object.freeze({p99Fraction:.7,maxFraction:1,standardSeconds:1800,soakSeconds:28800,memoryGrowthFraction:.01,uiP95Ms:100,coldStartMs:5000});
const sha=/^[a-f0-9]{40}$/,digest=/^[a-f0-9]{64}$/;
const exact=(o,keys)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const str=s=>typeof s==='string'&&s.length>0&&s.length<=160&&!/[\x00-\x1f\x7f]/.test(s);
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const count=n=>Number.isSafeInteger(n)&&n>=0;
function check(ok,message){if(!ok)throw Error(message);}
function assessPerformance(candidate,r){
 check(typeof candidate==='string'&&sha.test(candidate),'INVALID_CANDIDATE');
 check(exact(r,['version','buildSha','artifactSha256','traceSha256','evidenceKind','environment','workload','sampleRate','blockFrames','channels','voices','instances','durationSeconds','callbackCount','timingNs','counters','memory','ui','coldStartMs','existingGate']),'INVALID_RECORD');
 check(r.version===1&&r.buildSha===candidate,'STALE_OR_INVALID_VERSION');
 check(typeof r.artifactSha256==='string'&&digest.test(r.artifactSha256)&&typeof r.traceSha256==='string'&&digest.test(r.traceSha256),'INVALID_DIGEST');
 check(r.evidenceKind==='fixed-block-realtime-attestation','INVALID_EVIDENCE_KIND');
 const e=r.environment;
 check(exact(e,['os','arch','osVersion','cpu','logicalCores','ramBytes','driver','device','powerMode','compiler','buildFlags'])&&['linux','win32','darwin'].includes(e.os)&&['x64','arm64'].includes(e.arch)&&['osVersion','cpu','driver','device','powerMode','compiler','buildFlags'].every(k=>str(e[k]))&&count(e.logicalCores)&&e.logicalCores>0&&count(e.ramBytes)&&e.ramBytes>0,'INVALID_ENVIRONMENT');
 check(exact(r.workload,['kind','mode','configurationSha256'])&&workloads.includes(r.workload.kind)&&['standard','soak'].includes(r.workload.mode)&&typeof r.workload.configurationSha256==='string'&&digest.test(r.workload.configurationSha256),'INVALID_WORKLOAD');
 check(rates.includes(r.sampleRate)&&blocks.includes(r.blockFrames)&&[1,2].includes(r.channels)&&count(r.voices)&&r.voices<=1024&&count(r.instances)&&r.instances>0&&r.instances<=256,'INVALID_CONFIGURATION');
 check(finite(r.durationSeconds)&&r.durationSeconds>0&&count(r.callbackCount)&&r.callbackCount>0,'INVALID_DURATION');
 const t=r.timingNs,c=r.counters,m=r.memory,u=r.ui;
 check(exact(t,['p50','p95','p99','max'])&&[t.p50,t.p95,t.p99,t.max].every(finite)&&t.p50<=t.p95&&t.p95<=t.p99&&t.p99<=t.max,'INVALID_TIMING');
 check(exact(c,['deadlineMisses','underruns','allocations','locks'])&&Object.values(c).every(count)&&c.deadlineMisses<=r.callbackCount,'INVALID_COUNTERS');
 check(exact(m,['warmBytes','endBytes','monotonicGrowthSuspected'])&&count(m.warmBytes)&&m.warmBytes>0&&count(m.endBytes)&&typeof m.monotonicGrowthSuspected==='boolean','INVALID_MEMORY');
 check(exact(u,['p95Ms','sampleCount'])&&finite(u.p95Ms)&&count(u.sampleCount)&&u.sampleCount>0&&finite(r.coldStartMs),'INVALID_UI');
 check(['pass','fail','blocked'].includes(r.existingGate),'INVALID_EXISTING_GATE');
 const deadlineNs=r.blockFrames*1e9/r.sampleRate, growth=(m.endBytes-m.warmBytes)/m.warmBytes;
 const limits={duration:r.durationSeconds>=(r.workload.mode==='soak'?thresholds.soakSeconds:thresholds.standardSeconds),p99:t.p99<=deadlineNs*thresholds.p99Fraction,max:t.max<=deadlineNs,deadlineMisses:c.deadlineMisses===0,underruns:c.underruns===0,allocations:c.allocations===0,locks:c.locks===0,memoryGrowth:growth<=thresholds.memoryGrowthFraction,monotonicMemory:!m.monotonicGrowthSuspected,ui:u.p95Ms<=thresholds.uiP95Ms,coldStart:r.coldStartMs<=thresholds.coldStartMs,existingGate:r.existingGate==='pass'};
 const unmet=Object.keys(limits).filter(k=>!limits[k]);
 return {candidate,deadlineNs,p99LimitNs:deadlineNs*thresholds.p99Fraction,memoryGrowthFraction:growth,unmet,status:unmet.length?'B-unmet-thresholds':'P-awaiting-independent-review',verified:false,releaseAllowed:false,reason:'RAW_TRACE_AND_EXISTING_GATE_REVIEW_REQUIRED'};
}
module.exports={rates,blocks,workloads,thresholds,assessPerformance};
