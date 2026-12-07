'use strict';
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const {lockSdk}=require('../packages/build-engine/sdk-lock.cjs');
(async()=>{const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-lock-'));try{
 const release=await lockSdk(root);try{await assert.rejects(lockSdk(root,{timeout:300}),/timeout/);}finally{await release();}
 const child=spawn(process.execPath,['-e','require('+JSON.stringify(require.resolve('../packages/build-engine/sdk-lock.cjs'))+').lockSdk(process.argv[1]).then(()=>console.log("READY"))',root],{stdio:['ignore','pipe','inherit']});
 await new Promise((resolve,reject)=>{child.stdout.on('data',b=>{if(b.toString().includes('READY'))resolve();});child.once('error',reject);child.once('exit',()=>reject(Error('owner exited early')));});
 const exit=new Promise(r=>child.once('exit',r));child.kill('SIGKILL');await exit;
 const again=await lockSdk(root,{timeout:5000});
 const {runStage}=require('../packages/build-engine/supervisor.cjs');
 const marker=path.join(root,'running'),late=path.join(root,'late');
 const childCode='setTimeout(()=>require("fs").writeFileSync('+JSON.stringify(late)+',"bad"),1500)';
 const code='require("child_process").spawn(process.execPath,["-e",'+JSON.stringify(childCode)+'],{stdio:"ignore"});require("fs").writeFileSync('+JSON.stringify(marker)+',"ready");setInterval(()=>{},1000)';
 const running=runStage(process.execPath,['-e',code],{cwd:root,signal:again.signal,timeout:10000});
 const deadline=Date.now()+5000;
 while(true){try{await fs.stat(marker);break;}catch(e){if(e.code!=='ENOENT'||Date.now()>deadline)throw e;}await new Promise(r=>setTimeout(r,25));}
 process.kill(again.helperPid,'SIGKILL');
 const result=await running;assert.equal(result.reason,'cancelled');assert.equal(result.ok,false);
 assert.throws(()=>again.assertHeld(),/ownership lost/);
 await assert.rejects(again(),/helper failed/);
 await new Promise(r=>setTimeout(r,1700));await assert.rejects(fs.stat(late),{code:'ENOENT'});
 const reacquired=await lockSdk(root,{timeout:5000});await reacquired();
 console.log('PASS helper death cancels supervised process tree and permits reacquisition');console.log('PASS contention, timeout, owner death and reacquisition');
 }finally{await fs.rm(root,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
