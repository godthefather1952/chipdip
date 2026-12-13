'use strict';
// Main-process only. App-managed restore points and corruption recovery for
// CHIPDIP project files. Builds on project-store.cjs (C1.01): every project
// byte written or read goes through its validated, bounded, atomic save/read.
//
// Layout (all inside the app-managed root, e.g. <userData>/recovery-v1):
//   <root>/<sha256(project path)>/<15-digit ms>-<sha256(bytes)>.chipdip  restore point
//   <root>/<sha256(project path)>/corrupt-<15-digit ms>.bin            quarantined damaged file
// Retention: MAX_REVISIONS restore points and MAX_QUARANTINE quarantined files
// per project, MAX_PROJECTS project folders (least recently written pruned).
// Pruning only unlinks regular files whose names match the patterns above and
// only removes a project folder with rmdir (never recursive), so nothing the
// app did not create is ever deleted, and nothing outside the root is touched.
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {createProjectStore,validateProject,MAX_PROJECT_BYTES}=require('./project-store.cjs');
const MAX_REVISIONS=10,MAX_PROJECTS=32,MAX_QUARANTINE=2,MAX_QUARANTINE_BYTES=2*1024*1024;
const REVISION=/^(\d{15})-([0-9a-f]{64})$/,REVISION_FILE=/^(\d{15})-([0-9a-f]{64})\.chipdip$/,QUARANTINE_FILE=/^corrupt-\d{15}\.bin$/,KEY=/^[0-9a-f]{64}$/,TEMP_FILE=/^\.tmp-[0-9a-f-]{36}$/;
const RETRY_CODES=new Set(['EPERM','EACCES','EBUSY']);
const sha256=data=>crypto.createHash('sha256').update(data).digest('hex');
const canonical=project=>Buffer.from(JSON.stringify(project,null,2),'utf8');
const stamp=ms=>String(ms).padStart(15,'0');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function checkRevisionId(id){if(typeof id!=='string'||!REVISION.test(id))throw Error('Invalid restore point');return id;}
function checkProjectPath(file){if(typeof file!=='string'||!path.isAbsolute(file)||file.includes('\0'))throw Error('Invalid project path');}

