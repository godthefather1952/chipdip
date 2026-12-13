'use strict';
// Main-process only. Paths originate from the native file dialog, not renderer IPC.
const fs=require('node:fs/promises'),{constants}=require('node:fs');
const path=require('node:path'),{randomUUID}=require('node:crypto');
const {validate:validateV1}=require('./project.cjs');
const {normalize}=require('./module-registry.cjs');
const MAX_PROJECT_BYTES=1000000;
const {decodeDocument,encodeDocument}=require('./graph-document.cjs');
const validateProject=p=>{
 if(p&&Object.hasOwn(p,'schema')){const {project,session}=decodeDocument(p);return encodeDocument(project,session);}
 return p?.version===2?normalize(p):validateV1(p);
};
const sameFile=(a,b)=>a.dev===b.dev&&a.ino===b.ino;
const unchanged=(a,b)=>sameFile(a,b)&&a.size===b.size&&a.mtimeNs===b.mtimeNs&&a.ctimeNs===b.ctimeNs;
function regular(s){if(!s.isFile()||s.isSymbolicLink())throw Error('Project must be a regular file');return s;}
function checkPath(file){if(typeof file!=='string'||!path.isAbsolute(file))throw Error('Invalid project path');}
function createProjectStore(io=fs){
 async function statOrMissing(file){try{return regular(await io.lstat(file,{bigint:true}));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
 async function readProject(file){
  checkPath(file);
  const before=await statOrMissing(file);
  if(!before)throw Error('Project not found');
  if(before.size>BigInt(MAX_PROJECT_BYTES))throw Error('Project too large');
  // O_NONBLOCK avoids hanging on a substituted FIFO on POSIX. Windows uses
  // pre/post identity checks instead of assuming O_NOFOLLOW support.
  const flags=constants.O_RDONLY|(process.platform==='win32'?0:((constants.O_NOFOLLOW||0)|(constants.O_NONBLOCK||0)));
  const handle=await io.open(file,flags);
  try{
   const opened=regular(await handle.stat({bigint:true}));
   if(!unchanged(before,opened))throw Error('Project changed while opening');
   const data=Buffer.alloc(MAX_PROJECT_BYTES+1);
   let n=0;
   while(n<data.length){const {bytesRead}=await handle.read(data,n,data.length-n,null);if(!bytesRead)break;n+=bytesRead;}
   if(n>MAX_PROJECT_BYTES)throw Error('Project too large');
   const after=regular(await handle.stat({bigint:true})),named=await statOrMissing(file);
   if(!named||!unchanged(opened,after)||!unchanged(after,named)||BigInt(n)!==after.size)throw Error('Project changed while reading');
   const json=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(data.subarray(0,n));
   return validateProject(JSON.parse(json));
  }finally{await handle.close();}
 }
 async function saveProject(file,input){
  checkPath(file);
  const project=validateProject(input),data=Buffer.from(JSON.stringify(project,null,2),'utf8');
  if(data.length>MAX_PROJECT_BYTES)throw Error('Project too large');
  const before=await statOrMissing(file);
  const tmp=path.join(path.dirname(file),'.chipdip-'+randomUUID()+'.tmp');
  let owned=false,handle;
  try{
   handle=await io.open(tmp,'wx',0o600);owned=true;
   await handle.writeFile(data);await handle.sync();await handle.close();handle=undefined;
   const now=await statOrMissing(file);
   if(before?(!now||!unchanged(before,now)):now!==null)throw Error('Project changed while saving');
   // Never unlink the destination as a fallback. A failed rename leaves the
   // previous document intact; temp file is in the same directory/filesystem.
   await io.rename(tmp,file);owned=false;
  }finally{
   try{if(handle)await handle.close();}finally{if(owned)await io.rm(tmp,{force:true});}
  }
  return project;
 }
 return Object.freeze({readProject,saveProject});
}
module.exports={createProjectStore,validateProject,MAX_PROJECT_BYTES};
