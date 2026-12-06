'use strict';
// Internal trusted-template worker. No renderer or arbitrary source entry point.
const {spawn}=require('node:child_process');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
function environment(workspace){
 const env={PATH:(process.env.PATH||'').split(path.delimiter).filter(p=>path.isAbsolute(p)).join(path.delimiter),LANG:'C',LC_ALL:'C',TEMP:workspace,TMP:workspace,TMPDIR:workspace};
 for(const k of ['SystemRoot','WINDIR','SystemDrive','ProgramFiles','ProgramFiles(x86)','ProgramData','LOCALAPPDATA','USERPROFILE','HOME'])if(process.env[k])env[k]=process.env[k];
 return env;
}
// Internal only: callers must supply verified local tools and fixed arguments.
// Windows taskkill is best-effort tree termination, not a Job Object.
function runStage(file,args,{cwd,signal,timeout=120000,limit=65536}={}){
 if(!path.isAbsolute(file)||!path.isAbsolute(cwd)||!Array.isArray(args)||args.some(a=>typeof a!=='string'||a.includes('\0')))throw Error('invalid internal build command');
 if(!Number.isSafeInteger(timeout)||timeout<1||timeout>600000||!Number.isSafeInteger(limit)||limit<1||limit>1048576)throw Error('invalid limits');
 return new Promise(resolve=>{
 let log=Buffer.alloc(0),truncated=false,reason=null,closed=false,termination=Promise.resolve(),timer;
 if(signal?.aborted){resolve({ok:false,reason:'cancelled',log:'',truncated:false});return;}
 const child=spawn(file,args,{cwd,env:environment(cwd),shell:false,windowsHide:true,detached:process.platform!=='win32',stdio:['ignore','pipe','pipe']});
 const append=b=>{const left=limit-log.length;if(b.length>left)truncated=true;if(left>0)log=Buffer.concat([log,b.subarray(0,left)]);};
 child.stdout.on('data',append);child.stderr.on('data',append);
 const stop=why=>{if(reason||closed)return;reason=why;
 if(!child.pid)return;
 if(process.platform==='win32'){
 termination=new Promise(done=>{const killer=spawn(path.join(process.env.SystemRoot||'C:\\Windows','System32','taskkill.exe'),['/PID',String(child.pid),'/T','/F'],{shell:false,windowsHide:true,stdio:'ignore'});killer.once('error',()=>{child.kill();done();});killer.once('close',code=>{if(code!==0)child.kill();done();});});
 }else{try{process.kill(-child.pid,'SIGKILL');}catch{child.kill('SIGKILL');}}
 };
 const abort=()=>stop('cancelled');signal?.addEventListener('abort',abort,{once:true});
 timer=setTimeout(()=>stop('timeout'),timeout);
 child.once('error',()=>{reason=reason||'spawn-failed';});
 child.once('close',async(code)=>{closed=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);await termination;resolve({ok:code===0&&!reason,reason:reason||(code===0?null:'exit-failed'),code,log:log.toString('utf8'),truncated});});
 if(signal?.aborted)abort();
 });
}
async function buildTrustedProbe({signal,onProgress=()=>{}}={}){
 const {detectToolchain}=require('./toolchain.cjs');
 const toolchain=await detectToolchain();if(!toolchain.ready)return {ok:false,reason:'toolchain-unavailable',issues:toolchain.issues};
 if(signal?.aborted)return {ok:false,reason:'cancelled'};
 const cwd=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-build-'));
 try{
 await fs.writeFile(path.join(cwd,'CMakeLists.txt'),'cmake_minimum_required(VERSION 3.20)\nproject(chipdip_worker LANGUAGES CXX)\nadd_executable(probe main.cpp)\ntarget_compile_features(probe PRIVATE cxx_std_20)\n',{flag:'wx'});
 await fs.writeFile(path.join(cwd,'main.cpp'),'int main(){return 0;}\n',{flag:'wx'});
 const build=path.join(cwd,'build'),t=toolchain.tools,opts=[];
 if(t.visualStudio){const major=Number(t.visualStudio.version.split('.')[0]);opts.push('-G',major===17?'Visual Studio 17 2022':'Visual Studio 18 2026','-A',process.arch==='arm64'?'ARM64':process.arch==='ia32'?'Win32':'x64','-DCMAKE_GENERATOR_INSTANCE='+t.visualStudio.path);}
 if(t.compiler)opts.push('-DCMAKE_CXX_COMPILER='+t.compiler.path);
 if(t.sdk)opts.push('-DCMAKE_OSX_SYSROOT='+t.sdk.path);
 for(const [stage,args] of [['configure',['-S',cwd,'-B',build,'-DCMAKE_BUILD_TYPE=Release',...opts]],['compile',['--build',build,'--config','Release','--parallel','2']]]){
 onProgress(stage);const r=await runStage(t.cmake.path,args,{cwd,signal});if(!r.ok)return {...r,stage};}
 onProgress('validate');return await runStage(path.join(build,...(process.platform==='win32'?['Release','probe.exe']:['probe'])),[],{cwd,signal});
 }finally{await fs.rm(cwd,{recursive:true,force:true});}
}
module.exports={buildTrustedProbe,runStage};
