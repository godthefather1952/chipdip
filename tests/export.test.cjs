'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {plan,header,exportSource}=require('../packages/export-engine/clap.cjs');
const fixture=require('../native/export/project.json'),id='com.chipdip.export.gainchain';
test('stable parameter identity, explicit plugin identity and defaults',()=>{
 const a=plan(fixture,id),b=plan({...fixture,modules:fixture.modules.map(m=>({...m,value:0}))},id);
 assert.deepEqual(a.params.map(p=>p.id),b.params.map(p=>p.id));
 assert.equal(new Set(a.params.map(p=>p.id)).size,2);assert.deepEqual(a.params.map(p=>p.defaultValue),[-6,3]);
 assert.throws(()=>plan({...fixture,modules:[]},id),/supported stages/);
 assert.throws(()=>plan({...fixture,modules:[{id:'x',kind:'delay',value:10}]},id),/supported stages/);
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

test('mixed project exports actual per-stage ranges and units, retains order',()=>{
 const mixed=require('../native/export/mixed.json'),p=plan(mixed,'com.chipdip.export.mixed');
 assert.deepEqual(p.params.map(x=>x.kind),mixed.modules.map(x=>x.kind));
 assert.deepEqual(p.params.map(x=>[x.min,x.max,x.unit]),[[-36,12,'dB'],[40,18000,'Hz'],[40,18000,'Hz'],[1,8,'drive'],[-60,0,'dB'],[-60,0,'dB'],[-24,0,'dB']]);
 for(const [kind,value] of [['delay',10],['chorus',1],['tremolo',1],['ambience',.5]])assert.throws(()=>plan({...mixed,modules:[{id:'unsupported',kind,value}]},id),/supported stages/);
});
