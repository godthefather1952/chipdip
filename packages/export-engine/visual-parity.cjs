'use strict';
// AO.01: compare saved authored controls against actual canonical export plan.
// Geometry/parameter evidence only, not native screenshot or DAW interaction.
const {layoutPlan}=require('./layout.cjs');
function auditNativeLayout(project,params){
 const plan=layoutPlan({project,params}),authored=project.layout?.controls||[],differences=[];
 for(const c of authored){
  const key=c.key||'value',q=plan.controls.find(p=>p.moduleId===c.moduleId&&(p.key||'value')===key);
  if(c.hidden){if(q)differences.push({moduleId:c.moduleId,key,reason:'hidden control exported'});continue;}
  if(!q){differences.push({moduleId:c.moduleId,key,reason:'missing authored control'});continue;}
  const p=params.find(p=>p.moduleId===c.moduleId&&(p.key||'value')===key);
  if(q.x!==c.x||q.y!==c.y||q.width!==(c.w??96)||q.height!==(c.h??100)||q.type!==c.type||q.label!==c.label||!p||q.paramId!==p.id)differences.push({moduleId:c.moduleId,key,reason:'geometry or binding mismatch'});
 }
 const added=plan.controls.filter(c=>!authored.some(a=>a.moduleId===c.moduleId&&(a.key||'value')===(c.key||'value'))).map(c=>({moduleId:c.moduleId,key:c.key}));
 return {geometryMatches:differences.length===0,differences,added,canvasChanged:!!project.layout&&(plan.width!==project.layout.width||plan.height!==project.layout.height),warnings:plan.warnings,limitations:['Canonical export plan only; native rendering, pixel comparison and DAW gestures remain separate gates.']};
}
module.exports={auditNativeLayout};
