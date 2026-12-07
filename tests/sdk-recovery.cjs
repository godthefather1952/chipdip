'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {recoverCache}=require('../packages/build-engine/sdk-recovery.cjs'),{verifyContent,stripGit}=require('../packages/build-engine/sdk-integrity.cjs');
(async()=>{const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-recovery-')),sdk=path.join(root,'sdk');let attempts=0;
 const manifest={schema:1,files:{source:crypto.createHash('sha256').update('good').digest('hex')}};
 const verify=p=>verifyContent(p,manifest,{rejectGit:true});
 const fetch=async(value)=>{attempts++;const tmp=await fs.mkdtemp(path.join(root,'incoming-'));try{await fs.writeFile(path.join(tmp,'source'),value);await fs.mkdir(path.join(tmp,'.git'));await stripGit(tmp);await verify(tmp);await fs.rename(tmp,sdk);}finally{await fs.rm(tmp,{recursive:true,force:true});}};
 const acquire=()=>recoverCache(sdk,{verify,fetchClean:()=>fetch('good')});
 try{await acquire();await acquire();assert.equal(attempts,1);
 for(let i=0;i<4;i++){await fs.writeFile(path.join(sdk,'source'),'bad');await acquire();await verify(sdk);assert.ok((await fs.readdir(root)).filter(n=>n.startsWith('sdk.quarantine-')).length<=2);}
 await fs.mkdir(path.join(sdk,'.git'));await acquire();await verify(sdk);
 await fs.writeFile(path.join(sdk,'source'),'bad');const before=attempts;
 await assert.rejects(recoverCache(sdk,{verify,fetchClean:()=>fetch('bad')}),/content mismatch/);
 assert.equal(attempts,before+1);await assert.rejects(fs.stat(sdk),{code:'ENOENT'});
 assert.equal((await fs.readdir(root)).filter(n=>n.startsWith('incoming-')).length,0);
 console.log('PASS cache reuse, automatic recovery, metadata rejection, quarantine cap, invalid fresh download and one-attempt limit');
 }finally{await fs.rm(root,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
