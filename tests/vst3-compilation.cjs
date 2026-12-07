'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {compileVst3}=require('../packages/build-engine/vst3.cjs');
(async()=>{
 const project=JSON.parse(await fs.readFile(path.join(__dirname,'../native/export/project.json'),'utf8'));
 const out=path.resolve(process.argv[2]),stages=[];
 const ac=new AbortController();ac.abort();
 const cancelled=await compileVst3(project,'com.chipdip.export.gainchain',out+'-cancel',{signal:ac.signal});
 assert.equal(cancelled.reason,'cancelled');await assert.rejects(fs.stat(out+'-cancel'),{code:'ENOENT'});
 await assert.rejects(compileVst3(project,'invalid',out+'-invalid'));await assert.rejects(fs.stat(out+'-invalid'),{code:'ENOENT'});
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
 const lockHelper='build/native/bin/chipdip-sdk-lock'+(process.platform==='win32'?'.exe':'');
 await fs.mkdir(path.dirname(path.join(fixture,lockHelper)),{recursive:true});
 await fs.copyFile(path.join(root,lockHelper),path.join(fixture,lockHelper));
 if(process.platform==='win32'){
 const helper='build/native/bin/chipdip-job.exe';
 await fs.mkdir(path.dirname(path.join(fixture,helper)),{recursive:true});
 await fs.copyFile(path.join(root,helper),path.join(fixture,helper));
 }
 await fs.appendFile(path.join(fixture,'native/export/vst3/plugin.cpp'),'\n#error CHIPDIP_INTENTIONAL_COMPILER_FAILURE\n');
 const broken=require(path.join(fixture,'packages/build-engine/vst3.cjs'));
 const tmp=os.tmpdir(),before=new Set((await fs.readdir(tmp)).filter(n=>n.startsWith('chipdip-vst3-')));
 const failed=await broken.compileVst3(project,'com.chipdip.export.gainchain',out+'-failed');
 assert.equal(failed.ok,false);assert.equal(failed.stage,'compile');assert.equal(failed.reason,'exit-failed');
 assert.match(failed.log,/CHIPDIP_INTENTIONAL_COMPILER_FAILURE/);
 await assert.rejects(fs.stat(out+'-failed'),{code:'ENOENT'});
 const leaked=(await fs.readdir(tmp)).filter(n=>n.startsWith('chipdip-vst3-')&&!before.has(n));
 assert.deepEqual(leaked,[],'temporary compilation workspace leaked');
 console.log('PASS forced compiler failure: structured error, temporary workspace removed, no partial export');
 }finally{await fs.rm(fixture,{recursive:true,force:true});}
 const {acquireSdk}=require('../packages/build-engine/vst3-sdk.cjs');
 const sdk=await acquireSdk();const beforeSdk=await fs.stat(sdk);
 assert.equal(await acquireSdk(),sdk);assert.equal((await fs.stat(sdk)).mtimeMs,beforeSdk.mtimeMs);
 const extra=path.join(sdk,'CHIPDIP_TEST_UNTRACKED');
 await fs.writeFile(extra,'test',{flag:'wx'});
 assert.equal(await acquireSdk(),sdk);await assert.rejects(fs.stat(extra),{code:'ENOENT'});
 console.log('PASS verified SDK cache reuse and automatic tamper recovery');
 const r=await compileVst3(project,'com.chipdip.export.gainchain',out,{onProgress:s=>{stages.push(s);console.log(s);}});
 assert.ok(r.ok,JSON.stringify(r));assert.deepEqual(stages,['toolchain','source','configure','compile','validate','export']);
 await assert.rejects(compileVst3(project,'com.chipdip.export.gainchain',out),{code:'EEXIST'});
 // Interrupt a real controlled native build after compilation starts.
 const interrupted=out+'-interrupted',ac2=new AbortController();
 const tmp2=require('node:os').tmpdir(),before2=new Set(await fs.readdir(tmp2));
 let entered=false,timer;
 try{const result=await compileVst3(project,'com.chipdip.export.gainchain',interrupted,{signal:ac2.signal,onProgress:stage=>{if(stage==='compile'){entered=true;timer=setTimeout(()=>ac2.abort(),1000);}}});
 assert.ok(entered);assert.equal(result.ok,false);assert.equal(result.reason,'cancelled');
 await assert.rejects(fs.stat(interrupted),{code:'ENOENT'});
 assert.deepEqual((await fs.readdir(tmp2)).filter(n=>n.startsWith('chipdip-vst3-')&&!before2.has(n)),[]);
 console.log('PASS real compiler interruption and output/workspace cleanup');
 }finally{clearTimeout(timer);}
 const layout=JSON.parse(await fs.readFile(path.join(__dirname,'../native/export/layout.json'),'utf8'));
 const editor=await compileVst3(layout,'com.chipdip.export.layout',out+'-editor');
 assert.ok(editor.ok,JSON.stringify(editor));
 assert.ok((await fs.stat(editor.artifact)).isDirectory());
 const resource=path.join(editor.artifact,'Contents','Resources','editor.uidesc');
 const expected=await require('../packages/export-engine/vstgui.cjs').editorXml(require('../packages/export-engine/vst3.cjs').vstPlan(layout,'com.chipdip.export.layout'));
 assert.equal(await fs.readFile(resource,'utf8'),expected,'exported editor resource must match generated layout');
 assert.ok((await fs.stat(r.artifact)));console.log('PASS controlled VST3 compilation, cancellation cleanup and overwrite refusal');
})().catch(e=>{console.error(e);process.exitCode=1;});
