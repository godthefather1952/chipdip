'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
async function inventory(root,{rejectGit=false}={}){
 root=path.resolve(root);
 if(!(await fs.lstat(root)).isDirectory())throw Error('SDK root must be a real directory');
 const canonical=await fs.realpath(root),files=Object.create(null);
 async function walk(dir){
  for(const e of await fs.readdir(dir,{withFileTypes:true})){
   const p=path.join(dir,e.name),rel=path.relative(root,p).split(path.sep).join('/');
   const st=await fs.lstat(p);
   if(st.isSymbolicLink())throw Error('SDK symlink rejected: '+rel);
   if(e.name.toLowerCase()==='.git'){if(rejectGit)throw Error('Unexpected SDK Git metadata: '+rel);continue;}
   const real=await fs.realpath(p);
   if(!real.startsWith(canonical+path.sep))throw Error('SDK path escape: '+rel);
   if(st.isDirectory())await walk(p);
   else if(st.isFile())files[rel]=hash(await fs.readFile(p));
   else throw Error('Unsupported SDK entry: '+rel);
  }
 }
 await walk(root);return files;
}
async function verifyContent(root,manifest,options){
 if(!manifest||manifest.schema!==1||!manifest.files||!Object.keys(manifest.files).length)throw Error('Trusted SDK manifest required');
 const actual=await inventory(root,options);
 for(const [p,h] of Object.entries(manifest.files)){
  if(!/^[a-f0-9]{64}$/.test(h)||actual[p]!==h)throw Error('SDK content mismatch: '+p);
 }
 for(const p of Object.keys(actual))if(!Object.hasOwn(manifest.files,p))throw Error('Unexpected SDK file: '+p);
}
module.exports={inventory,verifyContent};

async function stripGit(root){for(const e of await fs.readdir(root,{withFileTypes:true})){const p=path.join(root,e.name);if(e.name.toLowerCase()==='.git')await fs.rm(p,{recursive:true,force:true});else if(e.isDirectory()&&!e.isSymbolicLink())await stripGit(p);}}
module.exports.stripGit=stripGit;
