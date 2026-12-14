'use strict';
// VSTGUI resources are data from the already validated project/layout contract.
// Control tags are the exported VST3 parameter IDs, not designer array indices.
const {layoutPlan}=require('./layout.cjs');
function xmlAttribute(value){
 const str=String(value);
 if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\uFFFE\uFFFF]/u.test(str)||/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(str))throw Error('Invalid XML layout label');
 return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
}
function editorXml(p){
 const q=layoutPlan(p);
 if(!q.enabled)return null;
 const color=v=>'#'+v.toString(16).padStart(6,'0')+'ff';
 const linear=v=>{const s=v/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;};
 const bg=q.background,l=.2126*linear((bg>>16)&255)+.7152*linear((bg>>8)&255)+.0722*linear(bg&255);
 const foreground=l>.179128784747792?0x000000:0xffffff;
 const views=q.controls.map(c=>{
  const tag='p'+c.paramId,normal=(c.initial-c.min)/(c.max-c.min);
  const origin=(x,y)=>`${x}, ${y}`;
  const knob=c.type==='knob';
  // Scale the legacy 96x100 geometry; at 96x100 every number equals the v1/v2 output exactly.
  const sx=c.width/96,sy=c.height/100,ks=Math.round(58*Math.min(sx,sy)),sw=Math.round(20*sx),sh=Math.round(66*sy),top=Math.round(4*sy);
  const control=knob
   ? `<view class="CKnob" control-tag="${tag}" origin="${origin(c.x+Math.round((c.width-ks)/2),c.y+top)}" size="${ks}, ${ks}" default-value="${normal}" circle-drawing="true" corona-drawing="true" corona-color="Accent" handle-color="Accent" handle-line-width="3" corona-inset="5" mouse-enabled="true" wants-focus="true"/>`
   : `<view class="CSlider" control-tag="${tag}" origin="${origin(c.x+Math.round((c.width-sw)/2),c.y+top)}" size="${sw}, ${sh}" default-value="${normal}" orientation="vertical" reverse-orientation="false" draw-frame="true" draw-back="true" draw-value="true" draw-frame-color="Accent" draw-back-color="Track" draw-value-color="Accent" mode="free click" mouse-enabled="true" wants-focus="true"/>`;
  return `    ${control}\n    <view class="CTextLabel" title="${xmlAttribute(c.label)}" origin="${origin(c.x,c.y+c.height-24)}" size="${c.width}, 20" font="~ NormalFont" font-color="Foreground" text-alignment="center" transparent="true" mouse-enabled="false"/>`;
 });
 return `<?xml version="1.0" encoding="UTF-8"?>\n<vstgui-ui-description version="1">\n  <colors>\n    <color name="Background" rgba="${color(q.background)}"/>\n    <color name="Accent" rgba="${color(q.accent)}"/>\n    <color name="Track" rgba="#44444cff"/>\n    <color name="Foreground" rgba="${color(foreground)}"/>\n  </colors>\n  <template class="CViewContainer" name="view" origin="0, 0" size="${q.width}, ${q.height}" background-color="Background" background-color-draw-style="filled" transparent="false">\n${views.join('\n')}\n  </template>\n  <control-tags>\n${q.controls.map(c=>`    <control-tag name="p${c.paramId}" tag="${c.paramId}"/>`).join('\n')}\n  </control-tags>\n</vstgui-ui-description>\n`;
}
module.exports={editorXml};
