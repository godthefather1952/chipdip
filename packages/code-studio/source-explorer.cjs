'use strict';
// Only roots authorized by a successful generated-source export.
const fs=require('node:fs/promises'),{constants}=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const MAX_BYTES=2*1024*1024,MAX_FILES=64;
const NAME=/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,100}\.(?:c|cpp|h|hpp|mm|txt|md|json|uidesc)$/i;
const same=(a,b)=>a.dev===b.dev&&a.ino===b.ino&&a.size===b.size&&a.mtimeNs===b.mtimeNs&&a.ctimeNs===b.ctimeNs;
async function createSourceExplorer(root){
 if(typeof root!=='string'||!path.isAbsolute(root))throw Error('Invalid export root');
 const named=await fs.lstat(root,{bigint:true});if(!named.isDirectory()||named.isSymbolicLink())throw Error('Invalid export directory');
 const canonical=await fs.realpath(root);
 const rootId=await fs.stat(canonical,{bigint:true});if(named.dev!==rootId.dev||named.ino!==rootId.ino)throw Error('Export root changed');
 async function checkRoot(){const st=await fs.lstat(canonical,{bigint:true});if(!st.isDirectory()||st.isSymbolicLink()||st.dev!==rootId.dev||st.ino!==rootId.ino)throw Error('Export root changed');}
 async function readRaw(name){
  if(typeof name!=='string'||!NAME.test(name)||name.includes('..'))throw Error('Invalid source filename');
  await checkRoot();const file=path.join(canonical,name),before=await fs.lstat(file,{bigint:true});
  if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1n||before.size>BigInt(MAX_BYTES)||path.relative(canonical,await fs.realpath(file))!==name)throw Error('Source is redirected or exceeds limit');
  const fd=await fs.open(file,constants.O_RDONLY|(process.platform==='win32'?0:((constants.O_NOFOLLOW||0)|(constants.O_NONBLOCK||0))));
  try{
   const opened=await fd.stat({bigint:true});if(!same(before,opened)||!opened.isFile())throw Error('Source changed');
   const data=Buffer.alloc(Number(opened.size));let at=0;while(at<data.length){const r=await fd.read(data,at,data.length-at,at);if(!r.bytesRead)throw Error('Source changed');at+=r.bytesRead;}
   const after=await fd.stat({bigint:true}),current=await fs.lstat(file,{bigint:true});await checkRoot();
   if(!same(opened,after)||!same(after,current)||current.isSymbolicLink())throw Error('Source changed');
   const text=new TextDecoder('utf-8',{fatal:true}).decode(data);if(text.includes('\0'))throw Error('Binary source refused');
   return {name,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex'),text};
  }finally{await fd.close();}
 }
 async function scan(){
  await checkRoot();const out=[];const dir=await fs.opendir(canonical);let count=0;
  for await(const e of dir){if(++count>MAX_FILES)throw Error('Export directory entry limit exceeded');if(e.isFile()&&NAME.test(e.name)&&!e.name.includes('..')){const s=await fs.lstat(path.join(canonical,e.name),{bigint:true});if(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1n)out.push({name:e.name,bytes:Number(s.size),readable:s.size<=BigInt(MAX_BYTES)});}}
  await checkRoot();return out.sort((a,b)=>a.name.localeCompare(b.name,'en'));
 }
 const manifestFile=await readRaw('manifest.json');
 const manifest=JSON.parse(manifestFile.text);
 if(!['clap','vst3','standalone','auv2'].includes(manifest?.format))throw Error('Unsupported source manifest');
 const entries=await scan(),digests=new Map();
 for(const entry of entries)if(entry.readable){const r=await readRaw(entry.name);digests.set(entry.name,r.sha256);}
 if(digests.get('manifest.json')!==manifestFile.sha256)throw Error('Source manifest changed');
 async function read(name){const r=await readRaw(name);if(digests.get(name)!==r.sha256)throw Error('Source snapshot changed; export again');return r;}
 async function list(){await checkRoot();return entries.map(e=>({...e}));}
 return Object.freeze({list,read});
}
module.exports={createSourceExplorer,MAX_BYTES};
