'use strict';
// AM.01: user-authorized normalized annotations to draft. No vision inference yet.
const {validateVisualDraft}=require('../project-engine/visual-draft-v4.cjs');
function annotationToDraft({authorized,width,height,background,accent,annotations},modules){
 if(authorized!==true||!Array.isArray(annotations)||annotations.length>192||!Number.isInteger(width)||!Number.isInteger(height)||width<320||width>1200||height<240||height>1200)throw Error('Invalid authorized annotation input');
 const unresolved=[],elements=[];
 for(let i=0;i<annotations.length;i++){
  const a=annotations[i],id='annotation-'+(i+1);
  if(!a||![a.x,a.y,a.w,a.h].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||a.w<=0||a.h<=0||a.x+a.w>1||a.y+a.h>1||typeof a.label!=='string'||a.label.length>80||!a.label.trim()||/[\x00-\x1f\x7f]/.test(a.label))throw Error('Invalid annotation geometry or label');
  if(!['knob','slider','rectangle','text'].includes(a.kind))throw Error('Unknown annotation');
  
  const e={id,kind:['knob','slider'].includes(a.kind)?'control':a.kind,x:Math.round(a.x*width),y:Math.round(a.y*height),w:Math.round((a.x+a.w)*width)-Math.round(a.x*width),h:Math.round((a.y+a.h)*height)-Math.round(a.y*height),label:a.label};
  if(e.kind==='control'&&!a.binding){unresolved.push({id,label:a.label,reason:'binding required',control:a.kind,x:e.x,y:e.y,w:e.w,h:e.h});continue;}
  elements.push(e.kind==='control'?{...e,control:a.kind,binding:a.binding,hidden:false,locked:false}:{...e,color:a.color});
 }
 return {draft:validateVisualDraft({version:4,width,height,background,accent,elements},modules),unresolved,requiresReview:true,limitations:['Manual/synthetic annotation input; no screenshot decoding, OCR, vision model or automatic DSP binding.']};
}
module.exports={annotationToDraft};
