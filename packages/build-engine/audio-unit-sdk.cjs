'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {runStage}=require('./supervisor.cjs');
const {findExecutable}=require('./toolchain.cjs');
const SHA='bd98b31feff57a15989fcfab4cd86dc63382b1ac';
async function acquireSdk({signal}={}){
 const git=await findExecutable('git',(process.env.PATH||'').split(path.delimiter),process.platform);
 if(!git)throw Error('Missing Git');
 const root=path.join(os.homedir(),'.chipdip','sdk-cache');
 await fs.mkdir(root,{recursive:true,mode:0o700});
 const sdk=path.join(root,'audio-unit-'+SHA);
 const run=async(args)=>{const r=await runStage(git,['-c','core.autocrlf=false','-c','core.eol=lf','-c','core.hooksPath='+path.join(root,'disabled-hooks'),...args],{cwd:root,signal,timeout:300000,limit:1048576});if(!r.ok||r.truncated)throw Error('SDK Git operation failed: '+(r.reason||'output limit')+' '+r.log);return r.stdout.trimEnd();};
 async function verify(dir){
 if(!(await fs.lstat(dir)).isDirectory())throw Error('SDK cache is not a directory');
 if(await run(['-C',dir,'rev-parse','HEAD'])!==SHA)throw Error('SDK revision mismatch');
 const sub=await run(['-C',dir,'submodule','status','--recursive']);
 if(sub&&sub.split(/\r?\n/).some(l=>!/^ [0-9a-f]{40} /.test(l)))throw Error('SDK submodule revision mismatch');
 if(await run(['-C',dir,'status','--porcelain','--untracked-files=all','--ignored','--ignore-submodules=none']))throw Error('SDK cache has modified or extra files');
 for(const row of (sub?sub.split(/\r?\n/):[])){
 const m=row.match(/^ ([0-9a-f]{40}) (.+?)(?: \([^)]*\))?$/);
 if(!m)throw Error('Invalid submodule record');
 const child=path.resolve(dir,m[2]);if(!child.startsWith(dir+path.sep))throw Error('Invalid submodule path');
 if(await run(['-C',child,'rev-parse','HEAD'])!==m[1])throw Error('Submodule HEAD mismatch');
 if(await run(['-C',child,'status','--porcelain','--untracked-files=all','--ignored','--ignore-submodules=none']))throw Error('Modified submodule');
 }
 }
 try{await fs.lstat(sdk);}catch(e){if(e.code!=='ENOENT')throw e;
 const tmp=await fs.mkdtemp(path.join(root,'incoming-'));
 try{await run(['clone','--no-checkout','https://github.com/apple/AudioUnitSDK.git',tmp]);await run(['-C',tmp,'config','core.autocrlf','false']);await run(['-C',tmp,'checkout','--detach',SHA]);await run(['-C',tmp,'submodule','update','--init','--recursive','--checkout','--jobs','2']);await verify(tmp);
 try{await fs.rename(tmp,sdk);}catch(e){if(!['EEXIST','ENOTEMPTY','EPERM'].includes(e.code))throw e;await verify(sdk);}
 }finally{await fs.rm(tmp,{recursive:true,force:true});}
 }
 await verify(sdk);return sdk;
}
module.exports={acquireSdk,SHA};
