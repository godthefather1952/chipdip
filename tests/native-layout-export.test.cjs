'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {plan,exportSource}=require('../packages/export-engine/clap.cjs'),{vstPlan,exportVst3}=require('../packages/export-engine/vst3.cjs');
const {layoutPlan,layoutHeader}=require('../packages/export-engine/layout.cjs');
const project=require('../native/export/layout.json'),identity='com.chipdip.export.layout';
test('layout keeps designer geometry and maps by module ID to format-specific parameter IDs',()=>{
 for(const make of [plan,vstPlan]){
  const p=make(project,identity),q=layoutPlan(p);
  assert.equal(q.width,720);assert.equal(q.height,400);assert.equal(q.accent,0xdcef48);
  assert.deepEqual(q.controls.map(c=>c.paramId),[p.params[1].id,p.params[0].id]);
  assert.deepEqual(q.controls.map(c=>[c.min,c.max,c.initial]),[[40,18000,3000],[-36,12,-6]]);
  assert.throws(()=>layoutPlan({...p,params:[]}),/binding/);
  const legacy=make(require('../native/export/project.json'),identity);
  assert.equal(layoutPlan(legacy).enabled,false);assert.match(layoutHeader(legacy),/array<chipdip::ui::Control,0>/);
 }
});
test('generated labels are escaped and invalid controls are rejected',()=>{
 const copy=structuredClone(project);copy.layout.controls[0].label='a"; #include "x"';
 const h=layoutHeader(plan(copy,identity));assert.ok(!h.includes(copy.layout.controls[0].label));
 copy.layout.controls[0].moduleId='missing';assert.throws(()=>plan(copy,identity),/Invalid interface control/);
});
test('both standalone source exports include layout and reusable interaction model',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-ui-'));try{
  for(const [name,exporter] of [['clap',exportSource],['vst3',exportVst3]]){
   const out=path.join(dir,name);await exporter(project,identity,out);
   assert.match(await fs.readFile(path.join(out,'generated_layout.hpp'),'utf8'),/static_assert/);
   assert.match(await fs.readFile(path.join(out,'ui_model.hpp'),'utf8'),/class Surface/);
  }
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
