'use strict';
// Optional versioned layout data. No markup, executable code, paths or external assets.
// v1/v2: every control is a fixed 96x100 box (WIDTH/HEIGHT). v3 (project v2 only): each control
// carries integer w/h inside per-type limits (SIZE) and optional hidden/locked booleans.
const WIDTH=96,HEIGHT=100;
const SIZE=Object.freeze({knob:Object.freeze({w:[48,400],h:[48,400]}),slider:Object.freeze({w:[24,400],h:[64,800]})});
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const color=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
function exact(o,keys){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));}
function validateLayout(layout,modules){
 const version=layout?.version,keyed=version===2||version===3;
 if(!exact(layout,['version','width','height','background','accent','controls'])||![1,2,3].includes(version)||
  !integer(layout.width,320,1200)||!integer(layout.height,240,keyed?1200:800)||!color(layout.background)||!color(layout.accent)||
  !Array.isArray(layout.controls)||layout.controls.length>(keyed?96:16))throw Error('Invalid interface layout');
 const ids=new Map(modules.map(m=>[m.id,m])),seen=new Set();
 const controls=layout.controls.map(c=>{
  const key=keyed?c?.key:'value',binding=JSON.stringify([c?.moduleId,key]);
  const flags=version===3&&c&&typeof c==='object'?['hidden','locked'].filter(f=>Object.hasOwn(c,f)):[];
  if(!exact(c,['moduleId','type','label','x','y',...(keyed?['key']:[]),...(version===3?['w','h']:[]),...flags])||!ids.has(c.moduleId)||!(keyed?(key==='value'||key==='mix'||Object.hasOwn(require('./module-registry.json')[ids.get(c.moduleId)?.kind]?.parameters||{},key)):key==='value')||seen.has(binding)||
   !['knob','slider'].includes(c.type)||typeof c.label!=='string'||!c.label.trim()||c.label.length>40||/[\x00-\x1f\x7f]/.test(c.label)||flags.some(f=>typeof c[f]!=='boolean'))throw Error('Invalid interface control');
  const w=version===3?c.w:WIDTH,h=version===3?c.h:HEIGHT,limit=SIZE[c.type];
  if(!integer(w,limit.w[0],limit.w[1])||!integer(h,limit.h[0],limit.h[1]))throw Error('Invalid interface control size');
  if(!integer(c.x,0,layout.width-w)||!integer(c.y,0,layout.height-h))throw Error('Invalid interface control');
  seen.add(binding);
  // Flags are saved only when true, so a layout round-trips to one canonical form.
  return {moduleId:c.moduleId,...(keyed?{key}:{}),type:c.type,label:c.label.trim(),x:c.x,y:c.y,...(version===3?{w,h}:{}),...(c.hidden===true?{hidden:true}:{}),...(c.locked===true?{locked:true}:{})};
 });
 return {version,width:layout.width,height:layout.height,background:layout.background.toLowerCase(),accent:layout.accent.toLowerCase(),controls};
}
// v1/v2 -> v3: every control becomes an explicit 96x100 box; geometry, order and bindings unchanged.
function migrateLayoutV3(layout,modules){
 const l=validateLayout(layout,modules);
 if(l.version===3)return l;
 return validateLayout({...l,version:3,controls:l.controls.map(c=>({...c,key:c.key||'value',w:WIDTH,h:HEIGHT}))},modules);
}
// v3 -> v2, only when nothing v3-specific would be lost (all 96x100, no saved flags).
function toLayoutV2(layout,modules){
 const l=validateLayout(layout,modules);
 if(l.version!==3)return l;
 if(l.controls.some(c=>c.w!==WIDTH||c.h!==HEIGHT||c.hidden||c.locked))throw Error('Layout uses v3 sizes or flags; cannot save as v2');
 return validateLayout({...l,version:2,controls:l.controls.map(({w,h,...c})=>c)},modules);
}
module.exports={validateLayout,migrateLayoutV3,toLayoutV2,WIDTH,HEIGHT,SIZE};
