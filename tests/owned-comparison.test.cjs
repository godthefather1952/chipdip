'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {scoreOwnedComparison}=require('../packages/plugin-intelligence/owned-comparison.cjs');
const wave=()=>Float64Array.from({length:257},(_,i)=>.3*Math.sin(i*.21));
const delayed=(a,l,g=1)=>{const y=new Float64Array(a.length+l);y.set(a.map(v=>v*g),l);return y;};
test('exact gain fit with unequal declared latency beats dry and preserves raw arrays',()=>{
 const dry=wave(),reference=delayed(dry,48,.5),candidate=delayed(dry,17,.5),before=[dry.slice(),reference.slice(),candidate.slice()];
 const r=scoreOwnedComparison({dry,reference,candidate,referenceLatency:48,candidateLatency:17});
 assert.equal(r.candidateRelativeL2,0);assert.equal(r.candidateEnvelopeError,0);assert.equal(r.candidateLevelDeltaDb,0);assert.equal(r.baselineRelativeL2,1);assert.ok(Math.abs(r.baselineEnvelopeError-1)<=4*Number.EPSILON);
 assert.deepEqual([dry,reference,candidate],before);
});
test('wrong polarity has matching envelope but fails sample accuracy',()=>{
 const dry=wave(),reference=delayed(dry,0,.5),candidate=delayed(dry,0,-.5);
 const r=scoreOwnedComparison({dry,reference,candidate});assert.equal(r.candidateEnvelopeError,0);assert.equal(r.candidateRelativeL2,2);
});
test('silence, clipped and nonfinite samples and incorrect latency fail closed',()=>{
 const dry=wave(),reference=delayed(dry,0,.5),candidate=reference.slice(),args={dry,reference,candidate};
 assert.throws(()=>scoreOwnedComparison({...args,referenceLatency:1}),/latency/);
 assert.throws(()=>scoreOwnedComparison({...args,window:0}),/bounds/);
 assert.throws(()=>scoreOwnedComparison({...args,reference:new Float64Array(dry.length)}),/Silent/);
 for(const value of [NaN,Infinity,1,-1]){const bad=candidate.slice();bad[0]=value;assert.throws(()=>scoreOwnedComparison({...args,candidate:bad}),/sample/);}
 const r=scoreOwnedComparison({...args,candidate:new Float64Array(dry.length)});assert.equal(r.candidateLevelDeltaDb,null);assert.equal(r.candidateRelativeL2,1);
});
