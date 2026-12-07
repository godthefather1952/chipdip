'use strict';
// Local integrity check, not a signature or an OS sandbox. Never accepts renderer paths.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const inventory=require('./resource-inventory.json');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function helperNames(platform){return [...inventory.helpers,...(platform==='win32'?inventory.windowsOnlyHelpers:[])];}
function expectedKeys(platform){return [...inventory.archive.map(x=>'archive/'+x),...helperNames(platform).map(x=>'native/'+x)].sort();}
function verifyPackagedResources(resourcesPath,resolveNative,platform=process.platform){
 if(!path.isAbsolute(resourcesPath))throw Error('Invalid packaged resource root');
 const archive=path.join(resourcesPath,'app.asar'),manifestPath=path.join(archive,'trusted-resources.json');
 const base=fs.realpathSync(resourcesPath);
 const physicalFs=process.versions.electron?require('original-fs'):fs;
 if(!physicalFs.lstatSync(archive).isFile()||path.relative(base,physicalFs.realpathSync(archive))!=='app.asar')throw Error('Invalid application archive');
 if(!fs.lstatSync(manifestPath).isFile())throw Error('Invalid embedded resource manifest');
 const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 if(manifest.schema!==1||manifest.platform!==platform||!manifest.hashes||Object.keys(manifest.hashes).sort().join('\n')!==expectedKeys(platform).join('\n'))throw Error('Invalid trusted resource manifest');
 function check(key,file){
  const expected=manifest.hashes[key];
  if(typeof expected!=='string'||!/^[a-f0-9]{64}$/.test(expected)||!fs.lstatSync(file).isFile()||digest(fs.readFileSync(file))!==expected)throw Error('Trusted resource integrity mismatch: '+key);
 }
 for(const rel of inventory.archive){
  // Electron's ASAR-aware fs reads archive members directly. Reject links, including parent links.
  let current=archive;
  const parts=rel.split('/');
  for(let i=0;i<parts.length;i++){current=path.join(current,parts[i]);const st=fs.lstatSync(current);if(i===parts.length-1?!st.isFile():!st.isDirectory())throw Error('Invalid archive resource: '+rel);}
  check('archive/'+rel,current);
 }
 for(const name of helperNames(platform))check('native/'+name,resolveNative(name));
}
module.exports={digest,helperNames,expectedKeys,verifyPackagedResources};
