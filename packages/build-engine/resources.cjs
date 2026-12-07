'use strict';
// Internal resource resolution. No renderer input, cwd or environment overrides.
const fs=require('node:fs'),path=require('node:path');
const names=new Set(['chipdip-render','chipdip-wav-process','chipdip-job','chipdip-sdk-lock']);
const checkoutRoot=path.resolve(__dirname,'../../build/native/bin');
function createResolver({packaged,resourcesPath,developmentRoot=checkoutRoot,platform=process.platform}){
 if(typeof packaged!=='boolean')throw Error('Resource mode must be explicit');
 const base=packaged?resourcesPath:developmentRoot;
 if(typeof base!=='string'||!path.isAbsolute(base))throw Error('Invalid resource root');
 const root=packaged?path.join(base,'native'):base;
 return name=>{
  if(!names.has(name)||(name==='chipdip-job'&&platform!=='win32'))throw Error('Invalid native resource name');
  const candidate=path.join(root,name+(platform==='win32'?'.exe':''));
  try{
   const realBase=fs.realpathSync(base),realRoot=fs.realpathSync(root);
   if(!fs.statSync(realRoot).isDirectory())throw Error('Invalid native directory');
   if(packaged&&path.relative(realBase,realRoot)!=='native')throw Error('Native resource directory redirected');
   const real=fs.realpathSync(candidate);
   const relative=path.relative(realRoot,real);
   if(relative!==path.basename(candidate)||!fs.lstatSync(candidate).isFile()||!fs.statSync(real).isFile())throw Error('Native resource redirected or invalid');
   fs.accessSync(real,platform==='win32'?fs.constants.F_OK:fs.constants.X_OK);
   return real;
  }catch(e){throw Error('Native resource unavailable: '+name,{cause:e});}
 };
}
let configured,packagedRoot;
function configureResources(options){
 if(configured)throw Error('Resource mode already configured');
 configured=createResolver(options);
 if(options.packaged)packagedRoot=options.resourcesPath;
}
function nativeExecutable(name){
 if(!configured){
  if(process.versions.electron)throw Error('Electron resource mode not configured');
  return createResolver({packaged:false})(name);
 }
 return configured(name);
}
function verifyCompileResources(){
 if(!configured&&process.versions.electron)throw Error('Electron resource mode not configured');
 if(packagedRoot)require('./resource-integrity.cjs').verifyPackagedResources(packagedRoot,nativeExecutable);
}
module.exports={createResolver,configureResources,nativeExecutable,verifyCompileResources};
