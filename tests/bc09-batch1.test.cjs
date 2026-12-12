'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {registry,normalize,parameterIds}=require('../packages/project-engine/module-registry.cjs');
const {validate,kinds}=require('../packages/project-engine/project.cjs');
const {plan}=require('../packages/export-engine/clap.cjs'),{vstPlan}=require('../packages/export-engine/vst3.cjs'),{auPlan}=require('../packages/export-engine/auv2.cjs');
const names=['dc_blocker','stereo_width','stereo_balance','low_shelf','high_shelf','parametric_bell','notch','bandpass','allpass'];
test('batch one has 20 registered modules but legacy schema is frozen at 11',()=>{
 assert.equal(Object.keys(registry).length,51);assert.equal(Object.keys(registry).slice(0,20).length,20);assert.equal(Object.keys(kinds).length,11);
 for(const kind of names){
  const base={name:'BC09 '+kind,toneHz:440,inputDb:-18},value=registry[kind].parameters.value.default;
  const p={...base,version:2,modules:[{id:'batch1-'+kind,kind,parameters:{value,mix:.25}}]};
  const normalized=normalize(p);assert.equal(normalized.modules[0].parameters.value,value);assert.equal(normalized.modules[0].parameters.mix,.25);assert.throws(()=>validate({...base,version:1,modules:[{id:'new',kind,value}]}));
  const ids=parameterIds(p,'clap');
  const plans=[plan(p,'com.chipdip.batch1.test'),vstPlan(p,'com.chipdip.batch1.test'),auPlan(p,'com.chipdip.batch1.test','ChDp','B001')];
  for(const x of plans){assert.equal(x.params.length,Object.keys(registry[kind].parameters).length);assert.equal(x.params[0].defaultValue,value);assert.equal(x.params[1].defaultValue,.25);}
  assert.equal(plans[0].params[0].id,ids.find(x=>x.key==='value').id);
  assert.throws(()=>normalize({...p,modules:[{...p.modules[0],parameters:{value:registry[kind].parameters.value.max+1,mix:.25}}]}));
 }
});
