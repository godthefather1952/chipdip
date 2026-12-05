'use strict';
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const worker=process.argv[2];
assert.ok(worker,'worker required');
function run(args){return spawnSync(worker,args.map(String),{encoding:'utf8',timeout:5000,maxBuffer:65536,windowsHide:true,shell:false});}
function measure(rate,block,gain,mode='tone'){
 const r=run([rate,block,gain,mode]);assert.equal(r.error,undefined);assert.equal(r.status,0,r.stderr);
 const m=JSON.parse(r.stdout);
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
