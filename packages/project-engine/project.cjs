'use strict';
const {validateLayout}=require('./layout.cjs');
const kinds=Object.freeze(Object.fromEntries(Object.entries({"gain":{"min":-36,"max":12,"default":0,"label":"Gain (dB)","step":0.1},"lowpass":{"min":40,"max":18000,"default":1500,"label":"Low-pass (Hz)","step":1},"saturation":{"min":1,"max":8,"default":2,"label":"Saturation (drive)","step":0.1},"highpass":{"min":40,"max":18000,"default":100,"label":"High-pass (Hz)","step":1},"compressor":{"min":-60,"max":0,"default":-18,"label":"Compressor threshold (dB)","step":0.1},"limiter":{"min":-24,"max":0,"default":-1,"label":"Peak clipper (dB)","step":0.1},"gate":{"min":-60,"max":0,"default":-45,"label":"Gate threshold (dB)","step":0.1},"delay":{"min":1,"max":100,"default":75,"label":"Delay (ms)","step":1},"tremolo":{"min":0.1,"max":10,"default":3,"label":"Tremolo (Hz)","step":0.1},"chorus":{"min":0.1,"max":10,"default":0.8,"label":"Chorus (Hz)","step":0.1},"ambience":{"min":0,"max":0.75,"default":0.5,"label":"Comb ambience (feedback)","step":0.01}}).map(([kind,spec])=>[kind,Object.freeze(spec)])));
function validate(p){
 if(!p || p.version!==1 || typeof p.name!=='string' || !p.name.trim() || p.name.length>100) throw Error('Invalid project name or schema');
 const bounded=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
 if(!bounded(p.toneHz,20,18000)||!bounded(p.inputDb,-60,-6)||!Array.isArray(p.modules)||p.modules.length>16) throw Error('Invalid tone or chain');
 const ids=new Set();
 const modules=p.modules.map(m=>{
  if(!m||typeof m.id!=='string'||!m.id||m.id.length>100||ids.has(m.id)||!Object.hasOwn(kinds,m.kind)||!bounded(m.value,kinds[m.kind].min,kinds[m.kind].max)) throw Error('Invalid module');
  ids.add(m.id);return {id:m.id,kind:m.kind,value:m.value};
 });
 const project={version:1,name:p.name.trim(),toneHz:p.toneHz,inputDb:p.inputDb,modules};
 if(Object.hasOwn(p,'layout')){if(p.layout?.version!==1)throw Error('Invalid V1 layout');project.layout=validateLayout(p.layout,modules);}
 return project;
}
function fresh(){return {version:1,name:'Untitled',toneHz:440,inputDb:-18,modules:[{id:'gain-1',kind:'gain',value:0}]};}
module.exports={validate,fresh,kinds};
