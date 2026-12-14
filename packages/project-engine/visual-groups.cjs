'use strict';
// AN.01: separate draft grouping/style contract; validated and deterministic,
// does not modify live layout or parameter IDs. Group transforms not yet supported.
const {validateVisualDraft}=require('./visual-draft-v4.cjs');
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
function validateGroupedDraft({draft,groups,styles,assignments},modules){
 const d=validateVisualDraft(draft,modules),ids=new Set(d.elements.map(e=>e.id)),groupIds=new Set(),children=new Map(),parent=new Map(),styleIds=new Set();
 if(!Array.isArray(groups)||groups.length>64||!Array.isArray(styles)||styles.length>64||!Array.isArray(assignments)||assignments.length>192)throw Error('Invalid grouping bounds');
 for(const g of groups){
  if(!exact(g,['id','label','children'])||!id(g.id)||ids.has(g.id)||groupIds.has(g.id)||typeof g.label!=='string'||!g.label.trim()||g.label.length>80||/[\x00-\x1f\x7f]/.test(g.label)||!Array.isArray(g.children)||!g.children.length||g.children.length>192)throw Error('Invalid group');
  groupIds.add(g.id);children.set(g.id,g.children);
 }
 for(const g of groups)for(const c of g.children){if(!ids.has(c)&&!groupIds.has(c)||parent.has(c))throw Error('Unknown or multiply parented group member');parent.set(c,g.id);}
 function visit(g,stack,depth){if(stack.has(g)||depth>8)throw Error('Group cycle or depth');const next=new Set(stack).add(g);for(const c of children.get(g))if(groupIds.has(c))visit(c,next,depth+1);}
 for(const g of groupIds)visit(g,new Set(),1);
 for(const s of styles){if(!exact(s,['id','fill','stroke','radius'])||!id(s.id)||styleIds.has(s.id)||!/^#[0-9a-f]{6}$/i.test(s.fill)||!/^#[0-9a-f]{6}$/i.test(s.stroke)||!Number.isInteger(s.radius)||s.radius<0||s.radius>64)throw Error('Invalid style token');styleIds.add(s.id);}
 const assigned=new Set();for(const a of assignments){if(!exact(a,['elementId','styleId'])||!ids.has(a.elementId)||!styleIds.has(a.styleId)||assigned.has(a.elementId))throw Error('Invalid style assignment');assigned.add(a.elementId);}
 return {draft:d,groups:groups.map(g=>({...g,children:[...g.children]})),styles:styles.map(s=>({...s,fill:s.fill.toLowerCase(),stroke:s.stroke.toLowerCase()})),assignments:assignments.map(a=>({...a}))};
}
module.exports={validateGroupedDraft};
