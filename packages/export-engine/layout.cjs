'use strict';
const {validateLayout,WIDTH,HEIGHT}=require('../project-engine/layout.cjs');
const literal=s=>'"'+Array.from(Buffer.from(s,'utf8'),b=>'\\'+b.toString(8).padStart(3,'0')).join('')+'"';
function layoutPlan(p){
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