function createRecoveryStore({root,io=fs,platform=process.platform,now=Date.now}={}){
 if(typeof root!=='string'||!path.isAbsolute(root))throw Error('Recovery root must be absolute');
 root=path.resolve(root);
 // Windows: antivirus/indexers can briefly hold a handle on the destination,
 // making MoveFileEx fail with EPERM/EACCES/EBUSY. Retry briefly; never fall
 // back to unlink-then-rename, which would open a window with no project file.
 async function rename(from,to){
  for(let attempt=0;;attempt++){
   try{return await io.rename(from,to);}catch(e){if(!RETRY_CODES.has(e.code)||attempt>=4)throw e;await sleep(25*(attempt+1));}
  }
 }
 const store=createProjectStore({...io,rename});
 async function fsyncDir(dir){
  if(platform==='win32')return; // Directory handles cannot be fsynced on Windows.
  let h;try{h=await io.open(dir,'r');await h.sync();}catch{/* best effort */}finally{if(h)await h.close().catch(()=>{});}
 }
 async function ownedDir(dir){
  await io.mkdir(dir,{recursive:true,mode:0o700});
  const s=await io.lstat(dir);
  if(!s.isDirectory()||s.isSymbolicLink())throw Error('Recovery folder must be a real directory');
  return dir;
 }
 async function keyFor(file){
  checkProjectPath(file);
  let dir=path.dirname(path.resolve(file));
  try{dir=await io.realpath(dir);}catch(e){if(e.code!=='ENOENT')throw e;}
  let id=path.join(dir,path.basename(file));if(platform==='win32')id=id.toLowerCase();
  return sha256(id);
 }
 async function projectDir(file,create=false){
  const key=await keyFor(file),dir=path.join(root,key);
  if(path.dirname(dir)!==root)throw Error('Recovery path escaped its folder');
  if(create){await ownedDir(root);return ownedDir(dir);}
  try{const s=await io.lstat(dir);if(!s.isDirectory()||s.isSymbolicLink())throw Error('Recovery folder must be a real directory');}catch(e){if(e.code==='ENOENT')return null;throw e;}
  return dir;
 }
 // Regular files in an owned folder whose names match `pattern`, newest first.
 async function owned(dir,pattern){
  const names=(await io.readdir(dir)).filter(n=>pattern.test(n)).sort().reverse(),files=[];
  for(const name of names){const s=await io.lstat(path.join(dir,name));if(s.isFile()&&!s.isSymbolicLink())files.push(name);}
  return files;
 }
 async function prune(dir,pattern,keep){for(const name of (await owned(dir,pattern)).slice(keep))await io.unlink(path.join(dir,name));}
 async function pruneProjects(current){
  const folders=[];
  for(const name of await io.readdir(root)){
   if(!KEY.test(name)||name===current)continue;
   const s=await io.lstat(path.join(root,name));
   if(s.isDirectory()&&!s.isSymbolicLink())folders.push({name,mtime:s.mtimeMs});
  }
  folders.sort((a,b)=>b.mtime-a.mtime||(a.name<b.name?-1:1));
  for(const {name} of folders.slice(MAX_PROJECTS-1)){
   const dir=path.join(root,name);
   for(const pattern of [REVISION_FILE,QUARANTINE_FILE,TEMP_FILE])for(const f of await owned(dir,pattern))await io.unlink(path.join(dir,f));
   // rmdir, not rm -r: a folder holding anything we did not create is kept.
   await io.rmdir(dir).catch(e=>{if(e.code!=='ENOTEMPTY'&&e.code!=='EEXIST'&&e.code!=='ENOENT')throw e;});
  }
 }
 async function atomicWrite(dir,name,data){
  const tmp=path.join(dir,'.tmp-'+crypto.randomUUID());let handle,pending=false;
  try{
   handle=await io.open(tmp,'wx',0o600);pending=true;
   await handle.writeFile(data);await handle.sync();await handle.close();handle=undefined;
   await rename(tmp,path.join(dir,name));pending=false;
   await fsyncDir(dir);
  }finally{try{if(handle)await handle.close();}finally{if(pending)await io.rm(tmp,{force:true});}}
 }
 async function readRevision(dir,id){
  checkRevisionId(id);
  const file=path.join(dir,id+'.chipdip');
  if(path.dirname(file)!==dir)throw Error('Recovery path escaped its folder');
  const project=await store.readProject(file);
  // The name carries the hash of the exact bytes written. A restore point that
  // still parses but was altered (bit rot, partial copy) is rejected.
  if(sha256(canonical(project))!==REVISION.exec(id)[2])throw Error('Restore point is damaged');
  return project;
 }
 async function recordRevision(file,project){
  const dir=await projectDir(file,true),data=canonical(project),hash=sha256(data);
  const existing=await owned(dir,REVISION_FILE);
  const newest=existing[0]&&REVISION_FILE.exec(existing[0]);
  if(newest&&newest[2]===hash)return newest[0].slice(0,-'.chipdip'.length);
  const id=stamp(Math.max(now(),newest?Number(newest[1])+1:0))+'-'+hash;
  await atomicWrite(dir,id+'.chipdip',data);
  await prune(dir,REVISION_FILE,MAX_REVISIONS);
  await pruneProjects(path.basename(dir));
  return id;
 }
 async function describe(dir,name){
  const id=name.slice(0,-'.chipdip'.length),savedAt=new Date(Number(REVISION_FILE.exec(name)[1])).toISOString();
  try{const doc=await readRevision(dir,id),p=doc.schema==='chipdip.graph-project.v1'?doc.project:doc;return {id,savedAt,valid:true,name:p.name,version:p.version,modules:p.modules.length};}
  catch(e){return {id,savedAt,valid:false,error:String(e.message||e).slice(0,200)};}
 }
 async function listRevisions(file){
  const dir=await projectDir(file);if(!dir)return [];
  const names=(await owned(dir,REVISION_FILE)).slice(0,MAX_REVISIONS),out=[];
  for(const name of names)out.push(await describe(dir,name));
  return out;
 }
 async function currentValid(file){try{return await store.readProject(file);}catch{return null;}}
 // Save: (1) validate, (2) keep the valid on-disk version as a restore point,
 // (3) record the new version as a restore point BEFORE replacing the file, so
 // an interrupted save still leaves the intended state recoverable, (4) atomic
 // replace via project-store. Invalid input throws before anything is written.
 async function saveProject(file,input){
  checkProjectPath(file);
  const project=validateProject(input);
  if(canonical(project).length>MAX_PROJECT_BYTES)throw Error('Project too large');
  const previous=await currentValid(file);
  if(previous)await recordRevision(file,previous);
  await recordRevision(file,project);
  const saved=await store.saveProject(file,project);
  await fsyncDir(path.dirname(path.resolve(file)));
  return saved;
 }
 // Open never writes. A damaged or unreadable file returns the restore points
 // instead of throwing, so the caller can offer the last valid revision.
 async function openProject(file){
  checkProjectPath(file);
  let project;
  try{project=await store.readProject(file);}
  catch(e){return {status:'recovery',error:String(e.message||e).slice(0,200),revisions:(await listRevisions(file)).filter(r=>r.valid)};}
  const result={status:'ok',project};
  const dir=await projectDir(file);
  if(dir){
   const [newest]=await owned(dir,REVISION_FILE);
   if(newest){
    const m=REVISION_FILE.exec(newest),s=await io.stat(file);
    // Newest restore point is newer than the file and differs: a save was
    // interrupted after recording it but before the file was replaced.
    if(m[2]!==sha256(canonical(project))&&Number(m[1])>s.mtimeMs){const r=await describe(dir,newest);if(r.valid)result.newerRevision=r;}
   }
  }
  return result;
 }
 async function quarantine(file,dir){
  let s;try{s=await io.lstat(file);}catch(e){if(e.code==='ENOENT')return;throw e;}
  if(!s.isFile()||s.isSymbolicLink())throw Error('Project must be a regular file');
  if(s.size>MAX_QUARANTINE_BYTES)throw Error('Damaged project is too large to preserve; move it aside before restoring');
  const target=path.join(dir,'corrupt-'+stamp(now())+'.bin');
  await io.copyFile(file,target,fs.constants?.COPYFILE_EXCL??1);
  await prune(dir,QUARANTINE_FILE,MAX_QUARANTINE);
 }
 // Restore: verified restore point -> preserve what is on disk (valid: as a
 // restore point; damaged: byte copy in quarantine) -> atomic replace.
 async function restoreRevision(file,id){
  checkProjectPath(file);checkRevisionId(id);
  const dir=await projectDir(file);if(!dir)throw Error('No restore points for this project');
  const project=await readRevision(dir,id);
  const current=await currentValid(file);
  if(current)await recordRevision(file,current);else await quarantine(file,dir);
  await recordRevision(file,project); // newest restore point == restored file
  const saved=await store.saveProject(file,project);
  await fsyncDir(path.dirname(path.resolve(file)));
  return saved;
 }
 // Read-only comparison of two verified restore points. The renderer never supplies a path.
 async function compareRevisions(file,leftId,rightId){
  checkProjectPath(file);checkRevisionId(leftId);checkRevisionId(rightId);
  const dir=await projectDir(file);if(!dir)throw Error('No restore points for this project');
  const left=await readRevision(dir,leftId),right=await readRevision(dir,rightId);
  return require('./revision-diff.cjs').compareDocuments(left,right);
 }
 return Object.freeze({saveProject,openProject,listRevisions,restoreRevision,recordRevision,compareRevisions});
}
module.exports={createRecoveryStore,checkRevisionId,MAX_REVISIONS,MAX_PROJECTS,MAX_QUARANTINE};
