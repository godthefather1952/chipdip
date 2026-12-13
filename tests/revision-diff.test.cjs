'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {compareDocuments}=require('../packages/project-engine/revision-diff.cjs');
const {createRecoveryStore}=require('../packages/project-engine/project-recovery.cjs');
const p={version:1,name:'Revision',toneHz:440,inputDb:-18,modules:[{id:'a',kind:'gain',value:-6},{id:'b',kind:'gain',value:-3},{id:'c',kind:'gain',value:0}]};
const q={...p,name:'Changed',modules:[{...p.modules[1],value:-9},p.modules[0],{id:'d',kind:'gain',value:1}]};
test('revision diff reports stable IDs, changed fields and order without mutating documents',()=>{
 const before=JSON.stringify([p,q]);assert.deepEqual(compareDocuments(p,q),{fields:['name'],modules:{added:['d'],removed:['c'],changed:['b'],reordered:true},layoutChanged:false,topologyChanged:false,graphViewChanged:false});
 assert.equal(JSON.stringify([p,q]),before);assert.throws(()=>compareDocuments(p,{...q,version:99}));
});
test('verified revision comparison is read-only and refuses unknown revisions',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-diff-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const file=path.join(dir,'project.chipdip'),store=createRecoveryStore({root:path.join(dir,'revisions')});
 await store.saveProject(file,p);await store.saveProject(file,q);const [right,left]=await store.listRevisions(file),bytes=await fs.readFile(file);
 assert.deepEqual(await store.compareRevisions(file,left.id,right.id),compareDocuments(p,q));assert.deepEqual(await fs.readFile(file),bytes);
 await assert.rejects(store.compareRevisions(file,'../bad',right.id));
 const empty=await store.compareRevisions(file,right.id,right.id);assert.deepEqual(empty.fields,[]);assert.deepEqual(empty.modules,{added:[],removed:[],changed:[],reordered:false});
});
