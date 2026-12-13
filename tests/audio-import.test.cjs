'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {parsePcm,prepare}=require('../apps/desktop/preview-ab.js');
const bin=path.join(__dirname,'../build/native/bin','chipdip-wav-process'+(process.platform==='win32'?'.exe':''));
function wave(bits,rate,frames,format=1){
 const step=bits/8,b=Buffer.alloc(44+frames*step);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(format,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*step,28);b.writeUInt16LE(step,32);b.writeUInt16LE(bits,34);b.write('data',36);b.writeUInt32LE(b.length-44,40);
 for(let i=0;i<frames;i++){const x=Math.sin(i*.1)*.2;const p=44+i*step;if(format===3)b.writeFloatLE(x,p);else b.writeIntLE(Math.round(x*2**(bits-1)),p,step);}return b;
}
const run=(...args)=>execFileSync(bin,args,{encoding:'utf8',timeout:120000});
// Deterministic generated 1 kHz tone encoded with FFmpeg; no external recording or download.
const MP3='SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYxLjcuMTAzAAAAAAAAAAAAAAD/+0DAAAAAAAAAAAAAAAAAAAAAAABJbmZvAAAADwAAAAMAAAHvAJOTk5OTk5OTk5OTk5OTk5OTk5OTk5OTk5OTk5OTk5OTk8rKysrKysrKysrKysrKysrKysrKysrKysrKysrKysrKyv///////////////////////////////////////////wAAAABMYXZjNjEuMTkAAAAAAAAAAAAAAAAkBFwAAAAAAAAB7//ppD8AAAAAAP/7EMQAAAR4I2FUMIAwngipgzRwAEUAbTukAAd3d3Py3DgYGBualAQRB8P8EOD4PvqBA4XDHT7uXfZh3//oJi9vjoj0dzrLkThG9kh2UjJwhAb4LR4bfjYFTvUDQl+dBpXTYNv/t/dG//sSxAOABWQlGhngAACmCujDNnAAKUKTYMQU3i+YDppJ8IFiGN0BcbssMJhhhKHAjB0YiYbNf17lf//IVz+rjwqHNuCSk7QHQgOLR1nGIti4PAAAI/IA4If8aGfhE036V/96mXZcl/Yz//sQxAMDxTw5SB2EgAgAADSAAAAEZuSppScpbEABMAzAEsyg6sVyQsGkVqoUKFDJ4KCivBQU34oLTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=';
const FLAC='ZkxhQwAAACISABIAAAIhAAIhCsRA8AAABuSy9S7Es+pJRrzevusFv24HhAAALAwAAABMYXZmNjEuNy4xMDMBAAAAFAAAAGVuY29kZXI9TGF2ZjYxLjcuMTAz//h5CAAG47hOAAACRQR/BqEIoQp1DBINcOYh5e37z1vqd/wAnGHCPSGAAcJTJhyQ0IXkmUkzmSSZhDNAmTMhmSZSfOTmQnJSEM5DTIWeehpmZklJDkyHJPMs5Qp+QskocOTDMOHMmlKZykmZkkKYYcPk8PkiT85JmZJJSQsksynwyyeSGcyEzDhzPkoZPJmeE5CZDJkLJzT85OSTMMzIUhnMmZmXM0yFQ4SmTDkhoQvJMpJnMkkzCGaBMmZDMkyk+cnMhOSkIZyGmQs89DTMzJKSHJkOSeZZyhT8hZJQ4cmGYcOZNKUzlJMzJIUww4fJ4fJEn5yTMySSkhZJZlPhlk8kM5kJmHDmfJQyeTM8JyEyGTIWTmn5yckmYZmQpDOZMzMuZpkKhwlMmHJDQheSZSTOZJJmEM0CZMyGZJlJ85OZCclIQzkNMhZ56GmZmSUkOTIck8yzlCn5CyShw5MMw4cyaUpnKSZmSQphhw+Tw+SJPzkmZkklJCySzKfDLJ5IZzITMOHM+Shk8mZ4TkJkMmQsnNPzk5JMwzMkzMmTMzLmaZCocJTJhyQ0IXkmUkzmSSZhDNAmTMhmSZSfOTmQnJSEM5DTIWeehpmZklJDkyHJPMs5Qp+QskocOTDMOHMmlKZykmZkkKYYcPk8PkiT85JmZJJSQsksynwyyeSGcyEzDhzPkoZPJmeE5CZDJkLJzT85OSTMMzJMzJkzMy5kZKA=';
test('expanded import accepts generated MP3, FLAC, PCM24 and float32 and measures native gain',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'chipdip-import-test-'));
 try{const source=path.join(dir,'source.audio'),dry=path.join(dir,'dry.wav'),wet=path.join(dir,'wet.wav');
 for(const bytes of [Buffer.from(MP3,'base64'),Buffer.from(FLAC,'base64'),wave(24,88200,1000),wave(32,176400,1000,3)]){
  fs.writeFileSync(source,bytes);run('--decode-import',source,dry);
  const m=JSON.parse(run('--playground',dry,wet,'gain','-6'));
  const p=prepare(fs.readFileSync(dry),fs.readFileSync(wet),{expanded:true});
  assert.equal(p.dry.format,3);assert.ok(p.dry.rms>0);assert.ok(Math.abs(m.outputRmsDb-m.inputRmsDb+6)<1e-4);assert.ok(Math.abs(20*Math.log10(p.wet.rms/p.dry.rms)+6)<1e-4);
 }
 const long=wave(16,44100,44100*31);fs.writeFileSync(source,long);run('--decode-import',source,dry);assert.deepEqual(fs.readFileSync(dry),long);run('--playground',dry,wet);assert.equal(parsePcm(fs.readFileSync(wet),{expanded:true}).frames,44100*31);assert.throws(()=>parsePcm(fs.readFileSync(wet)),/data/);
 fs.rmSync(dry);fs.writeFileSync(source,Buffer.from('not audio'));assert.throws(()=>run('--decode-import',source,dry));assert.equal(fs.existsSync(dry),false);
 const bad=wave(24,88200,1000);bad.writeUInt16LE(2,32);fs.writeFileSync(source,bad);assert.throws(()=>run('--decode-import',source,dry));assert.equal(fs.existsSync(dry),false);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
