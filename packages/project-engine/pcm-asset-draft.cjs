'use strict';
// AU.01: candidate shared D10/D13 canonical PCM envelope. No project schema,
// public module registration, native loader, path IO, or rights verification.
const {createHash,timingSafeEqual}=require('node:crypto');
const MAGIC=Buffer.from('CDPCM001','ascii'),HEADER=24;
const KINDS=Object.freeze({ir:1,sample:2}),NAMES=Object.freeze({1:'ir',2:'sample'});
const ENCODING='float32le-interleaved',MAX_BYTES=HEADER+1048576*2*4;
const fail=message=>{throw Error(message);};
function dimensions(kind,rate,channels,frames){
 if(!Object.hasOwn(KINDS,kind)||!Number.isInteger(rate)||rate<8000||rate>768000||![1,2].includes(channels)||!Number.isSafeInteger(frames)||frames<1)fail('Invalid PCM asset dimensions');
 const cap=kind==='ir'?Math.min(131072,2*rate):Math.min(1048576,10*rate);
 if(frames>cap)fail('PCM asset exceeds kind limit');
 return HEADER+frames*channels*4;
}
function manifestFor(kind,rate,channels,frames,bytes){
 return {version:1,kind,encoding:ENCODING,rate,channels,frames,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
}
function verifySample(x){if(!Number.isFinite(x)||Math.abs(x)>1)fail('Invalid normalized PCM');}
function encodePcmAsset({authorized,kind,rate,planes}={}){
 if(authorized!==true)fail('Authorized PCM required');
 if(!Array.isArray(planes)||![1,2].includes(planes.length))fail('Invalid PCM planes');
 const channels=planes.length,frames=planes[0]?.length,length=dimensions(kind,rate,channels,frames);
 for(const p of planes)if(!(p instanceof Float32Array||p instanceof Float64Array)||p.buffer instanceof SharedArrayBuffer||p.length!==frames)fail('Invalid PCM planes');
 const bytes=Buffer.alloc(length);MAGIC.copy(bytes);bytes[8]=KINDS[kind];bytes[9]=channels;bytes.writeUInt32LE(rate,12);bytes.writeUInt32LE(frames,16);
 for(let i=0;i<frames;i++)for(let c=0;c<channels;c++){
  const x=planes[c][i];verifySample(x);const v=Math.fround(x);bytes.writeFloatLE(v===0?0:v,HEADER+4*(i*channels+c));
 }
 return {manifest:manifestFor(kind,rate,channels,frames,bytes),bytes};
}
function decodePcmAsset({authorized,manifest,bytes}={}){
 if(authorized!==true)fail('Authorized PCM required');
 const keys=['version','kind','encoding','rate','channels','frames','bytes','sha256'];
 if(!manifest||typeof manifest!=='object'||Array.isArray(manifest)||Object.keys(manifest).length!==keys.length||keys.some(k=>!Object.hasOwn(manifest,k))||manifest.version!==1||manifest.encoding!==ENCODING||typeof manifest.sha256!=='string'||!/^[a-f0-9]{64}$/.test(manifest.sha256))fail('Invalid PCM manifest');
 const {kind,rate,channels,frames}=manifest,length=dimensions(kind,rate,channels,frames);
 if(!Buffer.isBuffer(bytes)||bytes.buffer instanceof SharedArrayBuffer||bytes.length!==length||length!==manifest.bytes||length>MAX_BYTES)fail('Invalid PCM asset length');
 // Read from a private snapshot of exactly the bytes hashed; caller can mutate
 // its original buffer after return without changing decoded PCM.
 const b=Buffer.from(bytes),actual=createHash('sha256').update(b).digest();
 if(!timingSafeEqual(actual,Buffer.from(manifest.sha256,'hex')))fail('PCM digest mismatch');
 if(!b.subarray(0,8).equals(MAGIC)||NAMES[b[8]]!==kind||b[9]!==channels||b.readUInt16LE(10)!==0||b.readUInt32LE(12)!==rate||b.readUInt32LE(16)!==frames||b.readUInt32LE(20)!==0)fail('PCM header mismatch');
 // Validate all samples before allocating the decoded arrays.
 for(let i=HEADER;i<length;i+=4){const x=b.readFloatLE(i);verifySample(x);if(Object.is(x,-0))fail('Noncanonical PCM zero');}
 const planes=Array.from({length:channels},()=>new Float32Array(frames));
 for(let i=0;i<frames;i++)for(let c=0;c<channels;c++)planes[c][i]=b.readFloatLE(HEADER+4*(i*channels+c));
 return {manifest:manifestFor(kind,rate,channels,frames,b),planes};
}
module.exports={encodePcmAsset,decodePcmAsset};
