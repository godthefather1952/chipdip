'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {planOwnedSweeps}=require('../packages/plugin-intelligence/owned-sweeps.cjs');
const {profileOwnedTone}=require('../packages/plugin-intelligence/owned-tone-profile.cjs');
const p=(id,steps=0,defaultNormalized=.5,readOnly=false,hidden=false)=>({id,steps,defaultNormalized,readOnly,hidden});
test('AE deterministic independent continuous and stepped sweeps preserve IDs and defaults',()=>{
 const args={parameters:[p('gain'),p('mode',4),p('meter',0,.5,true),p('internal',0,.5,false,true)],points:5,repeats:2};
 const r=planOwnedSweeps(args);assert.deepEqual(r,planOwnedSweeps(args));assert.equal(r.entries.length,20);
 assert.deepEqual(r.entries.filter(x=>x.parameterId==='mode'&&x.repeat===0).map(x=>x.normalized),[0,.25,.5,.75,1]);assert.deepEqual(r.skipped.map(x=>x.reason),['read-only','hidden']);assert.ok(r.entries.every(x=>x.reset&&x.warmupFrames===8192));
});
test('AE rejects duplicate IDs, off-grid defaults and excessive capture count',()=>{
 assert.throws(()=>planOwnedSweeps({parameters:[p('a'),p('a')]}),/metadata/);
 assert.throws(()=>planOwnedSweeps({parameters:[p('a',4,.3)]}),/default/);
 assert.throws(()=>planOwnedSweeps({parameters:Array.from({length:128},(_,i)=>p('p'+i)),points:33,repeats:5}),/cap/);
});
test('AF coherent analytic gain and second-harmonic oracle',()=>{
 for(const sampleRate of [44100,48000,96000,192000]){
  const n=1024,fundamentalHz=sampleRate*8/n,input=Float64Array.from({length:n},(_,i)=>.2*Math.sin(2*Math.PI*8*i/n));
  const output=Float64Array.from(input,(x,i)=>x*.5+.01*Math.sin(2*Math.PI*16*i/n));
  const r=profileOwnedTone({input,output,sampleRate,fundamentalHz});
  assert.ok(Math.abs(r.fundamentalGainDb-20*Math.log10(.5))<1e-10);assert.ok(Math.abs(r.thdRatio-.1)<1e-10);assert.ok(r.inputThdRatio<1e-10);
  assert.equal(r.captureSha256,profileOwnedTone({input,output,sampleRate,fundamentalHz}).captureSha256);
  assert.throws(()=>profileOwnedTone({input,output,sampleRate,fundamentalHz:fundamentalHz+1}),/Coherent/);
  const bad=output.slice();bad[0]=1;assert.throws(()=>profileOwnedTone({input,output:bad,sampleRate,fundamentalHz}),/clipped/);
 }
});
