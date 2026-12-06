'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const {runBounded,validateRequest,parseResult,validateResult}=require('../native/host-tests/supervisor.cjs');
const q={sampleRate:48000,blockSize:256,gainDb:-6,mode:'tone'};
function valid(){
 return {protocol:'trusted-clap-tone-v1',source:'repository-fixture',pluginId:'com.chipdip.test.gain',sampleRate:48000,frames:48000,blockSize:256,channels:2,mode:'tone',parameter:{id:1,name:'Gain (dB)',min:-24,max:12,default:0,before:0,after:-6},inputRmsDb:[-23,-29],outputRmsDb:[-29,-35]};
}
const error=code=>e=>e.code===code&&e.message===code;
const node=(source,options)=>runBounded(process.execPath,['-e',source],options);
test('rejects arbitrary path, invalid rate, buffer, gain and profile mode before launching',()=>{
 for(const patch of [{path:'foreign.clap'},{sampleRate:0},{blockSize:0},{gainDb:99},{mode:'external'},{mode:'profile',sampleRate:44100}])assert.throws(()=>validateRequest({...q,...patch}),error('INVALID_REQUEST'));
 assert.throws(()=>runBounded('relative-worker',[]),error('INVALID_EXECUTABLE'));
});
test('rejects malformed, mismatched, nonfinite and additional worker fields',()=>{
 assert.deepEqual(parseResult(JSON.stringify(valid()),q),valid());
 assert.throws(()=>parseResult('{bad',q),error('INVALID_JSON'));
 for(const patch of [{source:'untrusted'},{pluginId:'wrong'},{sampleRate:96000},{frames:0},{blockSize:512},{channels:1},{mode:'silence'},{inputRmsDb:[Infinity,0]},{outputRmsDb:[0]},{extra:'private path'}])assert.throws(()=>validateResult({...valid(),...patch},q),error('INVALID_RESULT'));
 const p=valid();p.parameter.after=0;assert.throws(()=>validateResult(p,q),error('INVALID_RESULT'));
});
test('profile schema rejects truncated arrays and incorrect measurement metadata',()=>{
 const request={...q,mode:'profile'};
 const m={...valid(),mode:'profile',protocol:'trusted-clap-profile-v1',analysis:{protocol:'trusted-clap-steady-tone-v1',sampleRate:48000,settleFrames:12000,measurementFrames:12000,inputPeakDb:-18,frequencyResponse:[20,40,80,120,200,320,500,800,1000,1600,2500,4000,6000,8000,10000,12000,16000,18000].map(hz=>({hz,fundamentalGainDb:-6,phaseDeg:0})),harmonicProbeHz:1000,thdThrough8Percent:0,harmonics:Array.from({length:8},(_,i)=>({order:i+1,relativeDb:i?-180:0})),levelResponse:[-60,-48,-36,-30,-24,-18,-12,-6].map(inputPeakDb=>({inputPeakDb,outputRmsDb:inputPeakDb-9}))}};
 assert.deepEqual(validateResult(m,request),m);
 for(const patch of [{frequencyResponse:[]},{harmonics:[]},{levelResponse:[]},{sampleRate:44100},{thdThrough8Percent:NaN},{protocol:'wrong'}])assert.throws(()=>validateResult({...m,analysis:{...m.analysis,...patch}},request),error('INVALID_RESULT'));
 const bad=structuredClone(m);bad.analysis.frequencyResponse[0].hz=21;assert.throws(()=>validateResult(bad,request),error('INVALID_RESULT'));
});
test('child cannot inherit an arbitrary parent environment value',()=>{
 const key='CHIPDIP_SUPERVISOR_TEST_PRIVATE',before=process.env[key];process.env[key]='not-for-worker';
 try{assert.equal(node("process.stdout.write(String(process.env.CHIPDIP_SUPERVISOR_TEST_PRIVATE))"),'undefined');}
 finally{if(before===undefined)delete process.env[key];else process.env[key]=before;}
});
test('worker exit, spawn failure, timeout and output overflow do not prevent a later request',()=>{
 assert.throws(()=>node("process.stderr.write('private diagnostic');process.exit(7)"),error('WORKER_EXIT'));
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chipdip-supervisor-'));
 try{assert.throws(()=>runBounded(path.join(dir,'not-a-worker'),[]),error('WORKER_SPAWN'));}
 finally{fs.rmSync(dir,{recursive:true,force:true});}
 assert.throws(()=>node('setInterval(()=>{},1000)',{timeoutMs:250}),error('WORKER_TIMEOUT'));
 for(const stream of ['stdout','stderr'])assert.throws(()=>node("process."+stream+".write('x'.repeat(200000))",{maxOutputBytes:1024}),error('WORKER_OUTPUT_LIMIT'));
 assert.equal(node("process.stdout.write('recovered')"),'recovered');
});
test('signal termination is contained',{skip:process.platform==='win32'},()=>{
 assert.throws(()=>node("process.kill(process.pid,'SIGKILL')"),error('WORKER_SIGNAL'));
 assert.equal(node("process.stdout.write('recovered')"),'recovered');
});
