'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {fresh}=require('../packages/project-engine/project.cjs');
const {normalize,parameterIds}=require('../packages/project-engine/module-registry.cjs');
const {createRecoveryStore,MAX_REVISIONS,MAX_PROJECTS,MAX_QUARANTINE}=require('../packages/project-engine/project-recovery.cjs');
const REV=/^\d{15}-[0-9a-f]{64}\.chipdip$/;
function sample(name='Recovery'){
 const v1={...fresh(),name,modules:[{id:'gain-1',kind:'gain',value:-3},{id:'4f1c2b7e-0d1a-4c3e-9b8a-2f6d5e4c3b2a',kind:'lowpass',value:2400}],
  layout:{version:1,width:720,height:400,background:'#111111',accent:'#FFDD00',controls:[{moduleId:'gain-1',type:'knob',label:'Gain',x:17,y:28},{moduleId:'4f1c2b7e-0d1a-4c3e-9b8a-2f6d5e4c3b2a',type:'slider',label:'Tone',x:200,y:28}]}};
 return normalize(v1);
}
const ids=p=>({modules:p.modules.map(m=>m.id),controls:p.layout.controls.map(c=>c.moduleId),native:Object.fromEntries(['clap','vst3','standalone'].map(f=>[f,parameterIds(p,f)]))});
async function fixture(t,options={}){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-recovery-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const docs=path.join(dir,'docs'),root=path.join(dir,'app','recovery-v1');await fs.mkdir(docs);
 let clock=1765500000000;const now=()=>clock++;
 return {dir,docs,root,file:path.join(docs,'song.chipdip'),store:createRecoveryStore({root,now,...options})};
}
async function revisionDir(root){const [key]=await fs.readdir(root);return path.join(root,key);}
async function revisionFiles(root){return (await fs.readdir(await revisionDir(root))).filter(n=>REV.test(n)).sort();}

test('save records restore points, preserves IDs and dedupes identical saves',async t=>{
 const {file,root,store}=await fixture(t),p=sample();
 const saved=await store.saveProject(file,p);assert.deepEqual(ids(saved),ids(p));
 await store.saveProject(file,p);assert.equal((await revisionFiles(root)).length,1);
 await store.saveProject(file,{...p,name:'Second'});
 const revs=await store.listRevisions(file);
 assert.deepEqual(revs.map(r=>[r.name,r.valid,r.modules]),[['Second',true,2],['Recovery',true,2]]);
 const opened=await store.openProject(file);assert.equal(opened.status,'ok');assert.equal(opened.newerRevision,undefined);
 assert.deepEqual(ids(opened.project),ids(p));
});

test('invalid project input never overwrites a good file or adds restore points',async t=>{
 const {file,root,store}=await fixture(t),p=sample();await store.saveProject(file,p);
 const bytes=await fs.readFile(file),before=await revisionFiles(root);
 for(const bad of [{...p,version:999},{...p,modules:[p.modules[0],p.modules[0]]},{...p,inputDb:NaN},null,'{}']){
  await assert.rejects(store.saveProject(file,bad));
  assert.deepEqual(await fs.readFile(file),bytes);assert.deepEqual(await revisionFiles(root),before);
 }
});

for(const [label,damage] of [
 ['truncated file',b=>b.subarray(0,Math.floor(b.length/2))],
 ['invalid JSON',()=>Buffer.from('{"version":2,"name":')],
 ['wrong schema version',b=>Buffer.from(b.toString('utf8').replace('"version": 2','"version": 999'))],
 ['invalid UTF-8',()=>Buffer.from([0x7b,0xc3,0x28,0x7d])],
 ['empty file',()=>Buffer.alloc(0)]]){
 test('damaged project ('+label+') offers last valid revision; restore keeps IDs and quarantines bytes',async t=>{
  const {file,root,store}=await fixture(t),p=sample();
  await store.saveProject(file,{...p,name:'Older'});await store.saveProject(file,p);
  const original=await fs.readFile(file),damaged=damage(original);assert.notDeepEqual(damaged,original);await fs.writeFile(file,damaged);
  const result=await store.openProject(file);
  assert.equal(result.status,'recovery');assert.ok(result.error);
  assert.deepEqual(result.revisions.map(r=>r.name),['Recovery','Older']);
  assert.deepEqual(await fs.readFile(file),damaged,'open must not modify the damaged file');
  const restored=await store.restoreRevision(file,result.revisions[0].id);
  assert.deepEqual(ids(restored),ids(p));assert.deepEqual(restored,p);
  const reopened=await store.openProject(file);assert.equal(reopened.status,'ok');assert.deepEqual(reopened.project,p);assert.equal(reopened.newerRevision,undefined);
  const q=(await fs.readdir(await revisionDir(root))).filter(n=>n.startsWith('corrupt-'));
  assert.equal(q.length,1);assert.deepEqual(await fs.readFile(path.join(await revisionDir(root),q[0])),damaged);
 });
}

