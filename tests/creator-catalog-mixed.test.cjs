'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {registry,normalize,parameterIds}=require('../packages/project-engine/module-registry.cjs');
const {plan,header}=require('../packages/export-engine/clap.cjs');
const {vstPlan}=require('../packages/export-engine/vst3.cjs');
const {registry:expected}=require('../docs/creator-catalog-expected.json');
const kinds=['delay','feedback_delay','ping_pong_delay','rotary_speaker','transient_shaper','upward_compressor','plate_reverb','room_reverb','hall_reverb'];
const project=(kinds)=>normalize({version:2,name:'Combined catalog',toneHz:440,inputDb:-18,modules:kinds.map((kind,i)=>({id:'stage-'+i,kind,parameters:Object.fromEntries(Object.entries(registry[kind].parameters).map(([k,v])=>[k,v.default]))}))});
test('integrated catalog kinds retain exact approved parameter contracts',()=>{
 for(const [k,v] of Object.entries(registry))assert.deepEqual(v,expected[k],k);
 for(const k of kinds)assert.ok(Object.hasOwn(registry,k),k);
 assert.deepEqual(Object.keys(registry.delay.parameters),['value','mix']);
 assert.deepEqual(Object.keys(registry.feedback_delay.parameters),['value','mix','feedback']);
});
test('mixed feedback, damping and dynamics retain independent native slots and export IDs',()=>{
 const p=project(kinds),id='com.chipdip.catalog.mixed';
 for(const [format,fn] of [['clap',plan],['vst3',vstPlan]]){
  const q=fn(p,id),h=header(q),ids=parameterIds(p,format);
  assert.equal(new Set(q.params.map(x=>x.id)).size,q.params.length);
  assert.ok(q.params.every(x=>ids.some(y=>y.id===x.id&&y.moduleId===x.moduleId&&y.key===x.key)));
  assert.match(h,/hasFeedback=true/);assert.match(h,/hasDynamics=true/);
  assert.match(h,/,17,0\.25,false\}/);assert.match(h,/,18,0\.35,false\}/);
  const old=project(['delay']);assert.deepEqual(fn(old,id).params.map(x=>x.id),q.params.filter(x=>x.moduleId==='stage-0').map(x=>x.id));
 }
});
