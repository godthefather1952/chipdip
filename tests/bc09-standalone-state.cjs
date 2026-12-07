'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {exportSource}=require('../packages/export-engine/standalone.cjs'),{normalize}=require('../packages/project-engine/module-registry.cjs');
const g=require('./fixtures/bc09/legacy-project.json'),ids=require('./fixtures/bc09/mix-ids.json');
const ext=process.platform==='win32'?'.exe':'';
function run(exe,args,success=true){const r=spawnSync(exe,args,{encoding:'utf8',timeout:180000,windowsHide:true});assert(!r.error,r.error?.message);assert.equal(r.status===0,success,r.stdout+'\n'+r.stderr);}
(async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-state-'));
 try{
  const {layout,...base}=g.v1,p={...base,modules:[base.modules[0]]},q=normalize(p);q.modules[0].parameters.mix=.25;
  const bins=[];
  for(const [i,project] of [p,q].entries()){
   const src=path.join(root,'src'+i),build=path.join(root,'build'+i);await exportSource(project,g.identity,src);
   run('cmake',['-S',src,'-B',build,'-DCHIPDIP_PHYSICAL_AUDIO=OFF','-DCMAKE_BUILD_TYPE=Release']);run('cmake',['--build',build,'--config','Release','--parallel','2']);
   let bin=path.join(build,'chipdip-standalone'+ext);try{await fs.stat(bin);}catch{bin=path.join(build,'Release','chipdip-standalone'+ext);}await fs.stat(bin);bins.push(bin);
  }
  const [v1,v2]=bins,loc=n=>path.join(root,n);
  const n=513,b=Buffer.alloc(44+n*2);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(48000,24);b.writeUInt32LE(96000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(i%2?8192:-8192,44+i*2);await fs.writeFile(loc('input.wav'),b);
  run(v1,['--save-state',loc('v1.state')]);run(v1,['--render-state',loc('v1.state'),loc('input.wav'),loc('v1.wav')]);
  run(v2,['--render-state',loc('v1.state'),loc('input.wav'),loc('migration.wav')]);
  assert((await fs.readFile(loc('migration.wav'))).equals(await fs.readFile(loc('v1.wav'))));
  run(v2,['--migrate-state',loc('v1.state'),loc('v2.state')]);
  const state=await fs.readFile(loc('v2.state'));assert.equal(state.readUInt32LE(0),0x32534443);assert.equal(state.readUInt32LE(4),2);assert.equal(state.readDoubleLE(24),1);
  run(v2,['--edit-state',loc('v2.state'),loc('mix.state'),String(ids[0].standalone),'.25']);
  run(v2,['--migrate-state',loc('mix.state'),loc('roundtrip.state')]);assert((await fs.readFile(loc('mix.state'))).equals(await fs.readFile(loc('roundtrip.state'))));
  run(v2,['--render-state',loc('roundtrip.state'),loc('input.wav'),loc('mix.wav')]);const out=await fs.readFile(loc('mix.wav'));
  for(let i=0;i<n;i++)assert.equal(out.readInt16LE(44+i*2),Math.round(b.readInt16LE(44+i*2)*(1+.25*(Math.pow(10,-6/20)-1))));
  const known=await fs.readFile(loc('mix.state')),record=Buffer.alloc(12);record.writeUInt32LE(0x123);record.writeDoubleLE(.5,4);
  const future=Buffer.concat([known,record]);future.writeUInt32LE(3,4);await fs.writeFile(loc('future.state'),future);
  run(v2,['--migrate-state',loc('future.state'),loc('future-copy.state')]);assert((await fs.readFile(loc('future-copy.state'))).equals(known));
  const duplicate=Buffer.concat([future,record]);duplicate.writeUInt32LE(4,4);await fs.writeFile(loc('duplicate.state'),duplicate);run(v2,['--migrate-state',loc('duplicate.state'),loc('duplicate-out.state')],false);
  const invalid=Buffer.from(future);invalid.writeDoubleLE(NaN,36);await fs.writeFile(loc('invalid.state'),invalid);run(v2,['--migrate-state',loc('invalid.state'),loc('invalid-out.state')],false);
  console.log('PASS unknown standalone record skipped; duplicate and NaN rejected');
  await fs.writeFile(loc('bad.state'),state.subarray(0,state.length-1));run(v2,['--migrate-state',loc('bad.state'),loc('bad-out.state')],false);
  console.log('PASS standalone V1 state migration bit-identical, V2 wet mix state round-trip and audio');
 }finally{await fs.rm(root,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
