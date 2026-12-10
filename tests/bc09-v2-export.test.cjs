'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {normalize}=require('../packages/project-engine/module-registry.cjs');
const {plan,exportSource}=require('../packages/export-engine/clap.cjs'),{vstPlan,exportVst3}=require('../packages/export-engine/vst3.cjs'),{auPlan,exportAuv2}=require('../packages/export-engine/auv2.cjs'),{exportSource:standalone}=require('../packages/export-engine/standalone.cjs'),{layoutPlan}=require('../packages/export-engine/layout.cjs');
const g=require('./fixtures/bc09/legacy-project.json'),mix=require('./fixtures/bc09/mix-ids.json');
test('all 22 historical V2 parameter identities retained plus allocated delay feedback across formats',async()=>{
 const p=normalize(g.v1);p.modules[0].parameters.mix=.25;
 for(const [format,fn] of [['clap',plan],['standalone',plan],['vst3',vstPlan],['auv2',(p,id)=>auPlan(p,id,'ChDp','A001')]]){
  const old=fn(g.v1,g.identity),next=fn(p,g.identity),reordered=fn({...p,modules:[...p.modules].reverse()},g.identity);
  assert.equal(old.params.length,11);assert.equal(next.params.length,23);
  assert.deepEqual(next.params.slice(0,11).map(x=>x.id),old.params.map(x=>x.id));
  for(const q of next.params.filter(x=>x.key!=='feedback')){
   const row=(q.key==='mix'?mix:g.ids).find(x=>x.moduleId===q.moduleId);
   assert.equal(q.id,row[format]);assert.equal(reordered.params.find(x=>x.moduleId===q.moduleId&&x.key===q.key).id,q.id);
  }
  const feedback=next.params.at(-1);const raw=require('node:crypto').createHash('sha256').update('chipdip:param:v2:'+JSON.stringify(['legacy-delay','feedback'])).digest().readUInt32LE(0);
  assert.equal(feedback.id,format==='vst3'||format==='auv2'?raw&0x7fffffff:raw);assert.deepEqual([feedback.key,feedback.moduleId,feedback.defaultValue,feedback.min,feedback.max],['feedback','legacy-delay',.25,0,.95]);
  assert.equal(reordered.params.find(x=>x.moduleId===feedback.moduleId&&x.key==='feedback').id,feedback.id);
  assert.equal(layoutPlan(next).controls.length,23);assert.equal(new Set(layoutPlan(next).controls.map(c=>c.paramId)).size,23);
 }
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-v2-'));
 try{for(const [format,fn] of [['clap',exportSource],['standalone',standalone],['vst3',exportVst3],['auv2',(p,id,d)=>exportAuv2(p,id,'ChDp','A001',d)]]){
  const dest=path.join(root,format);await fn(p,g.identity,dest);
  const manifest=JSON.parse(await fs.readFile(path.join(dest,format==='auv2'?'manifest-auv2.json':'manifest.json'),'utf8'));
  assert.equal(manifest.schema,2);assert.deepEqual(manifest.project,p);assert.equal(manifest.params.length,23);
  const header=await fs.readFile(path.join(dest,'generated_project.hpp'),'utf8');assert.match(header,/schemaV2=true/);assert.match(header,/moduleCount=11/);
 }}finally{await fs.rm(root,{recursive:true,force:true});}
});
