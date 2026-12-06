'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {runStage,buildTrustedProbe}=require('../packages/build-engine/worker.cjs');
test('bounded logs and environment',async()=>{const cwd=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-test-'));try{process.env.CHIPDIP_TEST_SECRET='never-pass';const r=await runStage(process.execPath,['-e','if(process.env.CHIPDIP_TEST_SECRET)process.exit(2);process.stdout.write("x".repeat(100000))'],{cwd,limit:1024});assert.equal(r.ok,true);assert.equal(r.log.length,1024);assert.equal(r.truncated,true);}finally{delete process.env.CHIPDIP_TEST_SECRET;await fs.rm(cwd,{recursive:true,force:true});}});
test('timeout terminates running process',async()=>{const r=await runStage(process.execPath,['-e','setInterval(()=>{},1000)'],{cwd:os.tmpdir(),timeout:500});assert.equal(r.reason,'timeout');});
test('cancellation terminates descendant process', {timeout:30000},async()=>{const cwd=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-tree-'));const ac=new AbortController();let pid;let pending;try{
 const childCode='const fs=require("node:fs");fs.writeFileSync("child.pid",String(process.pid));setInterval(()=>fs.appendFileSync("heartbeat","x"),50)';
 const parentCode='require("node:child_process").spawn(process.execPath,["-e",'+JSON.stringify(childCode)+'],{stdio:"ignore"});setInterval(()=>{},1000)';
 pending=runStage(process.execPath,['-e',parentCode],{cwd,signal:ac.signal,timeout:15000});
 for(let i=0;i<100;i++){try{pid=Number(await fs.readFile(path.join(cwd,'child.pid'),'utf8'));if((await fs.stat(path.join(cwd,'heartbeat'))).size>0)break;}catch{}await new Promise(r=>setTimeout(r,50));}
 assert.ok(pid);process.kill(pid,0);ac.abort();const r=await pending;assert.equal(r.reason,'cancelled');
 const heartbeat=path.join(cwd,'heartbeat');const size=(await fs.stat(heartbeat)).size;await new Promise(r=>setTimeout(r,1000));assert.equal((await fs.stat(heartbeat)).size,size,'descendant still executing');
 if(process.platform==='linux'){let stat='';try{stat=await fs.readFile('/proc/'+pid+'/stat','utf8');}catch(e){if(e.code!=='ENOENT')throw e;}assert.ok(!stat||/\) Z /.test(stat),'descendant still alive');}else{assert.throws(()=>process.kill(pid,0),{code:'ESRCH'});}
 }finally{ac.abort();if(pending)await pending;if(pid)try{process.kill(pid,'SIGKILL');}catch{}await fs.rm(cwd,{recursive:true,force:true});}});
test('trusted CMake build completes', {timeout:240000},async()=>{const stages=[];const r=await buildTrustedProbe({onProgress:s=>stages.push(s)});assert.equal(r.ok,true,JSON.stringify(r));assert.deepEqual(stages,['configure','compile','validate']);});
