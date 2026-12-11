'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {exportSource}=require('../packages/export-engine/standalone.cjs'),{normalize}=require('../packages/project-engine/module-registry.cjs');
const g=require('./fixtures/bc09/legacy-project.json');
function run(exe,args,success=true,timeout=120000){const r=spawnSync(exe,args,{encoding:'utf8',timeout,maxBuffer:1024*1024,windowsHide:true});assert.ifError(r.error);assert.equal(r.signal,null);assert.equal(Number.isInteger(r.status),true);if(success)assert.equal(r.status,0,r.stdout+'\n'+r.stderr);else assert.notEqual(r.status,0,'malformed state accepted');return r;}
test('R3.02 compiled standalone rejects malformed native state without output or source modification',{timeout:240000},async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-r3-state-'));
 try{
  const {layout,...base}=g.v1,p=normalize({...base,modules:[base.modules[0]]});const src=path.join(root,'src'),build=path.join(root,'build');
  await exportSource(p,g.identity,src);run('cmake',['-S',src,'-B',build,'-DCHIPDIP_PHYSICAL_AUDIO=OFF','-DCMAKE_BUILD_TYPE=Release']);run('cmake',['--build',build,'--config','Release','--parallel','2']);
  const ext=process.platform==='win32'?'.exe':'',name='chipdip-standalone'+ext;
  let exe=path.join(build,name);try{await fs.stat(exe);}catch{exe=path.join(build,'Release',name);}await fs.stat(exe);
  const loc=n=>path.join(root,n),valid=loc('valid.state');run(exe,['--save-state',valid]);const original=await fs.readFile(valid);assert.equal(original.readUInt32LE(0),0x32534443);assert.equal(original.readUInt32LE(4),2);assert.equal(original.length,32);
  const mutate=(fn)=>{const b=Buffer.from(original);fn(b);return b;},record=(id,value)=>{const b=Buffer.alloc(12);b.writeUInt32LE(id,0);b.writeDoubleLE(value,4);return b;};
  const append=(r)=>{const b=Buffer.concat([original,r]);b.writeUInt32LE(3,4);return b;};
  const cases=[];
  for(let n=0;n<original.length;n++)cases.push(['truncate-'+n,original.subarray(0,n)]);
  for(const [label,b] of [
   ['bad-magic',mutate(b=>b.writeUInt32LE(0,0))],
   ['wrong-schema',mutate(b=>b.writeUInt32LE(0x34534443,0))],
   ['oversized-count',mutate(b=>b.writeUInt32LE(1025,4))],
   ['max-count',mutate(b=>b.writeUInt32LE(0xffffffff,4))],
   ['missing-all',mutate(b=>b.writeUInt32LE(0,4)).subarray(0,8)],
   ['missing-one',mutate(b=>b.writeUInt32LE(1,4)).subarray(0,20)],
   ['reserved-id',mutate(b=>b.writeUInt32LE(0xffffffff,8))],
   ['duplicate-known',mutate(b=>b.writeUInt32LE(b.readUInt32LE(8),20))],
   ['nan',mutate(b=>b.writeDoubleLE(NaN,12))],
   ['positive-infinity',mutate(b=>b.writeDoubleLE(Infinity,12))],
   ['negative-infinity',mutate(b=>b.writeDoubleLE(-Infinity,12))],
   ['out-of-range',mutate(b=>b.writeDoubleLE(1e100,12))],
   ['trailing-byte',Buffer.concat([original,Buffer.from([0])])],
   ['unknown-nonfinite',append(record(0x12345678,NaN))],
   ['duplicate-appended',append(original.subarray(8,20))]
  ])cases.push([label,b]);
  for(const [label,b] of cases){
   const input=loc(label+'.state'),out=loc(label+'.out');
   await fs.writeFile(input,b);run(exe,['--migrate-state',input,out],false,10000);
   await assert.rejects(fs.stat(out),{code:'ENOENT'});assert.deepEqual(await fs.readFile(input),b);
  }
  const sentinel=loc('existing.state');await fs.writeFile(sentinel,Buffer.from('owned sentinel'));run(exe,['--migrate-state',valid,sentinel],false,10000);assert.equal(await fs.readFile(sentinel,'utf8'),'owned sentinel');
  const round=loc('roundtrip.state');run(exe,['--migrate-state',valid,round]);assert.deepEqual(await fs.readFile(round),original);assert.deepEqual(await fs.readFile(valid),original);
  console.log('R3_NATIVE_STATE '+JSON.stringify({malformedCases:cases.length,allRejected:true,partialOutputs:0,sourcePreserved:true,existingDestinationPreserved:true,validRoundtrip:true,scope:'owned-generated-standalone-headless'}));
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
