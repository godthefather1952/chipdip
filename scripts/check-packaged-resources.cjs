'use strict';
// Electron-builder afterPack: inspect the actual ASAR and external native binaries.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createRequire}=require('node:module'),{pathToFileURL}=require('node:url');
const inventory=require('../packages/build-engine/resource-inventory.json');
const root=path.resolve(__dirname,'..');
async function check(context){
 const platform=context.electronPlatformName;
 const resources=platform==='darwin'?path.join(context.appOutDir,context.packager.appInfo.productFilename+'.app','Contents','Resources'):path.join(context.appOutDir,'resources');
 const archive=path.join(resources,'app.asar');
 const builderRequire=createRequire(require.resolve('app-builder-lib'));
 const asar=await import(pathToFileURL(builderRequire.resolve('@electron/asar')).href);
 const extract=asar.extractFile||asar.default?.extractFile;
 assert.equal(typeof extract,'function','ASAR reader unavailable');
 for(const file of inventory.archive){
  const source=fs.readFileSync(path.join(root,file));
  assert(source.length>0,'Empty source: '+file);
  const packed=extract(archive,file);
  assert(Buffer.from(packed).equals(source),'Packaged bytes differ: '+file);
 }
 const native=path.join(resources,'native');
 const names=[...inventory.helpers,...(platform==='win32'?inventory.windowsOnlyHelpers:[])].map(name=>name+(platform==='win32'?'.exe':''));
 assert.deepEqual(fs.readdirSync(native).sort(),names.sort(),'Unexpected or missing native resources');
 for(const name of names){
  const file=path.join(native,name);
  const stat=fs.lstatSync(file);
  assert(stat.isFile()&&stat.size>0,'Invalid native helper: '+name);
  if(platform!=='win32')fs.accessSync(file,fs.constants.X_OK);
 }
 console.log('BC08-03 packaged inventory verified: '+inventory.archive.length+' archive entries, '+names.length+' native helpers ('+platform+')');
}
module.exports=check;