test('failed rename during save leaves previous file and offers the interrupted revision',async t=>{
 const {file,docs,root,store}=await fixture(t),p=sample();await store.saveProject(file,{...p,name:'Old'});
 const bytes=await fs.readFile(file);
 // Rename fails only for the project file; restore-point renames succeed.
 const failing=createRecoveryStore({root,io:{...fs,rename:async(a,b)=>{if(b===file)throw Object.assign(Error('injected rename failure'),{code:'EIO'});return fs.rename(a,b);}}});
 await assert.rejects(failing.saveProject(file,p),/injected rename failure/);
 assert.deepEqual(await fs.readFile(file),bytes);assert.deepEqual(await fs.readdir(docs),['song.chipdip']);
 // Simulate relaunch: file timestamp predates the recorded revision.
 const past=new Date(Date.now()-60000);await fs.utimes(file,past,past);
 const fresh=createRecoveryStore({root});const opened=await fresh.openProject(file);
 assert.equal(opened.status,'ok');assert.equal(opened.project.name,'Old');
 assert.equal(opened.newerRevision?.name,'Recovery');
 const restored=await fresh.restoreRevision(file,opened.newerRevision.id);assert.deepEqual(ids(restored),ids(p));
 assert.equal((await fresh.listRevisions(file)).filter(r=>r.name==='Old').length>=1,true,'previous valid file kept as restore point');
});

test('failed write of project temp leaves previous file and no stray temp',async t=>{
 const {file,docs,root,store}=await fixture(t),p=sample();await store.saveProject(file,{...p,name:'Old'});const bytes=await fs.readFile(file);
 const io={...fs,open:async(f,...rest)=>{const h=await fs.open(f,...rest);if(path.dirname(f)!==docs)return h;return {writeFile:async()=>{await h.writeFile('par');throw Object.assign(Error('injected write failure'),{code:'ENOSPC'});},sync:()=>h.sync(),close:()=>h.close(),stat:o=>h.stat(o),read:(...a)=>h.read(...a)};}};
 await assert.rejects(createRecoveryStore({root,io}).saveProject(file,p),/injected write failure/);
 assert.deepEqual(await fs.readFile(file),bytes);assert.deepEqual(await fs.readdir(docs),['song.chipdip']);
});

test('failed restore-point write aborts save before the project file is touched',async t=>{
 const {file,root,store}=await fixture(t),p=sample();await store.saveProject(file,{...p,name:'Old'});const bytes=await fs.readFile(file);
 const io={...fs,open:async(f,...rest)=>{if(f.startsWith(root))throw Object.assign(Error('injected backup failure'),{code:'ENOSPC'});return fs.open(f,...rest);}};
 await assert.rejects(createRecoveryStore({root,io}).saveProject(file,p),/injected backup failure/);
 assert.deepEqual(await fs.readFile(file),bytes);
});

test('transient Windows-style EPERM on rename is retried, never unlink-replaced',async t=>{
 const {file,root}=await fixture(t);let failures=0;const unlinked=[];
 const io={...fs,rename:async(a,b)=>{if(b===file&&failures<2){failures++;throw Object.assign(Error('busy'),{code:'EPERM'});}return fs.rename(a,b);},unlink:async f=>{unlinked.push(f);return fs.unlink(f);}};
 const store=createRecoveryStore({root,io,platform:'win32'});
 await store.saveProject(file,sample('A'));await store.saveProject(file,sample('B'));
 assert.equal(failures,2);assert.deepEqual(unlinked,[]);assert.equal((await store.openProject(file)).project.name,'B');
 const permanent=createRecoveryStore({root,io:{...fs,rename:async(a,b)=>{if(b===file)throw Object.assign(Error('locked'),{code:'EPERM'});return fs.rename(a,b);}}});
 const bytes=await fs.readFile(file);await assert.rejects(permanent.saveProject(file,sample('C')),/locked/);assert.deepEqual(await fs.readFile(file),bytes);
});

test('corrupt restore points are flagged and can never be restored',async t=>{
 const {file,root,store}=await fixture(t),p=sample();
 await store.saveProject(file,{...p,name:'One'});await store.saveProject(file,{...p,name:'Two'});await store.saveProject(file,p);
 const dir=await revisionDir(root),[oldest,middle]=await revisionFiles(root);
 // Still-valid JSON project but altered bytes: hash in the name no longer matches.
 const altered=JSON.parse(await fs.readFile(path.join(dir,middle),'utf8'));altered.modules[0].parameters.value=-6;
 await fs.writeFile(path.join(dir,middle),JSON.stringify(altered,null,2));
 const raw=await fs.readFile(path.join(dir,oldest));await fs.writeFile(path.join(dir,oldest),raw.subarray(0,20));
 await fs.writeFile(file,'{');
 const revs=await store.listRevisions(file);
 assert.deepEqual(revs.map(r=>r.valid),[true,false,false]);assert.match(revs[1].error,/damaged/);
 const opened=await store.openProject(file);assert.deepEqual(opened.revisions.map(r=>r.name),['Recovery']);
 for(const name of [middle,oldest]){await assert.rejects(store.restoreRevision(file,name.slice(0,-8)));assert.equal(await fs.readFile(file,'utf8'),'{');}
});

