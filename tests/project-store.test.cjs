'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {fresh}=require('../packages/project-engine/project.cjs');
const {normalize,parameterIds}=require('../packages/project-engine/module-registry.cjs');
const {createProjectStore,MAX_PROJECT_BYTES}=require('../packages/project-engine/project-store.cjs');
const store=createProjectStore();
async function fixture(t){const dir=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-project-store-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));return {dir,file:path.join(dir,'test.chipdip')};}
test('V1 and V2 project files round trip deterministically with layout and native IDs',async t=>{
 const {file}=await fixture(t),v1={...fresh(),layout:{version:1,width:720,height:400,background:'#111111',accent:'#FFDD00',controls:[{moduleId:'gain-1',type:'knob',label:'Gain',x:17,y:28}]}};
 for(const p of [v1,normalize(v1)]){
  const canonical=await store.saveProject(file,p),first=await fs.readFile(file);
  const opened=await store.readProject(file);assert.deepEqual(opened,canonical);assert.equal(opened.version,p.version);
  for(const format of ['clap','vst3','auv2','standalone'])assert.deepEqual(parameterIds(opened,format),parameterIds(p,format));
  await store.saveProject(file,opened);assert.deepEqual(await fs.readFile(file),first);
 }
});
test('invalid and duplicate module inputs never overwrite existing valid project',async t=>{
 const {file}=await fixture(t),p=fresh();await store.saveProject(file,p);const before=await fs.readFile(file);
 for(const bad of [{...p,modules:[p.modules[0],p.modules[0]]},{...p,version:999},{...p,inputDb:NaN}]){
  await assert.rejects(store.saveProject(file,bad));assert.deepEqual(await fs.readFile(file),before);
 }
});
test('interruption before rename preserves previous bytes and removes owned temp',async t=>{
 const {dir,file}=await fixture(t),p=fresh();await store.saveProject(file,p);const before=await fs.readFile(file);
 const fail=createProjectStore({...fs,rename:async()=>{throw Error('injected rename failure');}});
 await assert.rejects(fail.saveProject(file,{...p,name:'New'}),/injected rename failure/);
 assert.deepEqual(await fs.readFile(file),before);assert.deepEqual(await fs.readdir(dir),['test.chipdip']);
});
test('interruption while writing preserves old bytes and removes partial temp',async t=>{
 const {dir,file}=await fixture(t),p=fresh();await store.saveProject(file,p);const before=await fs.readFile(file);
 const fail=createProjectStore({...fs,open:async(...args)=>{const h=await fs.open(...args);return {writeFile:async()=>{await h.writeFile('partial');throw Error('injected write failure');},close:()=>h.close(),sync:()=>h.sync()};}});
 await assert.rejects(fail.saveProject(file,{...p,name:'New'}),/injected write failure/);
 assert.deepEqual(await fs.readFile(file),before);assert.deepEqual(await fs.readdir(dir),['test.chipdip']);
});
test('bounded reads reject corrupt, invalid UTF8, oversized and nonregular files',async t=>{
 const {dir,file}=await fixture(t);
 for(const data of [Buffer.from('{'),Buffer.from([0xc3,0x28]),Buffer.alloc(MAX_PROJECT_BYTES+1),Buffer.from('{"version":999}')]){
  await fs.writeFile(file,data);await assert.rejects(store.readProject(file));
 }
 await assert.rejects(store.readProject(dir),/regular file/);
 await assert.rejects(store.saveProject(dir,fresh()),/regular file/);
 await assert.rejects(store.readProject('relative.chipdip'),/Invalid project path/);
});
test('a destination changed during save is not overwritten',async t=>{
 const {dir,file}=await fixture(t),p=fresh();await store.saveProject(file,p);
 const changed=Buffer.from('external edit with a different size');
 const competing=createProjectStore({...fs,open:async(...args)=>{const h=await fs.open(...args);return {writeFile:d=>h.writeFile(d),sync:async()=>{await h.sync();await fs.writeFile(file,changed);},close:()=>h.close()};}});
 await assert.rejects(competing.saveProject(file,{...p,name:'New'}),/changed while saving/);
 assert.deepEqual(await fs.readFile(file),changed);assert.deepEqual(await fs.readdir(dir),['test.chipdip']);
});
test('symlink destination is rejected without touching its target',async t=>{
 const {dir,file}=await fixture(t),target=path.join(dir,'target.chipdip');await store.saveProject(target,fresh());
 try{await fs.symlink(target,file,'file');}catch(e){if(process.platform==='win32'&&(e.code==='EPERM'||e.code==='EACCES')){t.diagnostic('Windows runner lacks file-symlink privilege; exercising link rejection with a directory junction');await fs.symlink(dir,file,'junction');}else throw e;}
 const before=await fs.readFile(target);
 await assert.rejects(store.readProject(file),/regular file/);
 await assert.rejects(store.saveProject(file,{...fresh(),name:'New'}),/regular file/);
 assert.deepEqual(await fs.readFile(target),before);
});
