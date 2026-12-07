'use strict';
// Optional versioned layout data. No markup, executable code, paths or external assets.
const WIDTH=96,HEIGHT=100;
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const color=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
function exact(o,keys){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));}
function validateLayout(layout,modules){
 if(!exact(layout,['version','width','height','background','accent','controls'])||![1,2].includes(layout.version)||
  !integer(layout.width,320,1200)||!integer(layout.height,240,layout.version===2?1200:800)||!color(layout.background)||!color(layout.accent)||
  !Array.isArray(layout.controls)||layout.controls.length>(layout.version===2?96:16))throw Error('Invalid interface layout');
 const ids=new Map(modules.map(m=>[m.id,m])),seen=new Set();
 const controls=layout.controls.map(c=>{
  const v2=layout.version===2,key=v2?c?.key:'value',binding=JSON.stringify([c?.moduleId,key]);
  if(!exact(c,['moduleId','type','label','x','y',...(v2?['key']:[])])||!ids.has(c.moduleId)||!(v2?(key==='value'||key==='mix'||Object.hasOwn(require('./module-registry.json')[ids.get(c.moduleId)?.kind]?.parameters||{},key)):key==='value')||seen.has(binding)||
   !['knob','slider'].includes(c.type)||typeof c.label!=='string'||!c.label.trim()||c.label.length>40||/[\x00-\x1f\x7f]/.test(c.label)||
   !integer(c.x,0,layout.width-WIDTH)||!integer(c.y,0,layout.height-HEIGHT))throw Error('Invalid interface control');
  seen.add(binding);
  return {moduleId:c.moduleId,...(v2?{key}:{}),type:c.type,label:c.label.trim(),x:c.x,y:c.y};
 });
 return {version:layout.version,width:layout.width,height:layout.height,background:layout.background.toLowerCase(),accent:layout.accent.toLowerCase(),controls};
}
module.exports={validateLayout,WIDTH,HEIGHT};
