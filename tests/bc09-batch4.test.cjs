'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {registry,normalize,parameterIds}=require('../packages/project-engine/module-registry.cjs');
const {validate,kinds}=require('../packages/project-engine/project.cjs');
const {plan}=require('../packages/export-engine/clap.cjs'),{vstPlan}=require('../packages/export-engine/vst3.cjs'),{auPlan}=require('../packages/export-engine/auv2.cjs');
const {modulationKinds,modulationWet,distortionKinds}=require('./bc09-batch1-vectors.cjs');
const expected={
 vibrato:[.1,10,5],flanger:[.05,5,.3],phaser:[.05,5,.5],ring_modulator:[20,2000,440],
 auto_filter:[.05,10,1],harmonic_tremolo:[.1,10,3],auto_pan:[.1,10,1],stereo_tremolo:[.1,20,4]
};
test('BC09-04 registers eight value/mix modulation modules as kinds 39-46',()=>{
 const names=Object.keys(registry);
 assert.equal(names.length,59);assert.deepEqual(names.slice(30,38),distortionKinds);assert.deepEqual(names.slice(38,46),modulationKinds);assert.deepEqual(names.slice(54,58),['pan','mono','polarity_invert','mid_side']);assert.equal(names[58],'graphic_eq');assert.deepEqual(Object.keys(expected),modulationKinds);
 assert.equal(Object.keys(kinds).length,11,'legacy V1 schema stays frozen');
 assert(names.includes('tremolo')&&names.includes('chorus'),'legacy tremolo/chorus retained');
 for(const kind of modulationKinds){
  const p=registry[kind].parameters,[min,max,def]=expected[kind];
  assert.deepEqual(Object.keys(p),['value','mix'],kind+' exposes value and mix only');
  assert.deepEqual([p.value.min,p.value.max,p.value.default],[min,max,def]);assert.deepEqual([p.mix.min,p.mix.max,p.mix.default],[0,1,1]);
 }
});
test('BC09-04 native registry header matches the JSON descriptors',()=>{
 const header=fs.readFileSync(path.join(__dirname,'../native/src/module_registry.hpp'),'utf8');
 assert.match(header,/std::array<ModuleSpec,59> registry/);
 for(const kind of modulationKinds){const [min,max,def]=expected[kind];assert(header.includes(`{"${kind}",{${min},${max},${def},5},{0,1,1,5}}`),kind+' header entry');}
});
test('BC09-04 export contracts, stable IDs, V1 rejection and bounds',()=>{
 const seen=new Set();
 for(const kind of modulationKinds){
  const base={name:'BC09-04 '+kind,toneHz:440,inputDb:-18},value=expected[kind][2];
  const p={...base,version:2,modules:[{id:'batch4-'+kind,kind,parameters:{value,mix:.5}}]};
  const n=normalize(p);assert.equal(n.modules[0].parameters.value,value);assert.equal(n.modules[0].parameters.mix,.5);
  assert.throws(()=>validate({...base,version:1,modules:[{id:'new',kind,value}]}),undefined,kind+' must not export through V1');
  for(const bad of [expected[kind][0]/2,expected[kind][1]*2,NaN])assert.throws(()=>normalize({...p,modules:[{...p.modules[0],parameters:{value:bad,mix:.5}}]}));
  const ids=parameterIds(p,'clap');assert.equal(ids.length,2);assert.deepEqual(parameterIds(p,'clap'),ids);
  for(const x of ids){assert(!seen.has(x.id),'unique parameter ID');seen.add(x.id);}
  const plans=[plan(p,'com.chipdip.batch4.test'),vstPlan(p,'com.chipdip.batch4.test'),auPlan(p,'com.chipdip.batch4.test','ChDp','B047')];
  for(const x of plans){assert.equal(x.params.length,2);assert.equal(x.params[0].defaultValue,value);assert.equal(x.params[1].defaultValue,.5);}
 }
});
test('BC09-04 reference oracle sanity',()=>{
 const rate=48000,x=Float64Array.from({length:4800},(_,i)=>Math.sin(i*.05));
 for(const kind of modulationKinds){const y=modulationWet(kind,expected[kind][2],rate,new Float64Array(4800),0);assert(y.every(v=>v===0),kind+' silence');
  const z=modulationWet(kind,expected[kind][2],rate,x,0);assert(z.every(Number.isFinite),kind+' finite');}
 const l=modulationWet('auto_pan',3,rate,x,0),r=modulationWet('auto_pan',3,rate,x,1);for(let i=0;i<x.length;i++)assert(Math.abs(l[i]**2+r[i]**2-2*x[i]**2)<1e-12);
 const a=modulationWet('stereo_tremolo',3,rate,x,0),b=modulationWet('stereo_tremolo',3,rate,x,1);for(let i=0;i<x.length;i++)assert(Math.abs(a[i]+b[i]-1.5*x[i])<1e-12);
});
