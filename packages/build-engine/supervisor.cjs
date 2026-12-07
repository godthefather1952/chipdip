'use strict';
const {spawn}=require('node:child_process');
const path=require('node:path');
const {nativeExecutable}=require('./resources.cjs');
function environment(workspace){
 const env={PATH:(process.env.PATH||'').split(path.delimiter).filter(p=>path.isAbsolute(p)).join(path.delimiter),LANG:'C',LC_ALL:'C',TEMP:workspace,TMP:workspace,TMPDIR:workspace};
 for(const k of ['SystemRoot','WINDIR','SystemDrive','ProgramFiles','ProgramFiles(x86)','ProgramData','LOCALAPPDATA','USERPROFILE','HOME'])if(process.env[k])env[k]=process.env[k];
 return env;
}
// Internal only: callers must supply verified local tools and fixed arguments.
// Windows helper assigns a suspended child to a kill-on-close Job Object.
function runStage(file,args,{cwd,signal,timeout=120000,limit=65536}={}){
 if(!path.isAbsolute(file)||!path.isAbsolute(cwd)||!Array.isArray(args)||args.some(a=>typeof a!=='string'||a.includes('\0')))throw Error('invalid internal build command');
 if(!Number.isSafeInteger(timeout)||timeout<1||timeout>600000||!Number.isSafeInteger(limit)||limit<1||limit>1048576)throw Error('invalid limits');
 return new Promise(resolve=>{
 let log=Buffer.alloc(0),stdout=Buffer.alloc(0),stderr=Buffer.alloc(0),truncated=false,reason=null,closed=false,termination=Promise.resolve(),timer;
 if(signal?.aborted){resolve({ok:false,reason:'cancelled',log:'',truncated:false});return;}
 let helper;
 if(process.platform==='win32'){try{helper=nativeExecutable('chipdip-job');}catch(e){resolve({ok:false,reason:'spawn-failed',log:e.message,stdout:'',stderr:e.message,truncated:false});return;}}
 const child=spawn(process.platform==='win32'?helper:file,process.platform==='win32'?[file,...args]:args,{cwd,env:environment(cwd),shell:false,windowsHide:true,detached:process.platform!=='win32',stdio:['ignore','pipe','pipe']});
 const append=b=>{const left=limit-log.length;if(b.length>left)truncated=true;if(left>0)log=Buffer.concat([log,b.subarray(0,left)]);};
 child.stdout.on('data',b=>{const n=Math.max(0,limit-stdout.length);stdout=Buffer.concat([stdout,b.subarray(0,n)]);append(b);});child.stderr.on('data',b=>{const n=Math.max(0,limit-stderr.length);stderr=Buffer.concat([stderr,b.subarray(0,n)]);append(b);});
 const stop=why=>{if(reason||closed)return;reason=why;
 if(!child.pid)return;
 if(process.platform==='win32'){
 child.kill('SIGKILL');
 }else{try{process.kill(-child.pid,'SIGKILL');}catch{child.kill('SIGKILL');}}
 };
 const abort=()=>stop('cancelled');signal?.addEventListener('abort',abort,{once:true});
 timer=setTimeout(()=>stop('timeout'),timeout);
 child.once('error',()=>{reason=reason||'spawn-failed';});
 child.once('close',async(code)=>{closed=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);await termination;resolve({ok:code===0&&!reason,reason:reason||(code===0?null:'exit-failed'),code,log:log.toString('utf8'),stdout:stdout.toString('utf8'),stderr:stderr.toString('utf8'),truncated});});
 if(signal?.aborted)abort();
 });
}
module.exports={runStage};
