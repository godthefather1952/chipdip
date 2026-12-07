'use strict';
const {spawn}=require('node:child_process'),fs=require('node:fs/promises'),path=require('node:path');
const {setTimeout:wait}=require('node:timers/promises');
async function lockSdk(root,{signal,timeout=120000}={}){
 await fs.mkdir(root,{recursive:true,mode:0o700});
 if(!(await fs.lstat(root)).isDirectory())throw Error('Invalid SDK cache root');
 const helper=path.resolve(__dirname,'../../build/native/bin/chipdip-sdk-lock'+(process.platform==='win32'?'.exe':''));
 const end=Date.now()+timeout;
 for(;;){
 if(signal?.aborted)throw Error('SDK lock cancelled');
 const child=spawn(helper,[path.join(root,'.sdk-lock')],{windowsHide:true,stdio:['pipe','pipe','ignore']});
 child.stdin.on('error',()=>{});
 let ready=false,output='';
 const closed=new Promise(resolve=>{child.once('error',()=>resolve(-1));child.once('close',resolve);});
 const acquired=await new Promise(resolve=>{
 const timer=setTimeout(()=>{child.kill();resolve(false);},Math.max(1,end-Date.now()));
 const abort=()=>{child.kill();resolve(false);};
 signal?.addEventListener('abort',abort,{once:true});
 const finish=v=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);resolve(v);};
 child.stdout.on('data',b=>{output+=b;if(output.includes('LOCKED\n')||output.includes('LOCKED\r\n')){ready=true;finish(true);}});
 closed.then(()=>finish(false));
 if(signal?.aborted)abort();
 });
 if(acquired&&ready){
 const lost=new AbortController();let releasing=false;
 closed.then(code=>{if(!releasing)lost.abort(Error('SDK lock helper exited unexpectedly: '+code));});
 const release=async()=>{releasing=true;child.stdin.end();if(await closed!==0)throw Error('SDK lock helper failed');};
 release.signal=lost.signal;
 release.helperPid=child.pid;
 release.assertHeld=()=>{if(lost.signal.aborted||child.exitCode!==null||child.signalCode!==null)throw Error('SDK lock ownership lost');};
 return release;
 }
 const code=await closed;
 if(signal?.aborted)throw Error('SDK lock cancelled');
 if(Date.now()>=end)throw Error('SDK lock timeout');
 if(code!==3)throw Error('SDK lock helper failed: '+code);
 await wait(Math.min(100,Math.max(1,end-Date.now())),undefined,{signal});
 }
}
module.exports={lockSdk};
