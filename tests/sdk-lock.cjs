'use strict';
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const {lockSdk}=require('../packages/build-engine/sdk-lock.cjs');
(async()=>{const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-lock-'));try{
 const release=await lockSdk(root);try{await assert.rejects(lockSdk(root,{timeout:300}),/timeout/);}finally{await release();}
 const child=spawn(process.execPath,['-e','require('+JSON.stringify(require.resolve('../packages/build-engine/sdk-lock.cjs'))+').lockSdk(process.argv[1]).then(()=>console.log("READY"))',root],{stdio:['ignore','pipe','inherit']});
 await new Promise((resolve,reject)=>{child.stdout.on('data',b=>{if(b.toString().includes('READY'))resolve();});child.once('error',reject);child.once('exit',()=>reject(Error('owner exited early')));});
 const exit=new Promise(r=>child.once('exit',r));child.kill('SIGKILL');await exit;
 const again=await lockSdk(root,{timeout:5000});await again();console.log('PASS contention, timeout, owner death and reacquisition');
 }finally{await fs.rm(root,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
