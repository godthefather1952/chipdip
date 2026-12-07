'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createResolver}=require('../packages/build-engine/resources.cjs');
test('native resource resolution is explicit, allowlisted and fail closed',t=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'chipdip resources '));
 t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
 const dev=path.join(temp,'dev'),resources=path.join(temp,'resources'),native=path.join(resources,'native');
 fs.mkdirSync(dev);fs.mkdirSync(native,{recursive:true});
 const suffix=process.platform==='win32'?'.exe':'';
 const name='chipdip-sdk-lock',file=name+suffix;
 fs.writeFileSync(path.join(dev,file),'fixture',{mode:0o700});
 const development=createResolver({packaged:false,developmentRoot:dev});
 const packaged=createResolver({packaged:true,resourcesPath:resources,developmentRoot:dev});
 assert.equal(development(name),fs.realpathSync(path.join(dev,file)));
 assert.throws(()=>packaged(name),/unavailable/);
 fs.writeFileSync(path.join(native,file),'fixture',{mode:0o700});
 assert.equal(packaged(name),fs.realpathSync(path.join(native,file)));
 assert.throws(()=>packaged('../'+name),/Invalid native/);
 assert.throws(()=>packaged('../x'),/Invalid native/);
 assert.throws(()=>packaged('cmd.exe'),/Invalid native/);
 const cwd=process.cwd();
 try{process.chdir(dev);assert.equal(packaged(name),fs.realpathSync(path.join(native,file)));assert.equal(development(name),fs.realpathSync(path.join(dev,file)));}finally{process.chdir(cwd);}
 assert.throws(()=>packaged('chipdip-render'),/unavailable/);
 assert.throws(()=>createResolver({packaged:true,resourcesPath:'relative'}),/Invalid resource root/);
 if(process.platform!=='win32'){
  fs.chmodSync(path.join(native,file),0o600);
  assert.throws(()=>packaged(name),/unavailable/);
  fs.unlinkSync(path.join(native,file));
  fs.symlinkSync(path.join(dev,file),path.join(native,file));
  assert.throws(()=>packaged(name),/unavailable/);
 }
 // Directory symlinks on POSIX and junctions on Windows need no elevated Windows symlink privilege.
 fs.rmSync(native,{recursive:true,force:true});
 fs.symlinkSync(dev,native,process.platform==='win32'?'junction':'dir');
 assert.throws(()=>packaged(name),/unavailable/);
 fs.rmSync(native,{recursive:true,force:true});
});
