'use strict';
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {inventory,verifyContent}=require('../packages/build-engine/sdk-integrity.cjs');
(async()=>{const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-integrity-'));try{
 const root=path.join(tmp,'sdk');await fs.mkdir(root);await fs.writeFile(path.join(root,'source.cpp'),'trusted');
 const manifest={schema:1,files:await inventory(root)};await verifyContent(root,manifest);
 await fs.writeFile(path.join(root,'source.cpp'),'modified');await assert.rejects(verifyContent(root,manifest),/content mismatch/);
 await fs.writeFile(path.join(root,'source.cpp'),'trusted');await fs.writeFile(path.join(root,'extra'),'extra');await assert.rejects(verifyContent(root,manifest),/Unexpected SDK file/);await fs.unlink(path.join(root,'extra'));
 await fs.mkdir(path.join(tmp,'outside'));await fs.symlink(path.join(tmp,'outside'),path.join(root,'escape'),process.platform==='win32'?'junction':'dir');await assert.rejects(verifyContent(root,manifest),/symlink rejected/);await fs.unlink(path.join(root,'escape'));
 await fs.unlink(path.join(root,'source.cpp'));await assert.rejects(verifyContent(root,manifest),/content mismatch/);
 await assert.rejects(verifyContent(root,null),/manifest required/);console.log('PASS content mismatch, extra, missing, symlink escape and missing trust anchor');
 }finally{await fs.rm(tmp,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
