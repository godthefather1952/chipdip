'use strict';
const fs=require('node:fs'),path=require('node:path');
const inventory=require('../packages/build-engine/resource-inventory.json');
const {digest,helperNames}=require('../packages/build-engine/resource-integrity.cjs');
const root=path.resolve(__dirname,'..');
module.exports=async function prepare(context){
 const platform=context.electronPlatformName,hashes={};
 for(const rel of inventory.archive)hashes['archive/'+rel]=digest(fs.readFileSync(path.join(root,rel)));
 for(const name of helperNames(platform))hashes['native/'+name]=digest(fs.readFileSync(path.join(root,'build/native/bin',name+(platform==='win32'?'.exe':''))));
 const dir=path.join(root,'build/packaged-integrity');
 fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,'trusted-resources.json'),JSON.stringify({schema:1,platform,hashes},null,2)+'\n');
};
