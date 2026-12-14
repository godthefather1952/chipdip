'use strict';
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {runTrustedMeasurement}=require('./supervisor.cjs');
const worker=process.argv[2];
assert.ok(worker,'worker required');
function run(args){return spawnSync(worker,args.map(String),{encoding:'utf8',timeout:5000,maxBuffer:65536,windowsHide:true,shell:false});}
function measure(rate,block,gain,mode='tone'){
 const m=runTrustedMeasurement(worker,{sampleRate:rate,blockSize:block,gainDb:gain,mode});
 assert.equal(m.protocol,'trusted-clap-tone-v1');assert.equal(m.source,'repository-fixture');
 assert.equal(m.pluginId,'com.chipdip.test.gain');assert.equal(m.sampleRate,rate);assert.equal(m.frames,rate);
 assert.equal(m.blockSize,block);assert.equal(m.channels,2);assert.equal(m.mode,mode);
 assert.deepEqual(m.parameter,{id:1,name:'Gain (dB)',min:-24,max:12,default:0,before:0,after:gain});
 assert.equal(m.inputRmsDb.length,2);assert.equal(m.outputRmsDb.length,2);
 if(mode==='tone'){
  for(let c=0;c<2;c++)assert.ok(Math.abs(m.outputRmsDb[c]-m.inputRmsDb[c]-gain)<0.0001,'measured gain');
  assert.ok(Math.abs(m.inputRmsDb[0]-m.inputRmsDb[1]-6.020599913)<0.0001,'independent channels');
  assert.ok(Math.abs(m.outputRmsDb[0]-m.outputRmsDb[1]-6.020599913)<0.0001,'stereo output');
 }else assert.deepEqual(m.outputRmsDb,[-240,-240]);
 return m;
}
const baseline=measure(48000,256,-6);
assert.deepEqual(measure(48000,256,-6),baseline,'repeatable independent process');
measure(44100,64,0);measure(96000,1024,12);measure(48000,127,-24);measure(48000,256,12,'silence');
for(const args of [[48000,0,0,'tone'],[48000,256,99,'tone'],['NaN',256,0,'tone'],[48000,256,0,'external.clap'],['/tmp/arbitrary.clap'],[48000,256,0,'tone','external.clap']]){
 const r=run(args);assert.equal(r.error,undefined);assert.notEqual(r.status,0,'invalid request rejected');
}
console.log('Trusted CLAP fixture: dynamic load, runtime parameters, stereo DSP, sample rates, block sizes, silence, deterministic process and request validation passed.');

function profile(gain,block){
 const m=runTrustedMeasurement(worker,{sampleRate:48000,blockSize:block,gainDb:gain,mode:'profile'}),a=m.analysis;
 assert.equal(m.protocol,'trusted-clap-profile-v1');assert.equal(m.source,'repository-fixture');
 assert.equal(m.parameter.after,gain);
 assert.equal(a.protocol,'trusted-clap-steady-tone-v1');assert.equal(a.sampleRate,48000);
 assert.equal(a.settleFrames,12000);assert.equal(a.measurementFrames,12000);assert.equal(a.inputPeakDb,-18);
 assert.deepEqual(a.frequencyResponse.map(p=>p.hz),[20,40,80,120,200,320,500,800,1000,1600,2500,4000,6000,8000,10000,12000,16000,18000]);
 for(const p of a.frequencyResponse){
  assert.ok(Math.abs(p.fundamentalGainDb-gain)<0.0001,'flat gain at '+p.hz);
  assert.ok(Math.abs(p.phaseDeg)<0.0001,'phase at '+p.hz);
 }
 assert.equal(a.harmonicProbeHz,1000);assert.ok(a.thdThrough8Percent<0.0001,'low THD');
 assert.deepEqual(a.harmonics.map(p=>p.order),[1,2,3,4,5,6,7,8]);
 assert.equal(a.harmonics[0].relativeDb,0);
 for(const p of a.harmonics.slice(1))assert.ok(p.relativeDb<-100,'harmonic floor');
 assert.deepEqual(a.levelResponse.map(p=>p.inputPeakDb),[-60,-48,-36,-30,-24,-18,-12,-6]);
 for(const p of a.levelResponse)assert.ok(Math.abs(p.outputRmsDb-(p.inputPeakDb+gain-3.0102999566))<0.0001,'level curve');
 return a;
}
const firstProfile=profile(-6,256);
assert.deepEqual(profile(-6,256),firstProfile,'deterministic profile');
profile(12,127);
const wrongRate=run([44100,256,0,'profile']);assert.equal(wrongRate.error,undefined);assert.notEqual(wrongRate.status,0);
console.log('Hosted CLAP profile: measured frequency, phase, harmonics, level curves and deterministic results passed.');

 // AE/AF: exercise existing fixed, repository-owned CLAP gain worker through planned sweeps.
 // No imported executable/path, external plugin or new host ABI is accepted.
const {planOwnedSweeps}=require('../../packages/plugin-intelligence/owned-sweeps.cjs');
const sweep=planOwnedSweeps({parameters:[{id:'1',steps:36,defaultNormalized:24/36,readOnly:false,hidden:false}],points:3,repeats:2,sampleRate:48000,blockSize:256,frames:48000});
assert.equal(sweep.entries.length,8);
const seen=new Map();
for(const entry of sweep.entries){
 const gain=Math.round(-24+36*entry.normalized);
 const m=measure(sweep.sampleRate,sweep.blockSize,gain);
 if(seen.has(gain))assert.deepEqual(m,seen.get(gain),'repeatable hosted sweep');else seen.set(gain,m);
}
assert.deepEqual([...seen.keys()],[-24,-6,0,12]);
console.log('AE/AF: deterministic planned gain sweep executed on trusted owned CLAP fixture.');
