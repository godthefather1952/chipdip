'use strict';
// DSP-051 mid_side: extended (V3) state round trip in a fresh exported standalone process, strict rejection,
// and an independent stereo matrix oracle rendered from the restored state. Invoked by bc09-standalone-batch1.cjs.
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {exportSource}=require('../packages/export-engine/standalone.cjs'),{plan}=require('../packages/export-engine/clap.cjs');
const p={version:2,name:'Mid-side state',toneHz:440,inputDb:-18,modules:[{id:'ms',kind:'mid_side',parameters:{value:0,mix:1,gain:0}}]};
const identity='com.chipdip.catalog.midside';
function run(exe,args,success=true){const r=spawnSync(exe,args,{encoding:'utf8',timeout:180000,windowsHide:true});assert(!r.error,r.error?.message);assert.equal(r.status===0,success,args.join(' ')+'\n'+r.stdout+'\n'+r.stderr);return r;}
function encode(magic,records){const b=Buffer.alloc(8+records.length*12);b.writeUInt32LE(magic);b.writeUInt32LE(records.length,4);records.forEach(([id,x],i)=>{b.writeUInt32LE(id,8+i*12);b.writeDoubleLE(x,12+i*12);});return b;}
function decode(b){return new Map(Array.from({length:b.readUInt32LE(4)},(_,i)=>[b.readUInt32LE(8+i*12),b.readDoubleLE(12+i*12)]));}
async function midSideState(){
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-midside-state-')),loc=n=>path.join(root,n);
 try{
  const src=loc('src'),build=loc('build');await exportSource(p,identity,src);
  run('cmake',['-S',src,'-B',build,'-DCHIPDIP_PHYSICAL_AUDIO=OFF','-DCMAKE_BUILD_TYPE=Release']);run('cmake',['--build',build,'--config','Release','--parallel','2']);
  const ext=process.platform==='win32'?'.exe':'';let bin=path.join(build,'chipdip-standalone'+ext);try{await fs.stat(bin);}catch{bin=path.join(build,'Release','chipdip-standalone'+ext);}
  const ids=Object.fromEntries(plan(p,identity).params.map(x=>[x.key,x.id]));assert.deepEqual(Object.keys(ids).sort(),['gain','mix','value']);
  // Own saved state: extended magic, one record per parameter, defaults.
  run(bin,['--save-state',loc('own.state')]);const own=await fs.readFile(loc('own.state')),ov=decode(own);
  assert.equal(own.readUInt32LE(),0x33534443,'mid_side uses the extended state format');assert.equal(own.length,8+ov.size*12);
  assert.equal(ov.get(ids.value),0);assert.equal(ov.get(ids.mix),1);assert.equal(ov.get(ids.gain),0);
  // Independent edits, then a fresh-process re-save must be byte-identical.
  run(bin,['--edit-state',loc('own.state'),loc('a.state'),String(ids.value),'-6']);
  run(bin,['--edit-state',loc('a.state'),loc('b.state'),String(ids.gain),'9']);
  run(bin,['--edit-state',loc('b.state'),loc('ms.state'),String(ids.mix),'0.65']);
  run(bin,['--migrate-state',loc('ms.state'),loc('copy.state')]);const ms=await fs.readFile(loc('ms.state'));assert(ms.equals(await fs.readFile(loc('copy.state'))),'fresh re-save differs');
  const mv=decode(ms);assert.equal(mv.get(ids.value),-6);assert.equal(mv.get(ids.gain),9);assert.equal(mv.get(ids.mix),.65);
  // Strict rejection: truncated, out-of-range side, NaN mid, duplicate record.
  const recs=[...mv.entries()];
  for(const [name,bytes] of [['truncated',ms.subarray(0,ms.length-1)],['side-range',encode(0x33534443,recs.map(([id,x])=>[id,id===ids.gain?18.5:x]))],['mid-nan',encode(0x33534443,recs.map(([id,x])=>[id,id===ids.value?NaN:x]))],['duplicate',encode(0x33534443,[...recs,[ids.gain,3]])]]){
   await fs.writeFile(loc(name+'.state'),bytes);run(bin,['--migrate-state',loc(name+'.state'),loc(name+'-out.state')],false);
   await assert.rejects(fs.stat(loc(name+'-out.state')),'rejected state wrote output '+name);}
  // Render a stereo WAV from the restored state and compare to the independent matrix.
  const rate=48000,n=12000,pi=Math.PI,b=Buffer.alloc(44+n*8);
  b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(3,20);b.writeUInt16LE(2,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*8,28);b.writeUInt16LE(8,32);b.writeUInt16LE(32,34);b.write('data',36);b.writeUInt32LE(n*8,40);
  const L=i=>Math.fround(.08*Math.cos(2*pi*1000*i/rate)),R=i=>Math.fround(.055*Math.cos(2*pi*1000*i/rate+.8));
  for(let i=0;i<n;i++){b.writeFloatLE(L(i),44+i*8);b.writeFloatLE(R(i),48+i*8);}await fs.writeFile(loc('in.wav'),b);
  run(bin,['--render-state',loc('copy.state'),loc('in.wav'),loc('out.wav')]);const y=await fs.readFile(loc('out.wav'));assert.equal(y.length,b.length);
  const a=10**(-6/20),s=10**(9/20),m=.65;
  for(let i=Math.floor(rate*.01);i<n;i++){const l=L(i),r=R(i),wl=(a+s)/2*l+(a-s)/2*r,wr=(a-s)/2*l+(a+s)/2*r;
   const el=l+(wl-l)*m,er=r+(wr-r)*m;assert(Math.abs(y.readFloatLE(44+i*8)-el)<2e-6&&Math.abs(y.readFloatLE(48+i*8)-er)<2e-6,'GOLDEN_AUDIO_MISMATCH mid_side restored-state render frame '+i);}
  console.log('PASS standalone mid_side extended state save/edit/fresh re-save, strict rejection and independent restored-state render');
 }finally{await fs.rm(root,{recursive:true,force:true});}
}
module.exports={midSideState};
if(require.main===module)midSideState().catch(e=>{console.error(e);process.exitCode=1;});
