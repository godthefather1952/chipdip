'use strict';
const kinds = Object.freeze({gain:{min:-36,max:12,default:0},lowpass:{min:40,max:18000,default:1500},saturation:{min:1,max:8,default:2}});
function validate(p){
 if(!p || p.version!==1 || typeof p.name!=='string' || !p.name.trim() || p.name.length>100) throw Error('Invalid project name or schema');
 const bounded=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
 if(!bounded(p.toneHz,20,18000)||!bounded(p.inputDb,-60,-6)||!Array.isArray(p.modules)||p.modules.length>16) throw Error('Invalid tone or chain');
 const ids=new Set();
 const modules=p.modules.map(m=>{
  if(!m||typeof m.id!=='string'||!m.id||m.id.length>100||ids.has(m.id)||!Object.hasOwn(kinds,m.kind)||!bounded(m.value,kinds[m.kind].min,kinds[m.kind].max)) throw Error('Invalid module');
  ids.add(m.id);return {id:m.id,kind:m.kind,value:m.value};
 });
 return {version:1,name:p.name.trim(),toneHz:p.toneHz,inputDb:p.inputDb,modules};
}
function fresh(){return {version:1,name:'Untitled',toneHz:440,inputDb:-18,modules:[{id:'gain-1',kind:'gain',value:0}]};}
module.exports={validate,fresh,kinds};
