'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {exportSource}=require('../packages/export-engine/standalone.cjs'),{entries,fixture,writeFixtures}=require('./bc09-v4-fixtures.cjs');
const [latencyFixture]=require('./bc09-latency-fixtures.cjs');
function run(exe,args,success=true){const r=spawnSync(exe,args,{encoding:'utf8',timeout:180000,windowsHide:true});assert(!r.error,r.error?.message);assert.equal(r.status===0,success,r.stdout+'\n'+r.stderr);return r.stdout;}
function wav(rate,n,channels,signal){const b=Buffer.alloc(44+n*channels*4);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(3,20);b.writeUInt16LE(channels,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*channels*4,28);b.writeUInt16LE(channels*4,32);b.writeUInt16LE(32,34);b.write('data',36);b.writeUInt32LE(n*channels*4,40);for(let i=0;i<n;i++)for(let c=0;c<channels;c++)b.writeFloatLE(signal(i,c),44+4*(i*channels+c));return b;}
function sample(i,c){return (c?.025:.05)*Math.sin(2*Math.PI*1000*i/48000+(c?.4:0));}
function stateMap(b){assert.equal(b.readUInt32LE(),0x34534443);assert.equal(b.length,8+12*b.readUInt32LE(4));return new Map(Array.from({length:b.readUInt32LE(4)},(_,i)=>[b.readUInt32LE(8+12*i),b.readDoubleLE(12+12*i)]));}
async function build(root,entry){const src=path.join(root,entry.id),build=path.join(src,'build');const plan=await exportSource(entry.p,'com.chipdip.v4.'+entry.id,src);run('cmake',['-S',src,'-B',build,'-DCHIPDIP_PHYSICAL_AUDIO=OFF','-DCMAKE_BUILD_TYPE=Release']);run('cmake',['--build',build,'--config','Release','--parallel','2']);const ext=process.platform==='win32'?'.exe':'';let bin=path.join(build,'chipdip-standalone'+ext);try{await fs.stat(bin);}catch{bin=path.join(build,'Release','chipdip-standalone'+ext);}await fs.stat(bin);return {src,bin,plan};}
function metadata(stdout,rate,latency,n,aligned){const m=JSON.parse(stdout);assert.equal(m.sampleRate,rate);assert.equal(m.latencyFrames,latency);assert(Math.abs(m.latencySeconds-latency/rate)<1e-15);if(n!==undefined){assert.equal(m.inputFrames,n);assert.equal(m.outputFrames,n);assert.equal(m.alignment,aligned?'latency-compensated':'leading-delay-retained');assert.equal(m.trimmedFrames,aligned?latency:0);assert.equal(m.flushedFrames,m.trimmedFrames);}return m;}
(async()=>{const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-v4-'));
 try{
  for(const entry of entries){const {src,bin,plan}=await build(root,entry),loc=x=>path.join(src,x);await writeFixtures(src,entry,plan.params,'standalone');const n=24000,input=loc('input.wav');await fs.writeFile(input,wav(48000,n,2,sample));
   for(const v of entry.versions){const x=fixture(entry,plan.params,'standalone',v),stem='state-v'+v,old=loc(stem+'.state'),saved=loc(stem+'.saved'),copy=loc(stem+'.copy');run(bin,['--migrate-state',old,saved]);const state=await fs.readFile(saved),values=stateMap(state);assert.equal(values.size,x.controls.length);for(const q of x.controls)assert.equal(values.get(q.id),q.expected,q.kind+' '+q.key);
    run(bin,['--migrate-state',saved,copy]);assert((await fs.readFile(copy)).equals(state));
    const bad=Buffer.from(state),pos=Array.from({length:bad.readUInt32LE(4)},(_,i)=>8+12*i).find(at=>bad.readUInt32LE(at)===x.missing);assert(pos);bad.writeDoubleLE(.75,12);bad.writeUInt32LE(values.size-1,4);await fs.writeFile(loc(stem+'.bad'),Buffer.concat([bad.subarray(0,pos),bad.subarray(pos+12)]));run(bin,['--migrate-state',loc(stem+'.bad'),loc(stem+'.bad-output')],false);await assert.rejects(fs.stat(loc(stem+'.bad-output')),e=>e.code==='ENOENT');
    const a=loc(stem+'.old.wav'),b=loc(stem+'.copy.wav');metadata(run(bin,['--render-state',old,input,a]),48000,48,n,false);metadata(run(bin,['--render-state',copy,input,b]),48000,48,n,false);const y=await fs.readFile(a);assert(y.equals(await fs.readFile(b)),'fresh V4 audio changed');
    for(let i=12000;i<n;i++)for(let c=0;c<2;c++)assert(Math.abs(y.readFloatLE(44+4*(i*2+c))-x.scale*sample(i-48,c))<3e-6,'independent V4 audio');
    console.log('PASS standalone V'+v+' migration, strict V4 state and fresh-process audio '+entry.id);
   }
  }
  const {src,bin,plan}=await build(root,latencyFixture),loc=x=>path.join(src,x);const dry=loc('dry.state');run(bin,['--save-state',loc('wet.state')]);let previous=loc('wet.state');for(const [i,q] of plan.params.filter(p=>p.key==='mix').entries()){const next=i===1?dry:loc('dry-intermediate.state');run(bin,['--edit-state',previous,next,String(q.id),'0']);previous=next;}
  for(const rate of [44100,48000,96000]){const L=2*Math.ceil(rate/1000);metadata(run(bin,['--latency',String(rate)]),rate,L);
   for(const channels of [1,2])for(const n of [17,513]){const input=loc('impulse-'+rate+'-'+channels+'-'+n+'.wav');const signal=(i,c)=>i===0||i===n-1?(c?-.05:.1):0;await fs.writeFile(input,wav(rate,n,channels,signal));
    for(const [mode,aligned] of [['--render-state',false],['--render-state-aligned',true]])for(const state of ['wet.state','dry.state']){const out=input+'.'+state+'.'+aligned;metadata(run(bin,[mode,loc(state),input,out]),rate,L,n,aligned);const y=await fs.readFile(out);assert.equal(y.length,44+n*channels*4);
     for(let i=0;i<n;i++)for(let c=0;c<channels;c++){const j=aligned?i:i-L,expected=j>=0?signal(j,c):0;assert(Math.abs(y.readFloatLE(44+4*(i*channels+c))-expected)<1e-7,'standalone impulse alignment');}
    }
   }
  }console.log('PASS standalone latency metadata, retained and compensated WAV, short files and final sample preservation');
 }finally{await fs.rm(root,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
