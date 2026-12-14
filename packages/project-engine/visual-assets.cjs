'use strict';
// AJ.01: project-local asset inspection, not renderer or full PNG decoding.
const {createHash}=require('node:crypto');
const MAX_BYTES=4*1024*1024,MAX_DIM=2048;
function inspectPng(bytes){
 if(!Buffer.isBuffer(bytes)||bytes.length<45||bytes.length>MAX_BYTES||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('Invalid PNG bounds or signature');
 let offset=8,width=0,height=0,seenData=false,ended=false,dataEnded=false;
 function crc(b){let n=0xffffffff;for(const v of b){n^=v;for(let j=0;j<8;j++)n=(n>>>1)^((n&1)?0xedb88320:0);}return (n^0xffffffff)>>>0;}
 while(offset+12<=bytes.length){
  const len=bytes.readUInt32BE(offset),end=offset+12+len;if(end>bytes.length)throw Error('Truncated PNG chunk');
  const type=bytes.toString('ascii',offset+4,offset+8),data=bytes.subarray(offset+8,end-4);
  if(crc(bytes.subarray(offset+4,end-4))!==bytes.readUInt32BE(end-4))throw Error('Invalid PNG CRC');
  if(offset===8){if(type!=='IHDR'||len!==13)throw Error('Invalid PNG header');width=data.readUInt32BE(0);height=data.readUInt32BE(4);
   if(width<1||height<1||width>MAX_DIM||height>MAX_DIM||data[8]!==8||![2,6].includes(data[9])||data[10]||data[11]||data[12])throw Error('Unsupported PNG dimensions or format');
  }else if(type==='IDAT'){if(dataEnded||!len)throw Error('Invalid PNG data');seenData=true;}
  else if(type==='IEND'){if(len||!seenData||end!==bytes.length)throw Error('Invalid PNG ending');ended=true;}
  else throw Error('Unsupported PNG chunk');
  if(seenData&&type!=='IDAT')dataEnded=true;
  offset=end;if(ended)break;
 }
 if(!ended)throw Error('Missing PNG end');
 return {kind:'png',width,height,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,decoded:false};
}
// Deliberately small original SVG subset: flat rectangles/circles; no XML entities,
// scripts, external references, CSS, fonts, paths, transforms, or arbitrary attributes.
function parseSimpleSvg(source){
 if(typeof source!=='string'||source.length>65536)throw Error('Invalid SVG bounds');
 const root=/^\s*<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="([0-9]{1,4})" height="([0-9]{1,4})">([\s\S]*)<\/svg>\s*$/.exec(source);
 if(!root)throw Error('Unsupported SVG root');
 const width=+root[1],height=+root[2];if(width<1||height<1||width>MAX_DIM||height>MAX_DIM)throw Error('SVG dimensions');
 let rest=root[3].trim();const shapes=[];
 while(rest.length){
  const r=/^<rect x="(\d{1,4})" y="(\d{1,4})" width="(\d{1,4})" height="(\d{1,4})" fill="(#[a-fA-F0-9]{6})"\s*\/>/.exec(rest);
  const c=/^<circle cx="(\d{1,4})" cy="(\d{1,4})" r="(\d{1,4})" fill="(#[a-fA-F0-9]{6})"\s*\/>/.exec(rest);
  if(r){const [x,y,w,h]=r.slice(1,5).map(Number);if(!w||!h||x+w>width||y+h>height)throw Error('SVG shape outside canvas');shapes.push({kind:'rectangle',x,y,w,h,color:r[5].toLowerCase()});rest=rest.slice(r[0].length).trim();}
  else if(c){const [cx,cy,radius]=c.slice(1,4).map(Number);if(!radius||cx-radius<0||cy-radius<0||cx+radius>width||cy+radius>height)throw Error('SVG shape outside canvas');shapes.push({kind:'circle',cx,cy,radius,color:c[4].toLowerCase()});rest=rest.slice(c[0].length).trim();}
  else throw Error('Unsupported SVG element');
  if(shapes.length>192)throw Error('SVG shape cap');
 }
 if(!shapes.length)throw Error('Empty SVG');
 return {kind:'svg-shapes',width,height,shapes,sha256:createHash('sha256').update(source).digest('hex')};
}
module.exports={inspectPng,parseSimpleSvg};
