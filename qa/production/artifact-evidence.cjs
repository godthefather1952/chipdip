'use strict';
// Offline, read-only QA helper for an explicitly selected trusted local artifact.
// A matching hash is not a signature, authenticity proof or release approval.
const fs=require('node:fs/promises'),{constants}=require('node:fs');
const path=require('node:path'),{createHash}=require('node:crypto');
const MAX_BYTES=8*1024*1024*1024,CHUNK_BYTES=65536;
const hex=/^[a-f0-9]{64}$/,commit=/^[a-f0-9]{40}$/;
function fail(code){const e=new Error(code);e.artifactCode=code;throw e;}
function requireOk(ok,code){if(!ok)fail(code);}
function exact(o,keys){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));}
function identity(a,b){return a.dev===b.dev&&a.ino===b.ino&&a.size===b.size&&a.mtimeNs===b.mtimeNs&&a.ctimeNs===b.ctimeNs;}
function validateExpected(candidate,r){
 requireOk(typeof candidate==='string'&&commit.test(candidate),'INVALID_CANDIDATE');
 requireOk(exact(r,['version','buildSha','kind','platform','arch','bytes','sha256']),'INVALID_ARTIFACT_RECORD');
 requireOk(r.version===1&&r.buildSha===candidate,'STALE_ARTIFACT_RECORD');
 requireOk(['unsigned-installer','unsigned-native-archive','unsigned-desktop-archive'].includes(r.kind)&&['win32','linux','darwin'].includes(r.platform)&&['x64','arm64','universal'].includes(r.arch)&&(r.arch!=='universal'||r.platform==='darwin'),'INVALID_ARTIFACT_TARGET');
 requireOk(Number.isSafeInteger(r.bytes)&&r.bytes>0&&r.bytes<=MAX_BYTES&&typeof r.sha256==='string'&&hex.test(r.sha256),'INVALID_ARTIFACT_DIGEST_OR_SIZE');
 return Object.freeze({...r});
}
async function verifyArtifact(candidate,record,file){
 const expected=validateExpected(candidate,record);
 requireOk(typeof file==='string'&&path.isAbsolute(file)&&!file.includes('\0')&&file.length<=8192,'INVALID_ARTIFACT_PATH');
 requireOk(process.platform!=='win32'||!file.startsWith('\\\\'),'NETWORK_PATH_NOT_SUPPORTED');
 let handle;
 try{
  const before=await fs.lstat(file,{bigint:true});
  requireOk(before.isFile()&&!before.isSymbolicLink(),'NOT_REGULAR_ARTIFACT');
  requireOk(before.size===BigInt(expected.bytes),'ARTIFACT_SIZE_MISMATCH');
  const flags=constants.O_RDONLY|(process.platform==='win32'?0:((constants.O_NOFOLLOW||0)|(constants.O_NONBLOCK||0)));
  handle=await fs.open(file,flags);
  const opened=await handle.stat({bigint:true});
  requireOk(opened.isFile()&&identity(before,opened),'ARTIFACT_CHANGED');
  const hash=createHash('sha256'),buf=Buffer.alloc(CHUNK_BYTES);
  let total=0;
  while(total<expected.bytes){
   const {bytesRead}=await handle.read(buf,0,Math.min(buf.length,expected.bytes-total),null);
   requireOk(bytesRead>0,'ARTIFACT_CHANGED');
   total+=bytesRead;hash.update(buf.subarray(0,bytesRead));
  }
  const extra=await handle.read(buf,0,1,null);
  const after=await handle.stat({bigint:true}),named=await fs.lstat(file,{bigint:true});
  requireOk(extra.bytesRead===0&&named.isFile()&&!named.isSymbolicLink()&&identity(opened,after)&&identity(after,named),'ARTIFACT_CHANGED');
  const measured=hash.digest('hex');
  requireOk(measured===expected.sha256,'ARTIFACT_HASH_MISMATCH');
  return Object.freeze({...expected,bytesVerified:true,signatureVerified:false,releaseAllowed:false});
 }catch(e){if(e.artifactCode)throw e;fail('ARTIFACT_IO_FAILURE');}
 finally{if(handle)await handle.close();}
}
module.exports={validateExpected,verifyArtifact,MAX_BYTES};
