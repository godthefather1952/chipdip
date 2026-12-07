'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const root=path.join(__dirname,'fixtures/bc09/historical');
const pins={1:'b32a9c547b0754fcccc18022aba348689c46cf1e',2:'5a10106551acef50637d71a6857df994c005f6db',3:'32aac3a3fcec8161596ac13b2b22d5ac4f315f76'};
const formats=['clap','vst3','auv2'];const sha=b=>createHash('sha256').update(b).digest('hex');
async function loadHistorical(){
 let manifest;try{manifest=JSON.parse(await fs.readFile(path.join(root,'manifest.json'),'utf8'));}catch(e){
  if(e.code!=='ENOENT')throw e;
  const branch=process.env.GITHUB_REF_NAME||'';
  if(branch==='develop'||branch==='main'||branch.endsWith('-integration')||process.env.CHIPDIP_REQUIRE_HISTORICAL==='1')throw Error('Historical state capture missing: all nine host-produced blobs required for integration');
  return null;
 }
 assert(Array.isArray(manifest)&&manifest.length===9,'nine historical captures required');
 const map=new Map();
 for(const row of manifest){assert(pins[row.version]&&formats.includes(row.format));const key=row.version+'-'+row.format;assert(!map.has(key),'duplicate historical capture');assert.equal(row.sourceCommit,pins[row.version]);assert.equal(row.file,'v'+row.version+'-'+row.format+(row.format==='auv2'?'.plist':'.state'));assert(/^[a-f0-9]{64}$/.test(row.sha256));assert(/^[a-f0-9]{64}$/.test(row.processorSha256));assert(Number.isInteger(row.bytes)&&row.bytes>0&&row.bytes<1024*1024);assert.equal(row.hostApi,({clap:'clap_plugin_state.save',vst3:'IComponent.getState',auv2:'AudioUnitGetProperty ClassInfo'})[row.format]);const b=await fs.readFile(path.join(root,row.file));assert.equal(b.length,row.bytes);assert.equal(sha(b),row.sha256,'historical hash mismatch');if(row.format==='auv2')assert.equal(b.subarray(0,8).toString(),'bplist00');else{assert.equal(sha(b),row.processorSha256);assert.equal(b[3],0x30+row.version);}map.set(key,{row,bytes:b});}
 return map;
}
module.exports={loadHistorical};
if(require.main===module)loadHistorical().then(m=>{if(!m)throw Error('No captured state blobs yet');console.log('PASS nine hash-verified historical host states');}).catch(e=>{console.error(e);process.exitCode=1;});
