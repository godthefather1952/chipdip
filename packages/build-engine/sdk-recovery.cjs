'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
// Caller must hold exclusive cache ownership and provide trusted verification.
async function recoverCache(sdk,{verify,fetchClean,signal,onLog=()=>{}}){
 const root=path.dirname(sdk),prefix=path.basename(sdk)+'.quarantine-';
 const check=()=>{if(signal?.aborted)throw Error('SDK recovery cancelled');};
 check();
 try{await verify(sdk);return sdk;}catch(e){
 check();onLog('SDK cache verification failed: '+e.message);
 let exists=true;try{await fs.lstat(sdk);}catch(err){if(err.code!=='ENOENT')throw err;exists=false;}
 if(exists){
 const name=prefix+String(Date.now()).padStart(13,'0')+'-'+crypto.randomUUID();
 await fs.rename(sdk,path.join(root,name));onLog('SDK cache quarantined: '+name);
 }
 const old=(await fs.readdir(root)).filter(n=>n.startsWith(prefix)&&/^\d{13}-[a-f0-9-]{36}$/.test(n.slice(prefix.length))).sort().reverse();
 for(const n of old.slice(2))await fs.rm(path.join(root,n),{recursive:true,force:true});
 check();onLog('Fetching pinned SDK revision (one recovery attempt)');
 await fetchClean();check();await verify(sdk);onLog('SDK cache verified after recovery');return sdk;
 }
}
module.exports={recoverCache};
