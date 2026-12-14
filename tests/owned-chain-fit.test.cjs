'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fitOwnedGainLowpass}=require('../packages/plugin-intelligence/owned-chain-fit.cjs');
function data(seed,hz=2400,gain=.6){let state=seed,y=0;const input=Float64Array.from({length:4096},()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return (state/2**32-.5)*.5;});
 const reference=Float64Array.from(input,x=>{y+=-Math.expm1(-2*Math.PI*hz/48000)*(x-y);return y*gain;});return {input,reference};}
test('AG recovers owned gain+lowpass on independent audio, exceeds gain-only and dry',()=>{
 const training=data(7),heldOut=data(19),r=fitOwnedGainLowpass({training,heldOut,sampleRate:48000});
 assert.deepEqual(r.project.modules.map(m=>m.kind),['lowpass','gain']);assert.ok(Math.abs(r.project.modules[0].parameters.value-2400)<=2);
 assert.ok(r.heldOut.relativeL2<.002);assert.ok(r.heldOut.relativeL2<r.heldOut.gainOnlyRelativeL2);assert.ok(r.heldOut.relativeL2<r.heldOut.dryRelativeL2);
 assert.throws(()=>fitOwnedGainLowpass({training,heldOut:training,sampleRate:48000}),/Duplicate/);
});
test('AG rejects invalid and clipped reference before fitting',()=>{const training=data(7),heldOut=data(19);heldOut.reference[0]=1;assert.throws(()=>fitOwnedGainLowpass({training,heldOut,sampleRate:48000}),/sample/);});
