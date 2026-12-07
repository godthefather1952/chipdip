'use strict';
const path=require('node:path'),fs=require('node:fs/promises');
const {verifyContent}=require('../packages/build-engine/sdk-integrity.cjs');
(async()=>{for(const [name,mod] of [['vst3','vst3-sdk'],['audio-unit','audio-unit-sdk']]){
 const sdk=require('../packages/build-engine/'+mod+'.cjs');
 const manifest=JSON.parse(await fs.readFile(path.join(process.argv[2],name+'.json'),'utf8'));
 if(manifest.revision!==sdk.SHA||Object.keys(manifest.symlinks).length)throw Error('Unexpected revision or symlink');
 await verifyContent(await sdk.acquireSdk(),manifest);
 console.log('PASS',process.platform,name,Object.keys(manifest.files).length,'byte hashes');
}})().catch(e=>{console.error(e);process.exitCode=1;});
