'use strict';
// AI.01: proposed data-only V4 draft contract; not the live project schema.
const {migrateLayoutV3,validateLayout}=require('./layout.cjs');
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const color=x=>typeof x==='string'&&/^#[a-f0-9]{6}$/i.test(x);
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const text=x=>typeof x==='string'&&x.trim().length>0&&x.length<=80&&!/[\x00-\x1f\x7f]/.test(x);
function validateVisualDraft(d,modules){
 if(!exact(d,['version','width','height','background','accent','elements'])||d.version!==4||!int(d.width,320,1200)||!int(d.height,240,1200)||!color(d.background)||!color(d.accent)||!Array.isArray(d.elements)||d.elements.length>192)throw Error('Invalid visual draft');
 const seen=new Set(),controls=[];
 const elements=d.elements.map(e=>{
  const common=['id','kind','x','y','w','h','label'];
  if(!e||!id(e.id)||seen.has(e.id)||!text(e.label)||!int(e.w,1,d.width)||!int(e.h,1,d.height)||!int(e.x,0,d.width-e.w)||!int(e.y,0,d.height-e.h))throw Error('Invalid element identity or geometry');
  seen.add(e.id);
  if(e.kind==='control'){
   if(!exact(e,[...common,'control','binding','hidden','locked'])||!exact(e.binding,['moduleId','key'])||typeof e.hidden!=='boolean'||typeof e.locked!=='boolean')throw Error('Invalid control element');
   controls.push({moduleId:e.binding.moduleId,key:e.binding.key,type:e.control,label:e.label,x:e.x,y:e.y,w:e.w,h:e.h,hidden:e.hidden,locked:e.locked});
   return {...e,binding:{...e.binding}};
  }
  if(e.kind==='rectangle'||e.kind==='text'){
   if(!exact(e,[...common,'color'])||!color(e.color))throw Error('Invalid decoration');
   return {...e,color:e.color.toLowerCase()};
  }
  throw Error('Unsupported visual element');
 });
 validateLayout({version:3,width:d.width,height:d.height,background:d.background,accent:d.accent,controls},modules);
 return {version:4,width:d.width,height:d.height,background:d.background.toLowerCase(),accent:d.accent.toLowerCase(),elements};
}
function migrateVisualDraft(layout,modules){
 const l=migrateLayoutV3(layout,modules);
 return validateVisualDraft({version:4,width:l.width,height:l.height,background:l.background,accent:l.accent,elements:l.controls.map((c,i)=>({id:'element-'+(i+1),kind:'control',x:c.x,y:c.y,w:c.w,h:c.h,label:c.label,control:c.type,binding:{moduleId:c.moduleId,key:c.key},hidden:!!c.hidden,locked:!!c.locked}))},modules);
}
function exportVisualDraftV3(d,modules){
 const v=validateVisualDraft(d,modules);
 if(v.elements.some(e=>e.kind!=='control'))throw Error('Native export does not support decorations in this prototype');
 return validateLayout({version:3,width:v.width,height:v.height,background:v.background,accent:v.accent,controls:v.elements.map(e=>({moduleId:e.binding.moduleId,key:e.binding.key,type:e.control,label:e.label,x:e.x,y:e.y,w:e.w,h:e.h,hidden:e.hidden,locked:e.locked}))},modules);
}
module.exports={validateVisualDraft,migrateVisualDraft,exportVisualDraftV3};
