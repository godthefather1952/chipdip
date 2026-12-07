'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {registry,normalize,parameterIds}=require('../packages/project-engine/module-registry.cjs');
const {validate,kinds}=require('../packages/project-engine/project.cjs');
const {plan}=require('../packages/export-engine/clap.cjs'),{vstPlan}=require('../packages/export-engine/vst3.cjs'),{auPlan}=require('../packages/export-engine/auv2.cjs');
const {distortionKinds,distortionTransfer}=require('./bc09-batch1-vectors.cjs');
const expected={
 soft_clipper:[-24,0,-6],hard_clipper:[-24,0,-6],overdrive:[0,36,12],tube_saturation:[0,24,6],
 tape_saturation:[0,24,6],waveshaper:[0,.95,.5],bitcrusher:[1,16,8],sample_rate_reducer:[100,48000,8000]
};
test('BC09-03 registers exactly eight value/mix distortion modules after the 30 accepted kinds',()=>{
 const names=Object.keys(registry);
 assert.equal(names.length,38);assert.deepEqual(names.slice(30),distortionKinds);assert.deepEqual(Object.keys(expected),distortionKinds);
 assert.equal(Object.keys(kinds).length,11,'legacy V1 schema stays frozen');
 assert(names.includes('saturation'),'legacy saturation retained');assert.equal(registry.saturation.parameters.value.max,8);
 for(const kind of distortionKinds){
  const p=registry[kind].parameters,[min,max,def]=expected[kind];
  assert.deepEqual(Object.keys(p),['value','mix'],kind+' exposes value and mix only');
  assert.deepEqual([p.value.min,p.value.max,p.value.default],[min,max,def]);assert.deepEqual([p.mix.min,p.mix.max,p.mix.default],[0,1,1]);
  assert.equal(p.value.smoothingMs,5);assert.equal(p.mix.smoothingMs,5);
 }
});
test('BC09-03 native registry header matches the JSON descriptors',()=>{
 const header=fs.readFileSync(path.join(__dirname,'../native/src/module_registry.hpp'),'utf8');
 assert.match(header,/std::array<ModuleSpec,38> registry/);
 for(const kind of distortionKinds){const [min,max,def]=expected[kind];assert(header.includes(`{"${kind}",{${min},${max},${def},5},{0,1,1,5}}`),kind+' header entry');}
});
test('BC09-03 export contracts, stable IDs, V1 rejection and bounds',()=>{
 const seen=new Set();
 for(const kind of distortionKinds){
  const base={name:'BC09-03 '+kind,toneHz:440,inputDb:-18},value=expected[kind][2];
  const p={...base,version:2,modules:[{id:'batch3-'+kind,kind,parameters:{value,mix:.5}}]};
  const n=normalize(p);assert.equal(n.modules[0].parameters.value,value);assert.equal(n.modules[0].parameters.mix,.5);
  assert.throws(()=>validate({...base,version:1,modules:[{id:'new',kind,value}]}),undefined,kind+' must not export through V1');
  for(const bad of [expected[kind][0]-1,expected[kind][1]+1,NaN])assert.throws(()=>normalize({...p,modules:[{...p.modules[0],parameters:{value:bad,mix:.5}}]}));
  assert.throws(()=>normalize({...p,modules:[{...p.modules[0],parameters:{value,mix:1.5}}]}));
  const ids=parameterIds(p,'clap');assert.equal(ids.length,2);assert.deepEqual(parameterIds(p,'clap'),ids,'IDs are deterministic');
  for(const x of ids){assert(!seen.has(x.id),'unique parameter ID');seen.add(x.id);}
  const plans=[plan(p,'com.chipdip.batch3.test'),vstPlan(p,'com.chipdip.batch3.test'),auPlan(p,'com.chipdip.batch3.test','ChDp','B031')];
  for(const x of plans){assert.equal(x.params.length,2);assert.equal(x.params[0].defaultValue,value);assert.equal(x.params[1].defaultValue,.5);}
  assert.equal(plans[0].params[0].id,ids.find(x=>x.key==='value').id);
 }
});
test('BC09-03 reference transfer properties (oracle sanity)',()=>{
 for(const kind of distortionKinds.filter(k=>k!=='sample_rate_reducer')){
  const v=expected[kind][2];assert.equal(distortionTransfer(kind,v,0),0,kind+' silence');
  for(const x of [.1,.5,1,1.4])assert(Number.isFinite(distortionTransfer(kind,v,x)));
 }
 const c=10**(-6/20);assert.equal(distortionTransfer('hard_clipper',-6,1),c);assert(Math.abs(distortionTransfer('soft_clipper',-6,10))<=c);
 assert.notEqual(distortionTransfer('overdrive',12,.5),-distortionTransfer('overdrive',12,-.5));
 assert.equal(distortionTransfer('bitcrusher',8,.3),Math.round(.3/2**-7)*2**-7);
});
