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
 const r=await compileClap(project,'com.chipdip.export.layout',out,{onProgress:s=>{stages.push(s);console.log(s);}});
 assert.ok(r.ok,JSON.stringify(r));assert.deepEqual(stages,['toolchain','source','configure','compile','validate','export']);
 await assert.rejects(compileClap(project,'com.chipdip.export.layout',out),{code:'EEXIST'});
 assert.ok((await fs.stat(r.artifact)));console.log('PASS controlled CLAP compilation, cancellation cleanup and overwrite refusal');
})().catch(e=>{console.error(e);process.exitCode=1;});
