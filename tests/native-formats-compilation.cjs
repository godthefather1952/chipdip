'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
(async()=>{
 const [format,outArg]=process.argv.slice(2);assert.ok(['auv2','standalone'].includes(format));
 const key=format==='auv2'?'compileAuv2':'compileStandalone',root=path.resolve(__dirname,'..'),project=require('../native/export/layout.json'),identity='com.chipdip.export.layout',out=path.resolve(outArg),options={manufacturer:'ChDp',subtype:'A001'};
 const compile=require('../packages/build-engine/native-formats.cjs')[key];
 const ac=new AbortController();ac.abort();assert.equal((await compile(project,identity,out+'-cancel',{...options,signal:ac.signal})).reason,'cancelled');
 await assert.rejects(fs.stat(out+'-cancel'),{code:'ENOENT'});
 const fixture=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-native-fixture-'));
 try{
 for(const dir of ['packages/build-engine','packages/export-engine','packages/project-engine','native/export','native/src','native/vendor/miniaudio']){
 await fs.mkdir(path.dirname(path.join(fixture,dir)),{recursive:true});await fs.cp(path.join(root,dir),path.join(fixture,dir),{recursive:true});}
 const lockHelper='build/native/bin/chipdip-sdk-lock'+(process.platform==='win32'?'.exe':'');
 await fs.mkdir(path.dirname(path.join(fixture,lockHelper)),{recursive:true});
 await fs.copyFile(path.join(root,lockHelper),path.join(fixture,lockHelper));
 if(process.platform==='win32'){const helper='build/native/bin/chipdip-job.exe';await fs.mkdir(path.dirname(path.join(fixture,helper)),{recursive:true});await fs.copyFile(path.join(root,helper),path.join(fixture,helper));}
 await fs.appendFile(path.join(fixture,format==='auv2'?'native/export/vst3/plugin.cpp':'native/export/standalone_main.cpp'),'\n#error CHIPDIP_INTENTIONAL_COMPILER_FAILURE\n');
 const prefix='chipdip-'+format+'-',before=new Set(await fs.readdir(os.tmpdir()));
 const failed=await require(path.join(fixture,'packages/build-engine/native-formats.cjs'))[key](project,identity,out+'-failed',options);
 assert.equal(failed.ok,false);assert.equal(failed.stage,'compile');assert.equal(failed.reason,'exit-failed');assert.match(failed.log,/CHIPDIP_INTENTIONAL_COMPILER_FAILURE/);
 await assert.rejects(fs.stat(out+'-failed'),{code:'ENOENT'});
 assert.deepEqual((await fs.readdir(os.tmpdir())).filter(n=>n.startsWith(prefix)&&!before.has(n)),[]);
 console.log('PASS forced compiler failure, workspace cleanup, no partial export');
 if(format==='standalone'){
 const main=path.join(fixture,'native/export/standalone_main.cpp');
 await fs.copyFile(path.join(root,'native/export/standalone_main.cpp'),main);
 const dsp=path.join(fixture,'native/src/dsp.hpp'),original=await fs.readFile(dsp,'utf8');
 const needle='case Kind::gain:return x*coefficient;';
 assert.ok(original.includes(needle),'mutation target missing');
 for(const [label,factor] of [['large',0.5],['subtle',Math.pow(10,0.2/20)]]){
 await fs.writeFile(dsp,original.replace(needle,'case Kind::gain:return x*coefficient*'+factor+';'));
 // Only the isolated fixture worker is changed: execute every validator before returning failure.
 const worker=path.join(fixture,'packages/build-engine/native-formats.cjs');
 const workerOriginal=await fs.readFile(path.join(root,'packages/build-engine/native-formats.cjs'),'utf8');
 const validation="else {for(const args of [['--self-test'],['--session-test'],['--loopback-test','null-loopback']]){const r=await run('validate',artifact,args);if(!r.ok)return r;}}";
 assert.ok(workerOriginal.includes(validation));
 await fs.writeFile(worker,workerOriginal.replace(validation,"else {const results=[];for(const args of [['--self-test'],['--session-test'],['--loopback-test','null-loopback']]){const r=await run('validate',artifact,args);results.push({args,code:r.code,ok:r.ok});}return {ok:false,stage:'validate',results};}"));
 delete require.cache[require.resolve(worker)];
 const dest=out+'-defect-'+label;
 const defect=await require(path.join(fixture,'packages/build-engine/native-formats.cjs'))[key](project,identity,dest,options);
 assert.equal(defect.ok,false,JSON.stringify(defect));assert.equal(defect.stage,'validate');for(const name of ['--session-test','--loopback-test']){const result=defect.results.find(r=>r.args[0]===name);assert.equal(result.code,1,JSON.stringify(result));assert.equal(result.ok,false);console.log('PASS '+label+' '+name+' rejected defect');}
 await assert.rejects(fs.stat(dest),{code:'ENOENT'});
 console.log('PASS independent oracle rejects '+label+' production gain defect');
 }
 }
 }finally{await fs.rm(fixture,{recursive:true,force:true});}
 if(format==='auv2'){
 const {acquireSdk}=require('../packages/build-engine/audio-unit-sdk.cjs');const sdk=await acquireSdk();assert.equal(await acquireSdk(),sdk);
 const extra=path.join(sdk,'CHIPDIP_TEST_UNTRACKED');await fs.writeFile(extra,'test',{flag:'wx'});
 assert.equal(await acquireSdk(),sdk);await assert.rejects(fs.stat(extra),{code:'ENOENT'});
 console.log('PASS Apple SDK cache reuse and automatic tamper recovery');
 }
 const r=await compile(project,identity,out,{...options,onProgress:console.log});assert.ok(r.ok,JSON.stringify(r));
 await assert.rejects(compile(project,identity,out,options),{code:'EEXIST'});console.log('PASS overwrite refusal',r.artifact);
})().catch(e=>{console.error(e);process.exitCode=1;});
