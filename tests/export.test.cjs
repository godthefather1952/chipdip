'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {plan,header,exportSource}=require('../packages/export-engine/clap.cjs');
const fixture=require('../native/export/project.json'),id='com.chipdip.export.gainchain';
test('stable parameter identity, explicit plugin identity and defaults',()=>{
 const a=plan(fixture,id),b=plan({...fixture,modules:fixture.modules.map(m=>({...m,value:0}))},id);
 assert.deepEqual(a.params.map(p=>p.id),b.params.map(p=>p.id));
 assert.equal(new Set(a.params.map(p=>p.id)).size,2);assert.deepEqual(a.params.map(p=>p.defaultValue),[-6,3]);
 assert.throws(()=>plan({...fixture,modules:[]},id),/gain stages/);
 assert.throws(()=>plan({...fixture,modules:[{id:'x',kind:'delay',value:10}]},id),/gain stages/);
 assert.throws(()=>plan(fixture,'evil";'),/identity/);
 assert.ok(!header(plan({...fixture,name:'A"; //'},id)).includes('A"; //'));
});
test('portable source generated only into new directory',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-export-'));try{
  const out=path.join(root,'new');await exportSource(fixture,id,out);
  for(const file of ['CMakeLists.txt','plugin.cpp','dsp.hpp','generated_project.hpp','manifest.json','README.md'])assert.ok((await fs.stat(path.join(out,file))).size);
  assert.equal(JSON.parse(await fs.readFile(path.join(out,'manifest.json'),'utf8')).identity,id);
  await assert.rejects(exportSource(fixture,id,out),{code:'EEXIST'});
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
