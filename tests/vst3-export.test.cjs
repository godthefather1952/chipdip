'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {vstPlan,vstHeader,exportVst3}=require('../packages/export-engine/vst3.cjs');
const fixture=require('../native/export/project.json'),id='com.chipdip.export.gainchain';
test('VST3 stable independent class IDs, reserved ID exclusion and gain range',()=>{
 const a=vstPlan(fixture,id),b=vstPlan({...fixture,name:'Rename'},id);
 assert.deepEqual(a.processorUid,b.processorUid);assert.deepEqual(a.controllerUid,b.controllerUid);assert.notDeepEqual(a.processorUid,a.controllerUid);
 assert.notDeepEqual(a.processorUid,vstPlan(fixture,'com.chipdip.export.other').processorUid);
 assert.deepEqual(a.params.map(p=>p.defaultValue),[-6,3]);assert.ok(a.params.every(p=>p.id>=0&&p.id<0x7fffffff));
 assert.equal(new Set(a.params.map(p=>p.id)).size,2);
 const mixed=vstPlan(require('../native/export/mixed.json'),'com.chipdip.export.mixed'),time=vstPlan(require('../native/export/time.json'),'com.chipdip.export.time');
 assert.equal(mixed.params.length,7);assert.equal(time.params.length,4);assert.deepEqual(time.params.map(x=>x.unit),['ms','Hz','Hz','feedback']);
 assert.throws(()=>vstPlan({...fixture,modules:[{id:'x',kind:'unknown',value:20}]},id),/Invalid module/);
 assert.throws(()=>vstPlan({...fixture,name:'a'.repeat(64)},id),/ASCII display name/);
 assert.match(vstHeader(a),/#define CHIPDIP_PROCESSOR_UID 0x/);
});
test('portable VST3 source and manifest are emitted without compiling',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-vst3-'));try{
  const dest=path.join(dir,'new');await exportVst3(fixture,id,dest);
  for(const n of ['CMakeLists.txt','plugin.cpp','generated_project.hpp','dsp.hpp','manifest.json','README.md'])assert.ok((await fs.stat(path.join(dest,n))).size);
  assert.equal(JSON.parse(await fs.readFile(path.join(dest,'manifest.json'),'utf8')).format,'vst3');
  await assert.rejects(exportVst3(fixture,id,dest),{code:'EEXIST'});
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
