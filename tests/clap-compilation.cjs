'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {compileClap}=require('../packages/build-engine/clap.cjs');
(async()=>{
 const project=JSON.parse(await fs.readFile(path.join(__dirname,'../native/export/layout.json'),'utf8'));
 const out=path.resolve(process.argv[2]),stages=[];
 const ac=new AbortController();ac.abort();
 const cancelled=await compileClap(project,'com.chipdip.export.layout',out+'-cancel',{signal:ac.signal});
 assert.equal(cancelled.reason,'cancelled');await assert.rejects(fs.stat(out+'-cancel'),{code:'ENOENT'});
 await assert.rejects(compileClap(project,'invalid',out+'-invalid'));await assert.rejects(fs.stat(out+'-invalid'),{code:'ENOENT'});
 // Isolated test-only copy of the repository templates. Never mutate production templates.
 const os=require('node:os');
 const fixture=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-failure-fixture-'));
 try{
 const root=path.resolve(__dirname,'..');
 for(const dir of ['packages/build-engine','packages/export-engine','packages/project-engine','native/export','native/src']){
 await fs.mkdir(path.dirname(path.join(fixture,dir)),{recursive:true});
 await fs.cp(path.join(root,dir),path.join(fixture,dir),{recursive:true});
 }
 // The Windows helper is a trusted binary already built by this workflow.
 if(process.platform==='win32'){
 const helper='build/native/bin/chipdip-job.exe';
 await fs.mkdir(path.dirname(path.join(fixture,helper)),{recursive:true});
 await fs.copyFile(path.join(root,helper),path.join(fixture,helper));
 }
 await fs.appendFile(path.join(fixture,'native/export/clap_plugin.cpp'),'\n#error CHIPDIP_INTENTIONAL_COMPILER_FAILURE\n');
 const broken=require(path.join(fixture,'packages/build-engine/clap.cjs'));
 const tmp=os.tmpdir(),before=new Set((await fs.readdir(tmp)).filter(n=>n.startsWith('chipdip-clap-')));
 const failed=await broken.compileClap(project,'com.chipdip.export.layout',out+'-failed');
 assert.equal(failed.ok,false);assert.equal(failed.stage,'compile');assert.equal(failed.reason,'exit-failed');
 assert.match(failed.log,/CHIPDIP_INTENTIONAL_COMPILER_FAILURE/);
 await assert.rejects(fs.stat(out+'-failed'),{code:'ENOENT'});
 const leaked=(await fs.readdir(tmp)).filter(n=>n.startsWith('chipdip-clap-')&&!before.has(n));
 assert.deepEqual(leaked,[],'temporary compilation workspace leaked');
 console.log('PASS forced compiler failure: structured error, temporary workspace removed, no partial export');
 }finally{await fs.rm(fixture,{recursive:true,force:true});}
 const r=await compileClap(project,'com.chipdip.export.layout',out,{onProgress:s=>{stages.push(s);console.log(s);}});
 assert.ok(r.ok,JSON.stringify(r));assert.deepEqual(stages,['toolchain','source','configure','compile','validate','export']);
 await assert.rejects(compileClap(project,'com.chipdip.export.layout',out),{code:'EEXIST'});
 assert.ok((await fs.stat(r.artifact)));console.log('PASS controlled CLAP compilation, cancellation cleanup and overwrite refusal');
})().catch(e=>{console.error(e);process.exitCode=1;});
