'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{constants}=require('node:fs'),JSON5=require('json5');
const {createHash}=require('node:crypto');
const formats=Object.freeze({'.vst3':'VST3','.clap':'CLAP','.component':'AUv2'});
const MAX_METADATA=256*1024;
const string=v=>typeof v==='string'?v.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,160):'';
function pick(obj,key){return obj&&typeof obj==='object'&&Object.hasOwn(obj,key)?obj[key]:undefined;}
function extract(info){
 const factory=pick(info,'Factory Info'),classes=pick(info,'Classes');
 const safeClasses=Array.isArray(classes)?classes.slice(0,128).filter(x=>x&&typeof x==='object').map(x=>({
  id:string(pick(x,'CID')),name:string(pick(x,'Name')),category:string(pick(x,'Category')),
  vendor:string(pick(x,'Vendor')),version:string(pick(x,'Version')),
  subcategories:Array.isArray(pick(x,'Sub Categories'))?pick(x,'Sub Categories').slice(0,24).map(string).filter(Boolean):[]
 })):[];
 return {name:string(pick(info,'Name')),vendor:string(pick(factory,'Vendor')),version:string(pick(info,'Version')),classes:safeClasses};
}
async function readMetadata(root,parts){
 let target=root;
 for(let i=0;i<parts.length;i++){
  target=path.join(target,parts[i]);
  const s=await fs.lstat(target);
  if(s.isSymbolicLink()||(i===parts.length-1?!s.isFile():!s.isDirectory()))throw Error('Unsafe metadata path');
 }
 const resolved=await fs.realpath(target),relative=path.relative(root,resolved);
 if(!relative||relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative))throw Error('Metadata outside bundle');
 const handle=await fs.open(resolved,constants.O_RDONLY|(constants.O_NOFOLLOW||0)|(constants.O_NONBLOCK||0));
 try{
  const stat=await handle.stat();if(!stat.isFile()||stat.size>MAX_METADATA)throw Error('Metadata exceeds limit or is not a regular file');
  const buf=Buffer.alloc(MAX_METADATA+1);let size=0;
  while(size<buf.length){const {bytesRead}=await handle.read(buf,size,buf.length-size,null);if(!bytesRead)break;size+=bytesRead;}
  if(size>MAX_METADATA)throw Error('Metadata exceeds limit');
  const info=JSON5.parse(buf.subarray(0,size).toString('utf8'));
  if(!info||typeof info!=='object'||Array.isArray(info))throw Error('Invalid module info');
  return extract(info);
 }finally{await handle.close();}
}
async function inspectPlugin(selected){
 if(typeof selected!=='string'||!path.isAbsolute(selected)||selected.length>8192||selected.includes('\0'))throw Error('Select a local plugin file or bundle');
 if(process.platform==='win32'&&selected.startsWith('\\\\'))throw Error('Network paths are not supported');
 const ext=path.extname(selected).toLowerCase(),format=formats[ext];
 if(!format)throw Error('Supported extensions: .vst3, .clap, .component');
 const original=await fs.lstat(selected);
 if(original.isSymbolicLink()||(!original.isDirectory()&&!original.isFile()))throw Error('Select a regular plugin file or bundle, not a link');
 const root=await fs.realpath(selected);
 let metadata={name:'',vendor:'',version:'',classes:[]};
 let metadataStatus='unavailable';
 if(format==='VST3'&&original.isDirectory()){
  for(const parts of [['Contents','Resources','moduleinfo.json'],['Contents','moduleinfo.json']]){
   try{metadata=await readMetadata(root,parts);metadataStatus='declared';break;}
   catch(e){if(e.code!=='ENOENT'){metadataStatus='unreadable';break;}}
  }
 }
 const id=createHash('sha256').update(process.platform==='win32'?root.toLowerCase():root).digest('hex');
 return {...metadata,id,format,name:metadata.name||string(path.basename(selected,ext)),path:root,metadataStatus,
  source:metadataStatus==='declared'?'bundle-declaration':'file-extension',execution:'not-loaded',inspectedAt:new Date().toISOString()};
}
module.exports={inspectPlugin,extract,MAX_METADATA};
