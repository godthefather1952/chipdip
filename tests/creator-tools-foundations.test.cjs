'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{createHash}=require('node:crypto');
const {analyzePreview}=require('../apps/desktop/preview-analysis.js');
const {createSourceExplorer,MAX_BYTES}=require('../packages/code-studio/source-explorer.cjs');
const {fitOwnedGain}=require('../packages/plugin-intelligence/owned-gain-fit.cjs');
test('calibrated spectrum, waveform bounds, RMS and correlation',()=>{
 const n=4096,rate=48000,k=85,p=Float64Array.from({length:n},(_,i)=>.5*Math.sin(2*Math.PI*k*i/n)),q=Float64Array.from(p,x=>-x);
 const a=analyzePreview({rate,planes:[p,q]},{buckets:32});
 assert.ok(Math.abs(a.channels[0].rms-.5/Math.sqrt(2))<1e-12);assert.ok(Math.abs(a.correlation+1)<1e-12);
 assert.ok(Math.abs(a.channels[0].spectrum[k].amplitude-.5)<1e-12);assert.equal(a.channels[0].spectrum[k].hz,k*rate/n);
 assert.equal(a.channels[0].wave[0].start,0);assert.equal(a.channels[0].wave.at(-1).end,n);
});
test('silence and clipped sample correctly labeled',()=>{const a=analyzePreview({rate:44100,planes:[new Float32Array(1)]});assert.equal(a.channels[0].rmsDbfs,null);assert.equal(a.correlation,null);assert.equal(a.channels[0].spectrum[1].amplitude,0);const b=analyzePreview({rate:44100,planes:[Float32Array.of(-1)]});assert.equal(b.channels[0].fullScaleSamples,1);assert.equal(b.channels[0].peakDbfs,0);});
test('reject invalid PCM and oversized FFT',()=>{for(const p of [Float64Array.of(NaN),Float64Array.of(1.1),new Float64Array(0)])assert.throws(()=>analyzePreview({rate:48000,planes:[p]}));assert.throws(()=>analyzePreview({rate:48000,planes:[Float32Array.of(0),Float32Array.of(0,0)]}));assert.throws(()=>analyzePreview({rate:48000,planes:[Float32Array.of(0)]},{fftSize:8192}));});
async function fixture(fn){const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-source-'));try{await fs.writeFile(path.join(root,'manifest.json'),' {"format":"clap"} ');await fs.writeFile(path.join(root,'generated_project.hpp'),'#pragma once\n');await fn(root);}finally{await fs.rm(root,{recursive:true,force:true});}}
test('source text and digest',()=>fixture(async root=>{const e=await createSourceExplorer(root),r=await e.read('generated_project.hpp');assert.equal(r.text,'#pragma once\n');assert.equal(r.sha256,createHash('sha256').update(r.text).digest('hex'));assert.deepEqual((await e.list()).map(x=>x.name),['generated_project.hpp','manifest.json']);}));
test('source read denies traversal, binary, oversized',()=>fixture(async root=>{const e=await createSourceExplorer(root);for(const name of ['../secret.txt','/etc/passwd','sub/file.cpp','x..hpp'])await assert.rejects(e.read(name));await fs.writeFile(path.join(root,'binary.cpp'),Buffer.from([0,1]));await assert.rejects(e.read('binary.cpp'),/Binary/);await fs.writeFile(path.join(root,'large.cpp'),Buffer.alloc(MAX_BYTES+1));await assert.rejects(e.read('large.cpp'),/exceeds/);}));
test('hard link rejected on both platforms',()=>fixture(async root=>{await fs.link(path.join(root,'generated_project.hpp'),path.join(root,'hard.hpp'));await assert.rejects((await createSourceExplorer(root)).read('hard.hpp'));}));
test('symlink rejected on Linux',{skip:process.platform==='win32'?'Windows symlink privilege is not assumed':false},()=>fixture(async root=>{await fs.symlink(path.join(root,'generated_project.hpp'),path.join(root,'link.hpp'));await assert.rejects((await createSourceExplorer(root)).read('link.hpp'));}));
test('manifest is required',async()=>{const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-source-'));try{await assert.rejects(createSourceExplorer(root));await fs.writeFile(path.join(root,'manifest.json'),'{"format":"unknown"}');await assert.rejects(createSourceExplorer(root),/Unsupported/);}finally{await fs.rm(root,{recursive:true,force:true});}});
function gainFixture(family,fn,g=.5){const input=Float64Array.from({length:2048},(_,i)=>.2*fn(i));return {family,input,reference:Float64Array.from(input,x=>x*g)};}
test('gain fit improves held-out multitone',()=>{const r=fitOwnedGain({fit:gainFixture('sine',i=>Math.sin(i*.1)),evaluate:gainFixture('two-tone',i=>.6*Math.cos(i*.3)+.4*Math.sin(i*.17))});assert.ok(Math.abs(r.gainDb-20*Math.log10(.5))<1e-12);assert.ok(r.heldOutRelativeRmsError<1e-12);assert.ok(r.baselineRelativeRmsError>.99);});
test('mismatch remains visible',()=>{const r=fitOwnedGain({fit:gainFixture('sine',i=>Math.sin(i*.1)),evaluate:gainFixture('step',i=>i%100<50?1:-1,.7)});assert.ok(r.heldOutRelativeRmsError>.25);});
test('gain fit refuses unsupported fixtures',()=>{const f=gainFixture('a',i=>Math.sin(i));assert.throws(()=>fitOwnedGain({fit:f,evaluate:gainFixture('a',i=>Math.cos(i))}),/independent/);assert.throws(()=>fitOwnedGain({fit:gainFixture('a',()=>0),evaluate:gainFixture('b',i=>Math.cos(i))}),/Silent/);assert.throws(()=>fitOwnedGain({fit:gainFixture('a',i=>Math.sin(i),-1),evaluate:gainFixture('b',i=>Math.cos(i))}),/Positive/);});

test('source explorer refuses later modifications and additions to its authorized snapshot',()=>fixture(async root=>{
 const e=await createSourceExplorer(root),old=await e.read('generated_project.hpp');
 await fs.writeFile(path.join(root,'generated_project.hpp'),'#pragma once\n// replaced\n');
 await assert.rejects(e.read('generated_project.hpp'),/snapshot changed/);
 await fs.writeFile(path.join(root,'late.cpp'),'int x;');await assert.rejects(e.read('late.cpp'),/snapshot changed/);
 assert.ok(!(await e.list()).some(x=>x.name==='late.cpp'));
 const fresh=await createSourceExplorer(root);assert.notEqual((await fresh.read('generated_project.hpp')).sha256,old.sha256);
}));
