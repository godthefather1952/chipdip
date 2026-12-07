'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {runStage}=require('./supervisor.cjs');
const {findExecutable}=require('./toolchain.cjs');
const SHA='bd98b31feff57a15989fcfab4cd86dc63382b1ac';
async function acquireSdk({signal,onLog,locked=false}={}){
 const release=locked?null:await require('./sdk-lock.cjs').lockSdk(path.join(os.homedir(),'.chipdip','sdk-cache'),{signal});
 try{
 const git=await findExecutable('git',(process.env.PATH||'').split(path.delimiter),process.platform);
 if(!git)throw Error('Missing Git');
 const root=path.join(os.homedir(),'.chipdip','sdk-cache');
 await fs.mkdir(root,{recursive:true,mode:0o700});
 const sdk=path.join(root,'audio-unit-'+SHA);
 const run=async(args)=>{const r=await runStage(git,['-c','core.autocrlf=false','-c','core.eol=lf','-c','core.hooksPath='+path.join(root,'disabled-hooks'),...args],{cwd:root,signal,timeout:300000,limit:1048576});if(!r.ok||r.truncated)throw Error('SDK Git operation failed: '+(r.reason||'output limit')+' '+r.log);return r.stdout.trimEnd();};
 const manifest=require('./trusted-sdk/audio-unit.json');
 if(manifest.revision!==SHA)throw Error('Trusted SDK revision mismatch');
 const verify=dir=>require('./sdk-integrity.cjs').verifyContent(dir,manifest,{rejectGit:true});
 return await require('./sdk-recovery.cjs').recoverCache(sdk,{signal,onLog,verify,fetchClean:async()=>{
 const tmp=await fs.mkdtemp(path.join(root,'incoming-'));
 try{
 await run(['clone','--no-checkout','https://github.com/apple/AudioUnitSDK.git',tmp]);
 await run(['-C',tmp,'config','core.autocrlf','false']);
 await run(['-C',tmp,'checkout','--detach',SHA]);
 await run(['-C',tmp,'submodule','update','--init','--recursive','--checkout','--jobs','2']);
 await require('./sdk-integrity.cjs').verifyContent(tmp,manifest);
 await require('./sdk-integrity.cjs').stripGit(tmp);
 await verify(tmp);
 if(signal?.aborted)throw Error('SDK recovery cancelled');
 await fs.rename(tmp,sdk);
 }finally{await fs.rm(tmp,{recursive:true,force:true});}
 }});
 }finally{if(release)await release();}
}
module.exports={acquireSdk,SHA};
