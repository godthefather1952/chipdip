'use strict';
// AJ.02: bounded RGB/RGBA PNG decoding; reuse strict chunk/CRC inspection.
// No filesystem, external resources, interlace, palette, ancillary chunks or font parsing.
const {inflateSync}=require('node:zlib');
const {inspectPng}=require('./visual-assets.cjs');
function decodeOwnedPng(bytes){
 const info=inspectPng(bytes),channels=bytes[25]===6?4:3,stride=info.width*channels,expected=(stride+1)*info.height;
 const chunks=[];for(let pos=8;pos<bytes.length;){const len=bytes.readUInt32BE(pos);if(bytes.toString('ascii',pos+4,pos+8)==='IDAT')chunks.push(bytes.subarray(pos+8,pos+8+len));pos+=12+len;}
 const raw=inflateSync(Buffer.concat(chunks),{maxOutputLength:expected});
 if(raw.length!==expected)throw Error('Invalid decoded PNG length');
 const scan=Buffer.alloc(stride*info.height),rgba=Buffer.alloc(info.width*info.height*4);
 function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
 for(let y=0;y<info.height;y++){
  const filter=raw[y*(stride+1)];if(filter>4)throw Error('Invalid PNG filter');
  for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=channels?scan[i-channels]:0,b=y?scan[i-stride]:0,c=y&&x>=channels?scan[i-stride-channels]:0;
   scan[i]=(raw[y*(stride+1)+x+1]+[0,a,b,(a+b)>>1,paeth(a,b,c)][filter])&255;}
 }
 for(let i=0,j=0;i<scan.length;i+=channels,j+=4){rgba[j]=scan[i];rgba[j+1]=scan[i+1];rgba[j+2]=scan[i+2];rgba[j+3]=channels===4?scan[i+3]:255;}
 return {...info,decoded:true,rgba};
}
module.exports={decodeOwnedPng};
