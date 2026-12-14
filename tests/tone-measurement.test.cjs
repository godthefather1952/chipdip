'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {toneMetrics,transferAtTone}=require('../packages/project-engine/tone-measurement.cjs');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' vs '+b);
test('known coherent gain and harmonics measured independently',()=>{
 const rate=48000,frames=4800,fundamentalHz=1000,options={rate,frames,fundamentalHz};
 const dry=Float64Array.from({length:frames},(_,i)=>.2*Math.sin(2*Math.PI*i/48));
 const wet=Float64Array.from({length:frames},(_,i)=>.1*Math.sin(2*Math.PI*i/48)+.02*Math.cos(6*Math.PI*i/48)+.01);
 const r=transferAtTone(dry,wet,options);near(r.gainDb,20*Math.log10(.5));near(r.wet.thd,.2);near(r.wet.dc,.01);near(r.wet.amplitudes[2],.02);near(r.dry.thd,0);
});
test('silent, incoherent and invalid data fail clearly',()=>{
 const p=new Float32Array(4800),o={rate:48000,frames:4800,fundamentalHz:1000};assert.equal(toneMetrics(p,o).thd,null);assert.equal(transferAtTone(p,p,o).gainDb,null);
 assert.throws(()=>toneMetrics(p,{...o,fundamentalHz:1001}),/integer/);assert.throws(()=>toneMetrics(p,{...o,fundamentalHz:6000}));p[0]=NaN;assert.throws(()=>toneMetrics(p,o),/PCM/);
});
