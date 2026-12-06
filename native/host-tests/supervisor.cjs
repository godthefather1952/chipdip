'use strict';
// Build/test-only process supervisor. No renderer or imported plugin paths.
const {spawnSync}=require('node:child_process');
const path=require('node:path');
class WorkerError extends Error{
 constructor(code){super(code);this.name='WorkerError';this.code=code;}
}
function fail(code){throw new WorkerError(code);}
function check(ok,code='INVALID_RESULT'){if(!ok)fail(code);}
function record(x,keys,code='INVALID_RESULT'){
 check(x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k)),code);
}
function number(x,min,max){check(typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max);}
function same(x,y){check(x===y);}
function childEnvironment(){
 // Do not pass parent credentials, NODE_OPTIONS, PATH or dynamic loader overrides.
 const env={LANG:'C',LC_ALL:'C'};
 if(process.platform==='win32')for(const key of ['SystemRoot','WINDIR'])if(process.env[key])env[key]=process.env[key];
 return env;
}
function runBounded(executable,args,{timeoutMs=5000,maxOutputBytes=65536}={}){
 check(typeof executable==='string'&&path.isAbsolute(executable)&&!executable.includes('\0'),'INVALID_EXECUTABLE');
 check(Array.isArray(args)&&args.length<=16&&args.every(x=>typeof x==='string'&&x.length<=8192&&!x.includes('\0')),'INVALID_REQUEST');
 check(Number.isInteger(timeoutMs)&&timeoutMs>=100&&timeoutMs<=10000&&Number.isInteger(maxOutputBytes)&&maxOutputBytes>=1024&&maxOutputBytes<=65536,'INVALID_LIMIT');
 let result;
 try{
  result=spawnSync(executable,args,{encoding:'utf8',shell:false,windowsHide:true,cwd:path.dirname(executable),env:childEnvironment(),timeout:timeoutMs,maxBuffer:maxOutputBytes,killSignal:'SIGKILL',stdio:['ignore','pipe','pipe']});
 }catch{fail('WORKER_SPAWN');}
 if(result.error){
  if(result.error.code==='ETIMEDOUT')fail('WORKER_TIMEOUT');
  if(result.error.code==='ENOBUFS')fail('WORKER_OUTPUT_LIMIT');
  fail('WORKER_SPAWN');
 }
 if(result.signal)fail('WORKER_SIGNAL');
 if(result.status!==0)fail('WORKER_EXIT');
 check(typeof result.stdout==='string'&&typeof result.stderr==='string','INVALID_RESULT');
 if(Buffer.byteLength(result.stdout)+Buffer.byteLength(result.stderr)>maxOutputBytes)fail('WORKER_OUTPUT_LIMIT');
 // Deliberately never propagate raw worker stderr or exception text.
 return result.stdout;
}
function validateRequest(q){
 record(q,['sampleRate','blockSize','gainDb','mode'],'INVALID_REQUEST');
 check([44100,48000,96000].includes(q.sampleRate)&&Number.isInteger(q.blockSize)&&q.blockSize>=16&&q.blockSize<=1024&&Number.isInteger(q.gainDb)&&q.gainDb>=-24&&q.gainDb<=12&&['tone','silence','profile'].includes(q.mode)&&(q.mode!=='profile'||q.sampleRate===48000),'INVALID_REQUEST');
 return q;
}
const frequencies=[20,40,80,120,200,320,500,800,1000,1600,2500,4000,6000,8000,10000,12000,16000,18000];
const levels=[-60,-48,-36,-30,-24,-18,-12,-6];
function array(x,n){check(Array.isArray(x)&&x.length===n);}
function validateResult(m,q){
 validateRequest(q);
 const keys=['protocol','source','pluginId','sampleRate','frames','blockSize','channels','mode','parameter','inputRmsDb','outputRmsDb'];
 if(q.mode==='profile')keys.push('analysis');
 record(m,keys);
 same(m.protocol,q.mode==='profile'?'trusted-clap-profile-v1':'trusted-clap-tone-v1');
 same(m.source,'repository-fixture');same(m.pluginId,'com.chipdip.test.gain');
 same(m.sampleRate,q.sampleRate);same(m.frames,q.sampleRate);same(m.blockSize,q.blockSize);same(m.channels,2);same(m.mode,q.mode);
 const p=m.parameter;record(p,['id','name','min','max','default','before','after']);
 same(p.id,1);same(p.name,'Gain (dB)');same(p.min,-24);same(p.max,12);same(p.default,0);same(p.before,0);same(p.after,q.gainDb);
 for(const x of [m.inputRmsDb,m.outputRmsDb]){array(x,2);for(const n of x)number(n,-240,60);}
 if(q.mode==='profile'){
  const a=m.analysis;record(a,['protocol','sampleRate','settleFrames','measurementFrames','inputPeakDb','frequencyResponse','harmonicProbeHz','thdThrough8Percent','harmonics','levelResponse']);
  same(a.protocol,'trusted-clap-steady-tone-v1');same(a.sampleRate,48000);same(a.settleFrames,12000);same(a.measurementFrames,12000);same(a.inputPeakDb,-18);same(a.harmonicProbeHz,1000);
  number(a.thdThrough8Percent,0,1e6);
  array(a.frequencyResponse,frequencies.length);
  a.frequencyResponse.forEach((x,i)=>{record(x,['hz','fundamentalGainDb','phaseDeg']);same(x.hz,frequencies[i]);number(x.fundamentalGainDb,-240,120);number(x.phaseDeg,-180,180);});
  array(a.harmonics,8);
  a.harmonics.forEach((x,i)=>{record(x,['order','relativeDb']);same(x.order,i+1);number(x.relativeDb,-240,240);});
  array(a.levelResponse,levels.length);
  a.levelResponse.forEach((x,i)=>{record(x,['inputPeakDb','outputRmsDb']);same(x.inputPeakDb,levels[i]);number(x.outputRmsDb,-240,60);});
 }
 return m;
}
function parseResult(stdout,q){
 let m;try{m=JSON.parse(stdout);}catch{fail('INVALID_JSON');}
 return validateResult(m,q);
}
function runTrustedMeasurement(worker,q){
 validateRequest(q);
 return parseResult(runBounded(worker,[q.sampleRate,q.blockSize,q.gainDb,q.mode].map(String)),q);
}
module.exports={WorkerError,runBounded,validateRequest,validateResult,parseResult,runTrustedMeasurement};
