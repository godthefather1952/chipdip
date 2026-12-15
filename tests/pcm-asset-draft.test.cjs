'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {encodePcmAsset,decodePcmAsset}=require('../packages/project-engine/pcm-asset-draft.cjs');
const encode=(kind='ir',rate=48000,planes=[new Float64Array([.5,-.25,0,-0]),new Float32Array([1,-1,.125,.25])])=>encodePcmAsset({authorized:true,kind,rate,planes});
const decode=a=>decodePcmAsset({authorized:true,...a});
test('AU shared PCM candidate has exact canonical little-endian header, interleaved samples and deterministic digest',()=>{
 const a=encode(),b=encode();
 assert.equal(a.bytes.subarray(0,24).toString('hex'),'434450434d3030310102000080bb00000400000000000000');
 assert.equal(a.bytes.subarray(24).toString('hex'),'0000003f0000803f000080be000080bf000000000000003e000000000000803e');
 assert.deepEqual(a,b);
 const out=decode(a);assert.deepEqual(out.planes.map(x=>Array.from(x)),[[.5,-.25,0,0],[1,-1,.125,.25]]);
 assert.equal(out.manifest.sha256,createHash('sha256').update(a.bytes).digest('hex'));
 a.bytes.fill(0);assert.equal(out.planes[0][0],.5);
});
test('AU binds kind, source rate, channel layout and samples into content identity',()=>{
 const a=encode();for(const b of [encode('sample'),encode('ir',44100),encode('ir',48000,[new Float64Array([.5,-.25,0,0])]),encode('ir',48000,[new Float64Array([.5,-.25,0,.1]),new Float32Array([1,-1,.125,.25])])])assert.notEqual(a.manifest.sha256,b.manifest.sha256);
 assert.throws(()=>decode({...a,manifest:{...a.manifest,kind:'sample'}}),/header/);
});
test('AU refuses malformed manifests, shared memory, corruption, unsafe samples and per-kind bounds',()=>{
 const a=encode();assert.throws(()=>decode({...a,manifest:{...a.manifest,path:'../asset'}}),/manifest/);
 const b=Buffer.from(a.bytes);b[b.length-1]^=1;assert.throws(()=>decode({...a,bytes:b}),/digest/);
 const c=Buffer.from(a.bytes);c.writeFloatLE(NaN,24);assert.throws(()=>decode({bytes:c,manifest:{...a.manifest,sha256:createHash('sha256').update(c).digest('hex')}}),/PCM/);
 assert.throws(()=>encode('ir',48000,[new Float64Array([1.01])]),/PCM/);
 assert.throws(()=>encode('ir',48000,[new Float32Array(96001)]),/limit/);
 assert.equal(encode('sample',48000,[new Float32Array(96001)]).manifest.frames,96001);
 assert.throws(()=>encode('sample',48000,[new Float32Array(480001)]),/limit/);
 assert.throws(()=>encode('ir',48000,[new Float32Array(new SharedArrayBuffer(4))]),/planes/);
 assert.throws(()=>decodePcmAsset({...a,authorized:false}),/Authorized/);
 assert.throws(()=>decode({...a,bytes:a.bytes.subarray(0,-1)}),/length/);
});
