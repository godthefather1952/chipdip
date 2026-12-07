'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {migrateV1,toLegacyV1,validateV2}=require('../packages/project-engine/migration-v2.cjs');
const {plan}=require('../packages/export-engine/clap.cjs'),{vstPlan}=require('../packages/export-engine/vst3.cjs'),{auPlan}=require('../packages/export-engine/auv2.cjs');
const g=require('./fixtures/bc09/legacy-project.json');
test('frozen v1 -> v2 golden and lossless projection',()=>{
 assert.deepEqual(migrateV1(g.v1),g.v2);assert.deepEqual(validateV2(g.v2),g.v2);assert.deepEqual(toLegacyV1(g.v2),g.v1);
});
test('legacy numeric parameter IDs frozen across formats and reorder',()=>{
 for(const p of [g.v1,toLegacyV1(g.v2),{...g.v1,modules:[...g.v1.modules].reverse()}]){
  for(const [format,fn] of [['clap',plan],['standalone',plan],['vst3',vstPlan],['auv2',(p,id)=>auPlan(p,id,'ChDp','A001')]]){
   const params=fn(p,g.identity).params;
   assert.equal(params.length,11);
   for(const x of params){const expected=g.ids.find(y=>y.moduleId===x.moduleId);assert.equal(x.id,expected[format]);}
  }
 }
});
test('v2 compatibility bridge fails closed for unknown fields, parameters, kinds and invalid numbers',()=>{
 for(const mutate of [p=>p.modules[0].parameters.code='arbitrary',p=>p.modules[0].parameters.value=NaN,p=>p.modules[0].parameters.value=13,p=>p.modules[0].kind='unknown',p=>p.modules[0].id=p.modules[1].id,p=>p.modules[0].path='/tmp/code',p=>p.version=3,p=>p.extra=true,p=>delete p.modules[0].parameters.value]){
  const p=structuredClone(g.v2);mutate(p);assert.throws(()=>validateV2(p));
 }
});
