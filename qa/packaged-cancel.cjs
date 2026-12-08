'use strict';
// External QA only: observe actual OS processes, never replace the compiler or supervisor.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {execFile}=require('node:child_process'),{promisify}=require('node:util'),{setTimeout:wait}=require('node:timers/promises');
const exec=promisify(execFile);
async function snapshot(){
 if(process.platform==='win32'){
  const {stdout}=await exec('powershell.exe',['-NoProfile','-NonInteractive','-Command','Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name,CommandLine,@{Name="Created";Expression={if ($null -ne $_.CreationDate) { $_.CreationDate.ToUniversalTime().Ticks.ToString() }}} | ConvertTo-Json -Compress'],{maxBuffer:8*1024*1024,timeout:15000,windowsHide:true});
  return [].concat(JSON.parse(stdout)).map(p=>({pid:p.ProcessId,parent:p.ParentProcessId,created:p.Created,name:(p.Name||'').toLowerCase(),command:(p.Name||'')+' '+(p.CommandLine||'')}));
 }
 const {stdout}=await exec('/bin/ps',['-ax','-o','pid=','-o','ppid=','-o','command='],{maxBuffer:8*1024*1024,timeout:15000});
 return stdout.split('\n').map(l=>/^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(l)).filter(Boolean).map(m=>({pid:Number(m[1]),parent:Number(m[2]),command:m[3]}));
}
// Windows ParentProcessId is historical, not a lifetime-unique identity: an exited
// parent's PID can be reused by a newer compiler. Compare UTC creation ticks before
// following an edge and use the same identity to detect surviving tracked processes.
function creationTicks(p){
 assert(p&&typeof p.created==='string'&&/^\d+$/.test(p.created),'Missing Windows process creation time for PID '+p?.pid);
 return BigInt(p.created);
}
function descendants(rows,pid,platform=process.platform){
 const ids=new Set([pid]),byPid=new Map(rows.map(p=>[p.pid,p]));let changed=true;
 if(platform==='win32')creationTicks(byPid.get(pid));
 while(changed){changed=false;for(const p of rows)if(ids.has(p.parent)&&!ids.has(p.pid)){
  if(platform==='win32'&&creationTicks(p)<creationTicks(byPid.get(p.parent)))continue;
  ids.add(p.pid);changed=true;
 }}
 return rows.filter(p=>p.pid!==pid&&ids.has(p.pid));
}
function sameProcess(a,b,platform=process.platform){
 return a.pid===b.pid&&(platform==='win32'?creationTicks(a)===creationTicks(b):a.command===b.command);
}
async function cancelVst3({app,page,fixture,identity,folder,output}){
 const appPid=app.process().pid;
 const temp=await app.evaluate(()=>process.getBuiltinModule('os').tmpdir());
 const before=new Set(await fs.readdir(temp));
 const dest=path.join(output,folder);
 await page.evaluate(({fixture,identity,folder})=>{
  const state={stages:[],done:false,result:null,error:null};globalThis.__bc08CancelQA=state;
  const off=window.chipdip.onBuildStage(s=>state.stages.push(s));
  window.chipdip.startBuild(fixture,identity,folder,'vst3','ChDp','A001').then(r=>{state.result=r;},e=>{state.error=String(e);}).finally(()=>{off();state.done=true;});
 },{fixture,identity,folder});
 const deadline=Date.now()+600000;let tracked=[],workspace;
 while(Date.now()<deadline){
  const state=await page.evaluate(()=>globalThis.__bc08CancelQA);
  assert(!state.done,'Build finished before a live compiler could be cancelled: '+JSON.stringify(state));
  if(state.stages.includes('compile')){
   const rows=await snapshot(),tree=descendants(rows,appPid);
   const fresh=(await fs.readdir(temp)).filter(n=>n.startsWith('chipdip-vst3-')&&!before.has(n));
   assert(fresh.length<=1,'Ambiguous build workspace');
   const cmake=tree.find(p=>(process.platform!=='win32'||p.name==='cmake.exe')&&/cmake(?:\.exe)?["\s].*--build\b/i.test(p.command));
   if(cmake&&fresh.length===1){
    const children=descendants(rows,cmake.pid);
    const compiler=children.find(p=>process.platform==='win32'?['cl.exe','clang-cl.exe','clang.exe','clang++.exe'].includes(p.name):/(?:clang(?:\+\+)?|cc1plus|g\+\+|c\+\+|cl\.exe)(?:["\s]|$)/i.test(p.command));
    const lock=tree.find(p=>process.platform==='win32'?p.name==='chipdip-sdk-lock.exe':/chipdip-sdk-lock(?:\.exe)?(?:["\s]|$)/i.test(p.command));
    if(compiler&&lock){
     const wrapper=tree.find(p=>p.pid===cmake.parent&&(process.platform==='win32'?p.name==='chipdip-job.exe':/chipdip-job(?:\.exe)?(?:["\s]|$)/i.test(p.command)));
     if(process.platform==='win32')assert(wrapper,'Windows Job Object helper absent; CMake PID '+cmake.pid+' parent '+cmake.parent+'; tree '+JSON.stringify(tree.map(({pid,parent,name})=>({pid,parent,name}))));
     tracked=[...(wrapper?[wrapper]:[]),cmake,...children,lock];workspace=path.join(temp,fresh[0]);break;
    }
   }
  }
  await wait(250);
 }
 assert(tracked.length>0,'Did not observe a real compiler and SDK lock during compile');
 console.log('Observed live build processes: '+JSON.stringify(tracked.map(p=>({pid:p.pid,parent:p.parent,created:p.created,command:p.command.slice(0,300)}))));
 assert.equal(await page.evaluate(()=>window.chipdip.cancelBuild()),true);
 await page.waitForFunction(()=>globalThis.__bc08CancelQA.done,null,{timeout:60000});
 const state=await page.evaluate(()=>globalThis.__bc08CancelQA);
 assert.equal(state.error,null);assert.equal(state.result?.ok,false);assert.equal(state.result?.reason,'cancelled',JSON.stringify(state));assert.equal(state.result?.stage,'compile');
 await assert.rejects(fs.stat(dest),{code:'ENOENT'});await assert.rejects(fs.stat(workspace),{code:'ENOENT'});
 assert.deepEqual((await fs.readdir(temp)).filter(n=>n.startsWith('chipdip-vst3-')&&!before.has(n)),[]);
 const end=Date.now()+15000;let survivors=[];
 do{const rows=await snapshot();survivors=rows.filter(p=>tracked.some(t=>sameProcess(t,p)));if(!survivors.length)break;await wait(250);}while(Date.now()<end);
 assert.deepEqual(survivors,[],'Observed build processes survived cancellation');
 // Independent lock acquisition in the actual packaged main process, using the shipped helper.
 await app.evaluate(async ({app})=>{
  const path=process.getBuiltinModule('path'),req=process.getBuiltinModule('module').createRequire(path.join(app.getAppPath(),'package.json'));
  const release=await req('./packages/build-engine/sdk-lock.cjs').lockSdk(path.join(process.getBuiltinModule('os').homedir(),'.chipdip','sdk-cache'),{timeout:5000});
  try{release.assertHeld();}finally{await release();}
 });
 console.log('PASS real packaged VST3 cancellation: observed process tree terminated, workspace and destination removed, SDK lock reacquired');
 // Caller immediately retries the same format and destination through the production IPC.
}
module.exports={cancelVst3,descendants,sameProcess};
