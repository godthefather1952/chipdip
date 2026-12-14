'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const binary=path.join(__dirname,'../build/native/bin','chipdip-wav-process'+(process.platform==='win32'?'.exe':''));
function wav(rate,channels,frames){
 const data=Buffer.alloc(44+frames*channels*2);data.write('RIFF');data.writeUInt32LE(data.length-8,4);data.write('WAVEfmt ',8);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(channels,22);data.writeUInt32LE(rate,24);data.writeUInt32LE(rate*channels*2,28);data.writeUInt16LE(channels*2,32);data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(data.length-44,40);
 for(let i=0;i<frames;i++)for(let c=0;c<channels;c++)data.writeInt16LE(Math.round(Math.sin(i*.1)*8000/(c+1)),44+(i*channels+c)*2);return data;
}
test('PCM16 mono and stereo preserve channel separation and measured gain',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chipdip-wav-'));
 try{for(const rate of [44100,48000,96000])for(const channels of [1,2]){
  const src=path.join(dir,'in.wav'),dst=path.join(dir,'out.wav'),dry=wav(rate,channels,1000);fs.writeFileSync(src,dry);
  const run=(...args)=>JSON.parse(execFileSync(binary,[src,dst,...args],{encoding:'utf8',timeout:10000}));
  run();assert.deepEqual(fs.readFileSync(dst),dry);
  const m=run('gain','-6');assert.equal(m.frames,1000);assert.equal(m.channels,channels);assert.equal(m.sampleRate,rate);assert.equal(m.clippedSamples,0);assert.ok(Math.abs(m.outputRmsDb-m.inputRmsDb+6)<1e-5);
  const wet=fs.readFileSync(dst);for(let i=44;i<dry.length;i+=2)assert.ok(Math.abs(wet.readInt16LE(i)-dry.readInt16LE(i)*10**(-6/20))<=.51);
  run('highpass','100','compressor','-18','chorus','0.8');assert.equal(fs.readFileSync(dst).length,dry.length);
 }}finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('reject malformed, unsupported and overlong WAV files',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chipdip-invalid-'));
 try{const src=path.join(dir,'in.wav'),dst=path.join(dir,'out.wav');
  const bad=wav(48000,2,10);bad.writeUInt32LE(0xffffffff,40);
  for(const x of [Buffer.from('not a wave'),bad,wav(22050,1,10),wav(48000,1,48000*30+1),wav(48000,2,10).subarray(0,50)]){
   fs.writeFileSync(src,x);assert.throws(()=>execFileSync(binary,[src,dst],{stdio:'pipe',timeout:10000}));assert.equal(fs.existsSync(dst),false);
  }
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('expanded native render reports actual lookahead latency, not intentional echo delay',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chipdip-latency-'));try{
 const src=path.join(dir,'in.wav'),dst=path.join(dir,'out.wav');const b=wav(48000,1,1024);b.fill(0,44);b.writeInt16LE(5000,44);fs.writeFileSync(src,b);
 const run=(...args)=>JSON.parse(execFileSync(binary,['--playground',src,dst,...args],{encoding:'utf8',timeout:10000}));
 assert.equal(run('gain','0').latencyFrames,0);assert.equal(run('delay','75').latencyFrames,0);
 const m=run('--v2-dynamics','lookahead_limiter','-1','1','0','0.7071067811865476','4','10','100','0','80');
 assert.equal(m.latencyFrames,48);const wet=fs.readFileSync(dst);assert.equal(wet.readInt16LE(44+48*2),5000);assert.equal(wet.readInt16LE(44),0);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
