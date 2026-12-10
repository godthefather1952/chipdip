'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {registry,normalize,parameterIds,parameterTotal}=require('../packages/project-engine/module-registry.cjs');
const {plan,header}=require('../packages/export-engine/clap.cjs');
const {vstPlan}=require('../packages/export-engine/vst3.cjs'),{auPlan}=require('../packages/export-engine/auv2.cjs');
const {layoutPlan}=require('../packages/export-engine/layout.cjs');
const keys=['value','mix',...[125,250,500,1000,2000,4000,8000].map(f=>'graphic_band_'+f)];
const fixture={version:2,name:'Graphic EQ',toneHz:440,inputDb:-18,modules:[{id:'graphic-fixture',kind:'graphic_eq',parameters:{value:6,mix:.65,graphic_band_125:-5,graphic_band_250:4,graphic_band_500:-3,graphic_band_1000:2,graphic_band_2000:-7,graphic_band_4000:8,graphic_band_8000:-9}}]};
test('D05 eight independent gain controls, stable export IDs and nine bound native controls',()=>{
 assert.deepEqual(Object.keys(registry.graphic_eq.parameters),keys);
 for(const key of keys.filter(k=>k!=='mix')){const spec=registry.graphic_eq.parameters[key];assert.deepEqual([spec.min,spec.max,spec.default,spec.step,spec.smoothingMs],[-12,12,0,.1,5]);}
 const p=normalize(fixture);assert.deepEqual(p.modules[0].parameters,fixture.modules[0].parameters);
 const id='com.chipdip.graphiceq.test',plans=[plan(p,id),vstPlan(p,id),auPlan(p,id,'ChDp','Q002')];
 for(const [i,x] of plans.entries()){
  assert.equal(x.params.length,9);assert.deepEqual(x.params.map(q=>q.key),keys);
  const format=['clap','vst3','auv2'][i];const ids=parameterIds(p,format);
  assert.equal(new Set(ids.map(q=>q.id)).size,9);
  for(const q of x.params){assert.equal(q.id,ids.find(k=>k.key===q.key).id);assert.equal(q.defaultValue,p.modules[0].parameters[q.key]);if(q.key!=='mix')assert.equal(q.unit,'dB');}
  const controls=layoutPlan(x).controls;assert.deepEqual(controls.map(c=>c.key),keys);assert.equal(new Set(controls.map(c=>c.paramId)).size,9);
  assert.match(header(x),/extendedState=true/);assert(!header(x).includes('undefined'));
 }
 for(const key of keys.filter(k=>k!=='mix'))for(const bad of [-12.01,12.01,NaN,Infinity]){const next=structuredClone(fixture);next.modules[0].parameters[key]=bad;assert.throws(()=>normalize(next));}
 const n=normalize({...fixture,modules:[{id:'zero',kind:'graphic_eq',parameters:{value:0}}]});assert.equal(n.modules[0].parameters.graphic_band_8000,0);
 const make=n=>({...fixture,modules:Array.from({length:n},(_,i)=>({...fixture.modules[0],id:'graphic-'+i}))});assert.equal(parameterTotal(normalize(make(10)).modules),90);assert.throws(()=>normalize(make(11)),/maximum 96/);
});
