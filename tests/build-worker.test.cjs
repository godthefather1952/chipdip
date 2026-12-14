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

test('cancel real CMake build with live compiler descendant', {timeout:240000},async()=>{
 const {detectToolchain}=require('../packages/build-engine/toolchain.cjs');
 const t=await detectToolchain();assert.ok(t.ready,JSON.stringify(t.issues));
 const cwd=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-compiler-cancel-'));const ac=new AbortController();let pending;
 const {execFileSync,execFile}=require('node:child_process');
 const execAsync=require('node:util').promisify(execFile);
 const snapshot=async()=>{
 if(process.platform==='win32'){
 const ps=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
 const command="$ErrorActionPreference='Stop'; $rows=@(Get-CimInstance -Query 'SELECT ProcessId,ParentProcessId,Name,CreationDate FROM Win32_Process' -OperationTimeoutSec 10 | Select-Object ProcessId,ParentProcessId,Name,@{Name='Created';Expression={if($_.CreationDate){$_.CreationDate.ToUniversalTime().Ticks.ToString()}}}); ConvertTo-Json -InputObject $rows -Compress";
 let raw;for(let attempt=0;attempt<2;attempt++){
  try{raw=(await execAsync(ps,['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',timeout:15000,maxBuffer:4*1024*1024,windowsHide:true})).stdout;break;}
  catch(e){if(attempt||!(e.killed||e.code==='ETIMEDOUT'))throw e;console.warn('Retrying timed-out compiler process snapshot once');}
 }
 return JSON.parse(raw).map(p=>({pid:p.ProcessId,ppid:p.ParentProcessId,name:p.Name,created:p.Created||null}));
 }
 return execFileSync('/bin/ps',['-axo','pid=,ppid=,comm='],{encoding:'utf8'}).trim().split('\n').map(l=>{const m=l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/);return m?{pid:+m[1],ppid:+m[2],name:path.basename(m[3])}:null;}).filter(Boolean);
 };
 const descendants=rows=>{const ids=new Set([process.pid]);let changed=true;while(changed){changed=false;for(const p of rows)if(ids.has(p.ppid)&&!ids.has(p.pid)){ids.add(p.pid);changed=true;}}return rows.filter(p=>ids.has(p.pid)&&/^(cl(?:\.exe)?|clang(?:\+\+)?(?:-\d+)?|g\+\+(?:-\d+)?|cc1plus|c\+\+)$/i.test(p.name));};
 try{
 const opts=[],tools=t.tools;if(tools.visualStudio){const major=Number(tools.visualStudio.version.split('.')[0]);opts.push('-G',major===17?'Visual Studio 17 2022':'Visual Studio 18 2026','-A',process.arch==='arm64'?'ARM64':'x64','-DCMAKE_GENERATOR_INSTANCE='+tools.visualStudio.path);}
 if(tools.compiler)opts.push('-DCMAKE_CXX_COMPILER='+tools.compiler.path);if(tools.sdk)opts.push('-DCMAKE_OSX_SYSROOT='+tools.sdk.path);
 // Many independent translation units keep actual compiler work active without external code.
 const sources=Array.from({length:80},(_,i)=>'unit'+i+'.cpp');
 await fs.writeFile(path.join(cwd,'CMakeLists.txt'),'cmake_minimum_required(VERSION 3.20)\nproject(cancel_probe LANGUAGES CXX)\nadd_library(probe STATIC '+sources.join(' ')+')\ntarget_compile_features(probe PRIVATE cxx_std_20)\n');
 for(let i=0;i<sources.length;i++)await fs.writeFile(path.join(cwd,sources[i]),'#include <regex>\n#include <iostream>\n#include <map>\nint f'+i+'(){std::regex r("a+");return std::regex_match("aaa",r);}\n');
 const build=path.join(cwd,'build');const configured=await runStage(tools.cmake.path,['-S',cwd,'-B',build,'-DCMAKE_BUILD_TYPE=Release',...opts],{cwd});assert.ok(configured.ok,configured.log);
 pending=runStage(tools.cmake.path,['--build',build,'--config','Release','--parallel','2'],{cwd,signal:ac.signal});
 let live=[];for(let i=0;i<60&&!live.length;i++){await new Promise(r=>setTimeout(r,100));live=descendants(await snapshot());}
 assert.ok(live.length,'no actual compiler descendant observed');console.log('Observed compiler descendants',JSON.stringify(live));ac.abort();const result=await pending;assert.equal(result.reason,'cancelled');
 await new Promise(r=>setTimeout(r,1500));const remaining=await snapshot();for(const p of live){const still=remaining.find(x=>x.pid===p.pid&&x.name===p.name&&(!x.created||!p.created||x.created===p.created));if(still&&process.platform==='linux'){const stat=await fs.readFile('/proc/'+p.pid+'/stat','utf8').catch(()=> '');assert.ok(!stat||/\) Z /.test(stat),'compiler survived cancellation');}else assert.ok(!still,'compiler survived cancellation: '+p.pid);}
 }finally{ac.abort();if(pending)await pending;await fs.rm(cwd,{recursive:true,force:true});}
});
