'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {validate:validateV1}=require('../project-engine/project.cjs'),{normalize}=require('../project-engine/module-registry.cjs');
const validate=p=>p?.version===2?normalize(p):validateV1(p);
const LIMIT=200,MAX_BYTES=2*1024*1024;
function label(value){
 if(typeof value!=='string'||!value.trim()||value.trim().length>80||/[\x00-\x1f\x7f]/.test(value))throw Error('Invalid preset name');
 return value.trim();
}
function clean(r){
 if(!r||typeof r.id!=='string'||!/^[a-f0-9-]{36}$/.test(r.id)||r.version!==1||r.source!=='user-project-snapshot'||typeof r.createdAt!=='string'||!Number.isFinite(Date.parse(r.createdAt)))throw Error('Invalid preset record');
 return {version:1,id:r.id,name:label(r.name),source:'user-project-snapshot',createdAt:r.createdAt,project:validate(r.project)};
}
function presetStore(file){
 let tail=Promise.resolve();
 async function read(){
  try{
   const stat=await fs.stat(file);if(!stat.isFile()||stat.size>MAX_BYTES)throw Error('Invalid preset library size');
   const raw=await fs.readFile(file,'utf8');if(Buffer.byteLength(raw)>MAX_BYTES)throw Error('Invalid preset library size');
   const rows=JSON.parse(raw);if(!Array.isArray(rows)||rows.length>LIMIT)throw Error('Invalid preset library');
   const entries=rows.map(clean);if(new Set(entries.map(r=>r.id)).size!==entries.length)throw Error('Duplicate preset ID');return entries;
  }catch(e){if(e.code==='ENOENT')return [];throw e;}
 }
 function mutate(fn){
  const job=tail.then(async()=>{
   const rows=fn(await read()).map(clean);if(rows.length>LIMIT)throw Error('Preset library is full; remove a preset first');
   const body=JSON.stringify(rows,null,2);if(Buffer.byteLength(body)>MAX_BYTES)throw Error('Preset library is full');
   await fs.mkdir(path.dirname(file),{recursive:true});const tmp=file+'.'+randomUUID()+'.tmp';
   try{await fs.writeFile(tmp,body,{mode:0o600,flag:'wx'});await fs.rename(tmp,file);}finally{await fs.rm(tmp,{force:true});}
   return rows;
  });tail=job.catch(()=>{});return job;
 }
 return {
  list:async()=>{await tail;return read();},
  save:(name,project)=>{const entry=clean({version:1,id:randomUUID(),name,source:'user-project-snapshot',createdAt:new Date().toISOString(),project});return mutate(rows=>[entry,...rows]);},
  remove:id=>{if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid preset ID');return mutate(rows=>rows.filter(r=>r.id!==id));}
 };
}
module.exports={presetStore};