test('retention keeps a bounded number of restore points and never deletes foreign files',async t=>{
 const {file,dir,root,store}=await fixture(t);
 await store.saveProject(file,sample('v0'));
 const rdir=await revisionDir(root),foreign=path.join(rdir,'user-notes.txt'),outside=path.join(dir,'outside.chipdip');
 await fs.writeFile(foreign,'keep');await fs.writeFile(outside,'keep');
 for(let i=1;i<=MAX_REVISIONS+5;i++)await store.saveProject(file,sample('v'+i));
 const names=(await store.listRevisions(file)).map(r=>r.name);
 assert.equal(names.length,MAX_REVISIONS);assert.equal(names[0],'v'+(MAX_REVISIONS+5));
 assert.equal((await revisionFiles(root)).length,MAX_REVISIONS);
 assert.equal(await fs.readFile(foreign,'utf8'),'keep');assert.equal(await fs.readFile(outside,'utf8'),'keep');
 // Quarantine is bounded too.
 for(let i=0;i<MAX_QUARANTINE+2;i++){await fs.writeFile(file,'broken '+i);const r=await store.openProject(file);await store.restoreRevision(file,r.revisions[0].id);}
 assert.equal((await fs.readdir(rdir)).filter(n=>n.startsWith('corrupt-')).length,MAX_QUARANTINE);
});

test('project folder retention is bounded and rmdir keeps folders holding foreign files',async t=>{
 const {docs,root,store}=await fixture(t);
 const files=Array.from({length:MAX_PROJECTS+3},(_,i)=>path.join(docs,'p'+i+'.chipdip'));
 await store.saveProject(files[0],sample());
 const firstKey=(await fs.readdir(root))[0];await fs.writeFile(path.join(root,firstKey,'foreign.txt'),'keep');
 await fs.writeFile(path.join(root,'unrelated.txt'),'keep');
 for(let i=1;i<files.length;i++){
  await store.saveProject(files[i],sample());
  // Make folder ages strictly ordered regardless of filesystem timestamp resolution.
  const t0=new Date(1700000000000+i*1000);for(const k of await fs.readdir(root))if(/^[0-9a-f]{64}$/.test(k)&&k!==firstKey){const st=await fs.stat(path.join(root,k));if(st.mtimeMs>t0.getTime())await fs.utimes(path.join(root,k),t0,t0);}
  await fs.utimes(path.join(root,firstKey),new Date(1),new Date(1));
 }
 const keys=(await fs.readdir(root)).filter(k=>/^[0-9a-f]{64}$/.test(k));
 assert.ok(keys.length<=MAX_PROJECTS+1,'bounded folders: '+keys.length);
 assert.deepEqual(await fs.readdir(path.join(root,firstKey)),['foreign.txt'],'only owned files removed; foreign kept');
 assert.equal(await fs.readFile(path.join(root,'unrelated.txt'),'utf8'),'keep');
 assert.equal((await store.listRevisions(files.at(-1))).length,1);
});

test('path escape and malformed restore requests are rejected without side effects',async t=>{
 const {file,dir,root,store}=await fixture(t);await store.saveProject(file,sample());
 const victim=path.join(dir,'victim.chipdip');await fs.writeFile(victim,'keep');const bytes=await fs.readFile(file);
 for(const id of ['../victim','..\\..\\victim','a/b',path.join(dir,'victim'),'','0'.repeat(15)+'-'+'g'.repeat(64),{},null,1,'0'.repeat(15)+'-'+'a'.repeat(64)+'/../../x']){
  await assert.rejects(store.restoreRevision(file,id),/Invalid restore point/);
 }
 await assert.rejects(store.restoreRevision(file,'0'.repeat(15)+'-'+'a'.repeat(64)));
 for(const bad of ['relative.chipdip','',null,'/tmp/x\0y'])await assert.rejects(store.openProject(bad),/Invalid project path/);
 assert.deepEqual(await fs.readFile(file),bytes);assert.equal(await fs.readFile(victim,'utf8'),'keep');
 assert.throws(()=>createRecoveryStore({root:'relative'}),/absolute/);
});

test('a recovery folder replaced by a link is refused',async t=>{
 const {file,dir,root,store}=await fixture(t);await store.saveProject(file,sample());
 const rdir=await revisionDir(root),elsewhere=path.join(dir,'elsewhere');await fs.mkdir(elsewhere);
 await fs.rm(rdir,{recursive:true});
 try{await fs.symlink(elsewhere,rdir,process.platform==='win32'?'junction':'dir');}catch(e){t.skip('link creation not permitted: '+e.code);return;}
 await assert.rejects(store.saveProject(file,sample('X')),/real directory/);
 await assert.rejects(store.listRevisions(file),/real directory/);
 assert.deepEqual(await fs.readdir(elsewhere),[]);
});
