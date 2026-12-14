'use strict';
const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {parseResult}=require('./supervisor.cjs');
const [helper,fixture,worker]=process.argv.slice(2);
function run(exe,args,timeout=15000){
 const r=spawnSync(helper,[exe,...args],{encoding:'utf8',timeout,maxBuffer:65536,shell:false,windowsHide:true});
 assert.equal(r.error,undefined);assert.equal(r.signal,null);assert.notEqual(r.status,125,'job setup failed');return r;
}
assert.equal(run(fixture,['noop']).status,0);
assert.equal(run(fixture,['child']).status,0,'second process must be rejected');
assert.equal(run(fixture,['memory']).status,0,'256 MiB commit must exceed 128 MiB process cap');
assert.notEqual(run(fixture,['cpu']).status,0,'CPU-bound fixture must be terminated');
const q={sampleRate:48000,blockSize:256,gainDb:-6,mode:'tone'},r=run(worker,['48000','256','-6','tone']);
assert.equal(r.status,0);const m=parseResult(r.stdout,q);assert.ok(Math.abs(m.outputRmsDb[0]-m.inputRmsDb[0]+6)<.0001);
console.log('Windows owned reference resource gate: active process, memory, CPU and valid trusted measurement.');
