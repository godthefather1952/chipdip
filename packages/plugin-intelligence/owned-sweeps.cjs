'use strict';
// AE.01: pure, deterministic plan for an owned fixture. No plugin loading or host calls.
const MAX_PARAMS=128,MAX_CAPTURES=4096;
function planOwnedSweeps({parameters,points=9,repeats=3,sampleRate=48000,blockSize=256,frames=8192}){
 if(!Array.isArray(parameters)||parameters.length<1||parameters.length>MAX_PARAMS||!Number.isInteger(points)||points<2||points>33||!Number.isInteger(repeats)||repeats<2||repeats>5||![44100,48000,88200,96000,192000,384000,768000].includes(sampleRate)||!Number.isInteger(blockSize)||blockSize<16||blockSize>1024||!Number.isInteger(frames)||frames<blockSize||frames>65536)throw Error('Invalid sweep bounds');
 const ids=new Set(),entries=[],skipped=[];
 for(const p of parameters){
  if(!p||typeof p.id!=='string'||!/^[A-Za-z0-9_.:-]{1,80}$/.test(p.id)||ids.has(p.id)||!Number.isFinite(p.defaultNormalized)||p.defaultNormalized<0||p.defaultNormalized>1||!Number.isInteger(p.steps)||p.steps<0||p.steps>1024||typeof p.readOnly!=='boolean'||typeof p.hidden!=='boolean')throw Error('Invalid parameter metadata');
  ids.add(p.id);if(p.readOnly||p.hidden){skipped.push({id:p.id,reason:p.readOnly?'read-only':'hidden'});continue;}
  if(p.steps&&Math.abs(p.defaultNormalized*p.steps-Math.round(p.defaultNormalized*p.steps))>1e-8)throw Error('Invalid stepped default');
  const count=p.steps?Math.min(points,p.steps+1):points;
  const values=Array.from({length:count},(_,i)=>p.steps?Math.round(i*p.steps/(count-1))/p.steps:i/(count-1));
  const unique=[...new Set([...values,p.defaultNormalized])].sort((a,b)=>a-b);
  for(const normalized of unique)for(let repeat=0;repeat<repeats;repeat++){
   if(entries.length>=MAX_CAPTURES)throw Error('Sweep capture cap exceeded');
   entries.push({parameterId:p.id,normalized,repeat,reset:true,warmupFrames:frames,captureFrames:frames});
  }
 }
 return {version:1,kind:'owned-fixture-sweep-plan',sampleRate,blockSize,defaults:parameters.filter(p=>!p.readOnly&&!p.hidden).map(p=>({id:p.id,normalized:p.defaultNormalized})),entries,skipped,limitations:['Plan only; reset, warm-up, scheduling and authorization must be enforced by the future trusted executor.']};
}
module.exports={planOwnedSweeps};
