'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{randomUUID}=require('node:crypto');
const LIMIT=100,MAX_REGISTRY=32*1024*1024;
function publicRecord(r){const {path:privatePath,...visible}=r;return visible;}
function registry(file){
 let tail=Promise.resolve();
 async function read(){
  try{const stat=await fs.stat(file);if(stat.size>MAX_REGISTRY)throw Error('Plugin registry exceeds limit');
   const rows=JSON.parse(await fs.readFile(file,'utf8'));if(!Array.isArray(rows)||rows.length>LIMIT||rows.some(r=>!r||typeof r.id!=='string'||typeof r.path!=='string'))throw Error('Invalid plugin registry');return rows;
  }catch(e){if(e.code==='ENOENT')return [];throw e;}
 }
 function mutate(fn){
  const task=tail.then(async()=>{
   const rows=fn(await read()),tmp=file+'.'+randomUUID()+'.tmp';
   await fs.mkdir(path.dirname(file),{recursive:true});const body=JSON.stringify(rows,null,2);
   if(Buffer.byteLength(body)>MAX_REGISTRY)throw Error('Plugin registry exceeds limit');
   try{await fs.writeFile(tmp,body,{mode:0o600,flag:'wx'});await fs.rename(tmp,file);}finally{await fs.rm(tmp,{force:true});}
   return rows.map(publicRecord);
  });tail=task.catch(()=>{});return task;
 }
 return {list:async()=>{await tail;return (await read()).map(publicRecord);},upsert:r=>mutate(rows=>[r,...rows.filter(x=>x.id!==r.id)].slice(0,LIMIT)),remove:id=>{if(typeof id!=='string'||!(/^[a-f0-9]{64}$/).test(id))throw Error('Invalid plugin id');return mutate(rows=>rows.filter(x=>x.id!==id));}};
}
module.exports={registry};
