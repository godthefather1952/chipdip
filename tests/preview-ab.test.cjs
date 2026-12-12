'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {prepare,parsePcm,fadeSeconds}=require('../apps/desktop/preview-ab.js');
function wave(rate,channels,frames,fn){
 const n=frames*channels*2,b=Buffer.alloc(44+n);b.write('RIFF');b.writeUInt32LE(36+n,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(channels,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*channels*2,28);b.writeUInt16LE(channels*2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n,40);
 for(let i=0;i<frames;i++)for(let c=0;c<channels;c++)b.writeInt16LE(fn(i,c),44+(i*channels+c)*2);return b;
}
test('A6 PCM mono/stereo and all supported rates match actual RMS by attenuation only',()=>{
 for(const rate of [44100,48000,96000])for(const ch of [1,2]){
  const a=wave(rate,ch,1000,(i,c)=>Math.round(10000*Math.sin(i*.1+c))),b=wave(rate,ch,1000,(i,c)=>Math.round(2500*Math.sin(i*.1+c))),p=prepare(a,b);
  assert(p.available);assert.equal(p.dry.frames,1000);assert.equal(p.dry.channels,ch);assert.equal(p.dry.rate,rate);
  assert(p.scales.every(v=>v>0&&v<=1));assert(Math.abs(p.dry.rms*p.scales[0]-p.wet.rms*p.scales[1])<1e-12);
  assert.equal(p.scales[1],1);assert(Math.abs(20*Math.log10(p.scales[0])+12.0412)<.01);
 }
 assert.equal(fadeSeconds,.01);
});
test('A6 silence and mismatched or malformed WAV fail safely',()=>{
 const a=wave(48000,1,100,()=>1000),z=wave(48000,1,100,()=>0);assert.deepEqual(prepare(a,z).scales,[1,1]);assert.equal(prepare(a,z).available,false);
 assert.throws(()=>prepare(a,wave(44100,1,100,()=>1)),/mismatch/);
 assert.throws(()=>parsePcm(a.subarray(0,a.length-1)),/RIFF/);
 const bad=Buffer.from(a);bad.writeUInt32LE(0xffffffff,40);assert.throws(()=>parsePcm(bad),/chunk/);
});
