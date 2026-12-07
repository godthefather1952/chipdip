'use strict';
const {validateLayout,WIDTH,HEIGHT}=require('../project-engine/layout.cjs');
const literal=s=>'"'+Array.from(Buffer.from(s,'utf8'),b=>'\\'+b.toString(8).padStart(3,'0')).join('')+'"';
function layoutPlan(p){
 if(p.project.version===2){
  const saved=p.project.layout?validateLayout(p.project.layout,p.project.modules):null;
  // Preserve authored legacy controls and append every missing parameter in a separate grid.
  const controls=(saved?.controls||[]).map(c=>({...c,key:c.key||'value'}));
  const missing=p.params.filter(q=>!controls.some(c=>c.moduleId===q.moduleId&&c.key===q.key));
  const width=Math.max(saved?.width||0,missing.length?1152:320);let height=Math.max(240,saved?.height||0);
  for(const q of missing){let found=false;
   for(let y=0;y+HEIGHT<=1200&&!found;y+=HEIGHT)for(let x=0;x+WIDTH<=width&&!found;x+=WIDTH){
    if(controls.some(c=>x<c.x+WIDTH&&x+WIDTH>c.x&&y<c.y+HEIGHT&&y+HEIGHT>c.y))continue;
    controls.push({moduleId:q.moduleId,key:q.key,type:'knob',label:q.name,x,y});height=Math.max(height,y+HEIGHT);found=true;
   }if(!found)throw Error('V2 layout exceeds bounded canvas');
  }
  return {version:2,enabled:true,width,height,background:parseInt((saved?.background||'#202020').slice(1),16),accent:parseInt((saved?.accent||'#ffff00').slice(1),16),controls:controls.map(c=>{const q=p.params.find(x=>x.moduleId===c.moduleId&&x.key===c.key);return {...c,paramId:q.id,min:q.min,max:q.max,initial:q.defaultValue,width:WIDTH,height:HEIGHT,unit:q.unit};})};
 }
 if(!p.project.layout)return {version:1,enabled:false,width:0,height:0,background:0,accent:0,controls:[]};
 const layout=validateLayout(p.project.layout,p.project.modules);
 const controls=layout.controls.map(c=>{
  const q=p.params.find(x=>x.moduleId===c.moduleId);
  if(!q||!Number.isInteger(q.id)||q.id<0||q.id>=0xffffffff||!Number.isFinite(q.min)||!Number.isFinite(q.max)||q.min>=q.max||!Number.isFinite(q.defaultValue)||q.defaultValue<q.min||q.defaultValue>q.max)throw Error('Invalid exported parameter binding');
  return {...c,paramId:q.id,min:q.min,max:q.max,initial:q.defaultValue,width:WIDTH,height:HEIGHT,unit:q.unit};
 });
 if(new Set(controls.map(c=>c.paramId)).size!==controls.length)throw Error('Duplicate exported parameter binding');
 return {version:1,enabled:true,width:layout.width,height:layout.height,background:parseInt(layout.background.slice(1),16),accent:parseInt(layout.accent.slice(1),16),controls};
}
function layoutHeader(p){
 const q=layoutPlan(p),hex=n=>'0x'+n.toString(16).padStart(6,'0')+'u';
 return '#pragma once\n#include <array>\n#include "ui_model.hpp"\nnamespace generated {\n'+
 'inline constexpr std::array<chipdip::ui::Control,'+q.controls.length+'> controls{{\n'+
 q.controls.map(c=>'{'+c.paramId+'u,chipdip::ui::Kind::'+c.type+','+literal(c.label)+','+literal(c.unit)+','+[c.x,c.y,c.width,c.height,c.min,c.max,c.initial].join(',')+'}').join(',\n')+
 '\n}};\ninline constexpr chipdip::ui::Canvas canvas{'+[q.enabled?'true':'false',q.width,q.height,hex(q.background),hex(q.accent)].join(',')+',controls};\nstatic_assert(chipdip::ui::valid(canvas));\n}\n';
}
module.exports={layoutPlan,layoutHeader};
