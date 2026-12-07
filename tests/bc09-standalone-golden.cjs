'use strict';
// Test-only: compile the actual trusted standalone generator's output, without
// physical device dependencies. Compare imported PCM16 with frozen BC08 DSP.
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {exportSource}=require('../packages/export-engine/standalone.cjs');
const {normalize}=require('../packages/project-engine/module-registry.cjs');
const g=require('./fixtures/bc09/legacy-project.json');
const ext=process.platform==='win32'?'.exe':'';
function run(exe,args){const r=spawnSync(exe,args,{encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024,windowsHide:true});assert.equal(r.status,0,[exe,...args].join(' ')+'\n'+r.stdout+'\n'+r.stderr+'\n'+r.error);}
async function executable(dir,name){for(const p of [path.join(dir,name+ext),path.join(dir,'Release',name+ext)]){try{if((await fs.stat(p)).isFile())return p;}catch(e){if(e.code!=='ENOENT')throw e;}}throw Error('Missing binary '+name);}
function wav(rate,channels){
 const n=16387,b=Buffer.alloc(44+n*channels*2);
 b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(channels,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*channels*2,28);b.writeUInt16LE(channels*2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(b.length-44,40);
 for(let i=0;i<n;i++)for(let c=0;c<channels;c++){const envelope=i<500?0:i<1500?.003:.65;const v=envelope*(.65*Math.sin(2*Math.PI*(c?173:440)*i/rate)+.25*Math.cos(2*Math.PI*1117*i/rate));b.writeInt16LE(Math.round(v*32767),44+(i*channels+c)*2);}
 return b;
}
(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-bc09-standalone-'));
 try{
  const oracleSrc=path.join(dir,'oracle'),oracleBuild=path.join(dir,'oracle-build');await fs.mkdir(oracleSrc);
  for(const file of ['wav_process.cpp','dsp.hpp'])await fs.copyFile(path.join(__dirname,'fixtures/bc09/legacy',file),path.join(oracleSrc,file));
  await fs.writeFile(path.join(oracleSrc,'CMakeLists.txt'),'cmake_minimum_required(VERSION 3.20)\nproject(oracle LANGUAGES CXX)\nadd_executable(legacy-wav wav_process.cpp)\ntarget_compile_features(legacy-wav PRIVATE cxx_std_20)\n');
  run('cmake',['-S',oracleSrc,'-B',oracleBuild,'-DCMAKE_BUILD_TYPE=Release']);run('cmake',['--build',oracleBuild,'--config','Release','--parallel','2']);
  const old=await executable(oracleBuild,'legacy-wav');
  const {layout,...base}=g.v1,cases=[...base.modules.map(m=>({...base,modules:[m]})),base];
  let total=0;
  for(let i=0;i<cases.length;i++){
   const p=cases[i],v2=normalize(p);assert(v2.modules.every(m=>m.parameters.mix===1));
   const source=path.join(dir,'source-'+i),build=path.join(dir,'build-'+i),identity='com.chipdip.golden.case'+i;
   await exportSource(p,identity,source);
   const manifest=JSON.parse(await fs.readFile(path.join(source,'manifest.json'),'utf8'));
   assert.deepEqual(manifest.project,p);assert.equal(manifest.format,'standalone');
   assert((await fs.readFile(path.join(source,'main.cpp'),'utf8')).includes('chain.process'));
   run('cmake',['-S',source,'-B',build,'-DCHIPDIP_PHYSICAL_AUDIO=OFF','-DCMAKE_BUILD_TYPE=Release']);
   run('cmake',['--build',build,'--config','Release','--parallel','2']);
   const bin=await executable(build,'chipdip-standalone');
   for(const rate of [44100,48000,96000])for(const channels of [1,2]){
    const input=path.join(dir,'input.wav'),expected=path.join(dir,'expected.wav'),actual=path.join(dir,'actual.wav');
    await fs.writeFile(input,wav(rate,channels));await fs.rm(expected,{force:true});await fs.rm(actual,{force:true});
    run(old,[input,expected,...p.modules.flatMap(m=>[m.kind,String(m.value)])]);run(bin,[input,actual]);
    assert((await fs.readFile(actual)).equals(await fs.readFile(expected)),'Standalone golden mismatch: '+i+' '+rate+' '+channels);total++;
   }
   console.log('PASS exported standalone golden '+(p.modules.length===1?p.modules[0].kind:'mixed legacy chain')+' (6 cases)');
  }
  assert.equal(total,72);console.log('PASS 72/72 bit-identical exported standalone PCM16 cases');
 }finally{await fs.rm(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
