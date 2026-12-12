'use strict';
// Pure, editor-only state helpers for the three-panel interface designer: layer order, hide/lock
// view state, artboard zoom and numeric property parsing. No DOM, IPC or I/O.
//
// Layer order is the order of layout.controls (index 0 paints first, the last control is on top);
// reordering only permutes that array, so the result stays a valid saved layout.
// Hidden and locked are view state keyed by binding. In layout v3 (V2 projects) the renderer saves
// them as control flags; for older layouts they stay editor-only. Either way they are undoable.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChipdipDesignerEditor=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const ZOOM_MIN=.25,ZOOM_MAX=4,ZOOM_STEPS=Object.freeze([.25,.33,.5,.67,.75,1,1.25,1.5,2,3,4]);
 const REORDER=Object.freeze(['forward','backward','front','back']);
 // Control size limits per type (layout v3). Mirrors packages/project-engine/layout.cjs SIZE.
 const SIZE=Object.freeze({knob:Object.freeze({w:[48,400],h:[48,400]}),slider:Object.freeze({w:[24,400],h:[64,800]})});
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
 const emptyView=()=>({hidden:[],locked:[]});
 // Normalise a view against the bindings that exist: unique, present, in layout order.
 function normalizeView(view,keys){
  const order=new Map(keys.map((k,i)=>[k,i])),pick=list=>[...new Set(Array.isArray(list)?list:[])].filter(k=>order.has(k)).sort((a,b)=>order.get(a)-order.get(b));
  return {hidden:pick(view?.hidden),locked:pick(view?.locked)};
 }
 const isHidden=(view,key)=>view.hidden.includes(key);
 const isLocked=(view,key)=>view.locked.includes(key);
 const isEditable=(view,key)=>!isHidden(view,key)&&!isLocked(view,key);
 // Set (on=true), clear (false) or toggle (undefined, decided by the first key) a flag for keys.
 function setFlag(view,flag,keys,on){
  if(flag!=='hidden'&&flag!=='locked')throw Error('Unknown layer flag');
  const list=new Set(view[flag]),value=on===undefined?!list.has(keys[0]):!!on;
  for(const k of keys)value?list.add(k):list.delete(k);
  return {...view,[flag]:[...list]};
 }
 // Panel rows, top layer first.
 function layerRows(controls,keyOf,view){
  return controls.map((c,index)=>{const key=keyOf(c);return {key,index,label:c.label,type:c.type,hidden:isHidden(view,key),locked:isLocked(view,key)};}).reverse();
 }
 const sameOrder=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
 // Reorder the selected controls. Selected items keep their relative order. Returns a new array,
 // or the same array when nothing would change (so callers can skip an empty undo step).
 function reorder(controls,selected,op,keyOf){
  if(!REORDER.includes(op))throw Error('Unknown layer order operation');
  const sel=new Set(selected),picked=c=>sel.has(keyOf(c));let out=controls.slice();
  if(!out.some(picked))return controls;
  if(op==='front')out=[...out.filter(c=>!picked(c)),...out.filter(picked)];
  else if(op==='back')out=[...out.filter(picked),...out.filter(c=>!picked(c))];
  else if(op==='forward'){for(let i=out.length-2;i>=0;i--)if(picked(out[i])&&!picked(out[i+1]))[out[i],out[i+1]]=[out[i+1],out[i]];}
  else{for(let i=1;i<out.length;i++)if(picked(out[i])&&!picked(out[i-1]))[out[i],out[i-1]]=[out[i-1],out[i]];}
  return sameOrder(out,controls)?controls:out;
 }
 // Move one control to a paint index (0 = bottom). Used by layer-panel drag and drop.
 function moveTo(controls,key,index,keyOf){
  const from=controls.findIndex(c=>keyOf(c)===key);if(from<0||!Number.isInteger(index))return controls;
  const out=controls.slice(),[item]=out.splice(from,1);out.splice(clamp(index,0,out.length),0,item);
  return sameOrder(out,controls)?controls:out;
 }
 function clampZoom(z){const n=Number(z);return Number.isFinite(n)?clamp(Math.round(n*1000)/1000,ZOOM_MIN,ZOOM_MAX):1;}
 function stepZoom(z,dir){
  const cur=clampZoom(z);
  if(dir>0)return ZOOM_STEPS.find(s=>s>cur+1e-6)??ZOOM_MAX;
  return [...ZOOM_STEPS].reverse().find(s=>s<cur-1e-6)??ZOOM_MIN;
 }
 // Largest zoom at which the whole canvas fits the viewport, never above 100%.
 function fitZoom(canvas,viewport,padding=24){
  const w=viewport.width-2*padding,h=viewport.height-2*padding;
  if(!(w>0&&h>0&&canvas.width>0&&canvas.height>0))return 1;
  return clampZoom(Math.min(1,w/canvas.width,h/canvas.height));
 }
 // Numeric fields: integers only, inside [min,max]. Returns {ok,value} or {ok:false,error}.
 function parseInteger(raw,min,max,name='Value'){
  const text=String(raw??'').trim();
  if(!/^-?\d+$/.test(text))return {ok:false,error:name+' must be a whole number.'};
  const value=Number(text);
  if(!Number.isSafeInteger(value)||value<min||value>max)return {ok:false,error:name+' must be '+min+'–'+max+'.'};
  return {ok:true,value};
 }
 // Exact DSP value entry. Finite and inside the parameter range; not rounded to the UI step.
 function parseParameter(raw,spec){
  const text=String(raw??'').trim();
  if(!/^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(text))return {ok:false,error:'Enter a number.'};
  const value=Number(text);
  if(!Number.isFinite(value)||value<spec.min||value>spec.max)return {ok:false,error:'Value must be '+spec.min+' to '+spec.max+'.'};
  return {ok:true,value};
 }
 // Minimal shape check for layouts produced by editor extensions (template/component panels).
 // Mirrors packages/project-engine/layout.cjs for geometry, labels and unique bindings; the
 // project engine still validates the full layout (including registry keys) on save and export.
 function checkLayout(layout,{bindings,keyOf,controlW=96,controlH=100,maxControls=96,sizes=SIZE}){
  const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
  const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b,color=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
  if(!exact(layout,['version','width','height','background','accent','controls'])||![1,2,3].includes(layout.version)||!int(layout.width,320,1200)||!int(layout.height,240,layout.version>=2?1200:800)||
   !color(layout.background)||!color(layout.accent)||!Array.isArray(layout.controls)||layout.controls.length>maxControls)return 'Invalid interface layout';
  const seen=new Set();
  for(const c of layout.controls){
   const v3=layout.version===3,flags=v3&&c&&typeof c==='object'?['hidden','locked'].filter(f=>Object.hasOwn(c,f)):[];
   if(!exact(c,['moduleId','type','label','x','y',...(layout.version>=2?['key']:[]),...(v3?['w','h']:[]),...flags])||flags.some(f=>typeof c[f]!=='boolean'))return 'Invalid interface control';
   const k=keyOf(c);
   if(!bindings.has(k)||seen.has(k))return 'Control binding is missing or duplicated';
   if(!['knob','slider'].includes(c.type)||typeof c.label!=='string'||!c.label.trim()||c.label.length>40||/[\x00-\x1f\x7f]/.test(c.label))return 'Invalid control type or label';
   const w=v3?c.w:controlW,h=v3?c.h:controlH,lim=sizes[c.type];
   if(!int(w,lim.w[0],lim.w[1])||!int(h,lim.h[0],lim.h[1]))return 'Control size out of range';
   if(!int(c.x,0,layout.width-w)||!int(c.y,0,layout.height-h))return 'Control outside the canvas';
   seen.add(k);
  }
  return null;
 }
 return Object.freeze({SIZE,ZOOM_MIN,ZOOM_MAX,ZOOM_STEPS,REORDER,emptyView,normalizeView,isHidden,isLocked,isEditable,setFlag,layerRows,reorder,moveTo,clampZoom,stepZoom,fitZoom,parseInteger,parseParameter,checkLayout});
});
