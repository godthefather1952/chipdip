'use strict';
// Transfer only user-selected supported control annotations; never import arbitrary decoration or DSP changes.
const {normalize}=require('./module-registry.cjs');
function validateReviewedControls(project,review,bindings){
 const p=normalize(project);if(project.version!==2||!review||!Array.isArray(review.unresolved)||review.unresolved.length>192||!Array.isArray(bindings)||!bindings.length||bindings.length>96)throw Error('Select controls in a V2 project');
 const d=review.draft;if(!d||d.version!==4)throw Error('Invalid review draft');
 const seen=new Set(),controls=bindings.map(b=>{
  if(!b||typeof b.id!=='string'||seen.has(b.id))throw Error('Duplicate reviewed annotation');seen.add(b.id);
  const q=review.unresolved.find(x=>x.id===b.id);if(!q||!['knob','slider'].includes(q.control))throw Error('Unsupported reviewed annotation');
  return {moduleId:b.moduleId,key:b.key,type:q.control,label:q.label,x:q.x,y:q.y,w:q.w,h:q.h};
 });
 return normalize({...p,layout:{version:3,width:d.width,height:d.height,background:d.background,accent:d.accent,controls}}).layout;
}
module.exports={validateReviewedControls};
