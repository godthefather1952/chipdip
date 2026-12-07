'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {exportSource}=require('../packages/export-engine/standalone.cjs'),{plan}=require('../packages/export-engine/clap.cjs');
const p={version:2,name:'EQ state',toneHz:440,inputDb:-18,modules:[{id:'eq-parametric_bell',kind:'parametric_bell',parameters:{value:1000,mix:.65,gain:12,q:3}}]};
const identity='com.chipdip.eq.state';
function run(exe,args,success=true){const r=spawnSync(exe,args,{encoding:'utf8',timeout:180000,windowsHide:true});assert(!r.error,r.error?.message);assert.equal(r.status===0,success,r.stdout+'\n'+r.stderr);}
function encode(magic,records){const b=Buffer.alloc(8+records.length*12);b.writeUInt32LE(magic);b.writeUInt32LE(records.length,4);records.forEach(([id,x],i)=>{b.writeUInt32LE(id,8+i*12);b.writeDoubleLE(x,12+i*12);});return b;}
function decode(b){return new Map(Array.from({length:b.readUInt32LE(4)},(_,i)=>[b.readUInt32LE(8+i*12),b.readDoubleLE(12+i*12)]));}
(async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-eq-state-')),loc=n=>path.join(root,n);
 try{
  const src=loc('src'),build=loc('build');await exportSource(p,identity,src);
  run('cmake',['-S',src,'-B',build,'-DCHIPDIP_PHYSICAL_AUDIO=OFF','-DCMAKE_BUILD_TYPE=Release']);run('cmake',['--build',build,'--config','Release','--parallel','2']);
  const ext=process.platform==='win32'?'.exe':'';let bin=path.join(build,'chipdip-standalone'+ext);try{await fs.stat(bin);}catch{bin=path.join(build,'Release','chipdip-standalone'+ext);}
  const ids=Object.fromEntries(plan(p,identity).params.map(x=>[x.key,x.id]));
  const old=encode(0x32534443,[[ids.value,1000],[ids.mix,.65]]);await fs.writeFile(loc('old.state'),old);
  run(bin,['--migrate-state',loc('old.state'),loc('migrated.state')]);const migrated=await fs.readFile(loc('migrated.state')),mv=decode(migrated);assert.equal(migrated.readUInt32LE(),0x33534443);assert.equal(mv.size,4);assert.equal(mv.get(ids.gain),0);assert.equal(mv.get(ids.q),Math.SQRT1_2);assert.equal(mv.get(ids.value),1000);assert.equal(mv.get(ids.mix),.65);
  run(bin,['--edit-state',loc('migrated.state'),loc('gain.state'),String(ids.gain),'12']);
  run(bin,['--edit-state',loc('gain.state'),loc('eq.state'),String(ids.q),'3']);
  run(bin,['--migrate-state',loc('eq.state'),loc('copy.state')]);const eq=await fs.readFile(loc('eq.state'));assert(eq.equals(await fs.readFile(loc('copy.state'))));
  for(const [name,bytes] of [['missing',encode(0x33534443,[[ids.value,1000],[ids.mix,.65],[ids.gain,12]])],['truncated',eq.subarray(0,eq.length-1)],['bad-q',encode(0x33534443,[[ids.value,1000],[ids.mix,.65],[ids.gain,12],[ids.q,99]])],['duplicate',encode(0x33534443,[[ids.value,1000],[ids.mix,.65],[ids.gain,12],[ids.q,3],[ids.q,2]])]]){await fs.writeFile(loc(name+'.state'),bytes);run(bin,['--migrate-state',loc(name+'.state'),loc(name+'-out.state')],false);}
  // Independent complex transfer function at center and shoulder; no production coefficients.
  const rate=48000,n=24000,pi=Math.PI,A=10**(12/40);
  for(const hz of [1000,700]){
   const b=Buffer.alloc(44+n*4);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(3,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(32,34);b.write('data',36);b.writeUInt32LE(n*4,40);
   for(let i=0;i<n;i++)b.writeFloatLE(.08*Math.cos(2*pi*hz*i/rate),44+i*4);
   await fs.writeFile(loc('in'+hz+'.wav'),b);
   for(const state of ['migrated','copy']){const out=loc(state+hz+'.wav');run(bin,['--render-state',loc(state+'.state'),loc('in'+hz+'.wav'),out]);const y=await fs.readFile(out);
    const t=Math.tan(pi*hz/rate)/Math.tan(pi*1000/rate),nr=1-t*t,ni=A*t/3,dr=nr,di=t/(A*3),den=dr*dr+di*di;
    const re=state==='copy'?.35+.65*(nr*dr+ni*di)/den:1,im=state==='copy'?.65*(ni*dr-nr*di)/den:0;
    for(let i=12000;i<n;i++){const w=2*pi*hz*i/rate,expected=.08*(re*Math.cos(w)-im*Math.sin(w));assert(Math.abs(y.readFloatLE(44+i*4)-expected)<2e-6,'independent EQ response mismatch');}
   }
  }
  console.log('PASS standalone old V2 migration, strict V3 rejection, fresh process roundtrip and independent EQ response');
 }finally{await fs.rm(root,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
