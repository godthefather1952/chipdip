'use strict';
const {validateLayout,WIDTH,HEIGHT,SIZE}=require('../project-engine/layout.cjs');
// Sizes the native painters (ui_model.hpp, Win32, X11, VSTGUI) can draw. Kept equal to the v3
// schema limits; preflight refuses anything else by name instead of clamping.
const NATIVE_SIZE=SIZE;
const sizeOf=c=>({w:c.w??WIDTH,h:c.h??HEIGHT});
// Export preflight on the saved layout: errors name controls that cannot be drawn natively;
// warnings name hidden controls, which are left out of the exported interface.
function layoutPreflight(project){
 const errors=[],warnings=[],layout=project?.layout;
 if(!layout||!Array.isArray(layout.controls))return {errors,warnings};
 for(const c of layout.controls){
  const name='"'+String(c?.label).slice(0,40)+'" ('+c?.moduleId+(c?.key?'.'+c.key:'')+')',{w,h}=sizeOf(c||{}),limit=NATIVE_SIZE[c?.type];
  if(limit&&!(Number.isInteger(w)&&Number.isInteger(h)&&w>=limit.w[0]&&w<=limit.w[1]&&h>=limit.h[0]&&h<=limit.h[1]))errors.push('Control '+name+' size '+w+'×'+h+' cannot be drawn natively ('+c.type+': width '+limit.w.join('–')+', height '+limit.h.join('–')+').');
  if(c?.hidden===true)warnings.push('Hidden control '+name+' is not included in the exported interface.');
 }
 return {errors,warnings};
}
function checkedLayout(p){
 const pre=layoutPreflight(p.project);
 if(pre.errors.length)throw Error('Export preflight failed: '+pre.errors.join(' '));
 return {saved:validateLayout(p.project.layout,p.project.modules),warnings:pre.warnings};
}
const literal=s=>'"'+Array.from(Buffer.from(s,'utf8'),b=>'\\'+b.toString(8).padStart(3,'0')).join('')+'"';
function layoutPlan(p){
 if(p.project.version===2){
  const {saved,warnings}=p.project.layout?checkedLayout(p):{saved:null,warnings:[]};
  // Preserve authored controls and append every missing parameter in a separate grid.
  // Hidden controls keep their parameter out of the interface (reported as a preflight warning).
  const authored=(saved?.controls||[]).map(c=>({...c,key:c.key||'value',...sizeOf(c)}));
  const controls=authored.filter(c=>!c.hidden);
  const missing=p.params.filter(q=>!authored.some(c=>c.moduleId===q.moduleId&&c.key===q.key));
  const width=Math.max(saved?.width||0,missing.length?1152:320);let height=Math.max(240,saved?.height||0);
  for(const q of missing){let found=false;
   for(let y=0;y+HEIGHT<=1200&&!found;y+=HEIGHT)for(let x=0;x+WIDTH<=width&&!found;x+=WIDTH){
    if(controls.some(c=>x<c.x+c.w&&x+WIDTH>c.x&&y<c.y+c.h&&y+HEIGHT>c.y))continue;
    controls.push({moduleId:q.moduleId,key:q.key,type:'knob',label:q.name,x,y,w:WIDTH,h:HEIGHT});height=Math.max(height,y+HEIGHT);found=true;
   }if(!found)throw Error('V2 layout exceeds bounded canvas');
  }
  return {version:2,enabled:true,warnings,width,height,background:parseInt((saved?.background||'#202020').slice(1),16),accent:parseInt((saved?.accent||'#ffff00').slice(1),16),controls:controls.map(c=>{const q=p.params.find(x=>x.moduleId===c.moduleId&&x.key===c.key);return {...c,paramId:q.id,min:q.min,max:q.max,initial:q.defaultValue,width:c.w,height:c.h,unit:q.unit};})};
 }
 if(!p.project.layout)return {version:1,enabled:false,warnings:[],width:0,height:0,background:0,accent:0,controls:[]};
 const {saved:layout,warnings}=checkedLayout(p);
 const controls=layout.controls.map(c=>{
  const q=p.params.find(x=>x.moduleId===c.moduleId);
  if(!q||!Number.isInteger(q.id)||q.id<0||q.id>=0xffffffff||!Number.isFinite(q.min)||!Number.isFinite(q.max)||q.min>=q.max||!Number.isFinite(q.defaultValue)||q.defaultValue<q.min||q.defaultValue>q.max)throw Error('Invalid exported parameter binding');
  return {...c,paramId:q.id,min:q.min,max:q.max,initial:q.defaultValue,...(({w,h})=>({width:w,height:h}))(sizeOf(c)),unit:q.unit};
 });
 if(new Set(controls.map(c=>c.paramId)).size!==controls.length)throw Error('Duplicate exported parameter binding');
 return {version:1,enabled:true,warnings,width:layout.width,height:layout.height,background:parseInt(layout.background.slice(1),16),accent:parseInt(layout.accent.slice(1),16),controls};
}
function layoutHeader(p){
 const q=layoutPlan(p),hex=n=>'0x'+n.toString(16).padStart(6,'0')+'u';
 return '#pragma once\n#include <array>\n#include "ui_model.hpp"\nnamespace generated {\n'+
 'inline constexpr std::array<chipdip::ui::Control,'+q.controls.length+'> controls{{\n'+
 q.controls.map(c=>'{'+c.paramId+'u,chipdip::ui::Kind::'+c.type+','+literal(c.label)+','+literal(c.unit)+','+[c.x,c.y,c.width,c.height,c.min,c.max,c.initial].join(',')+'}').join(',\n')+
 '\n}};\ninline constexpr chipdip::ui::Canvas canvas{'+[q.enabled?'true':'false',q.width,q.height,hex(q.background),hex(q.accent)].join(',')+',controls};\nstatic_assert(chipdip::ui::valid(canvas));\n}\n';
}
module.exports={layoutPlan,layoutHeader,layoutPreflight};
