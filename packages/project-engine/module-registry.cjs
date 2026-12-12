'use strict';
const {createHash}=require('node:crypto'),{validate,kinds}=require('./project.cjs'),{migrateV1}=require('./migration-v2.cjs');
const raw=require('./module-registry.json'),{validateLayout}=require('./layout.cjs');
const registry=Object.freeze(Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,Object.freeze({parameters:Object.freeze(Object.fromEntries(Object.entries(v.parameters).map(([n,s])=>[n,Object.freeze(s)])))})])));
function exact(o,keys){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));}
const MAX_CHAIN_PARAMETERS=96;
function parameterTotal(modules){return modules.reduce((n,m)=>{if(!m||!Object.hasOwn(registry,m.kind))throw Error('Unknown module');return n+Object.keys(registry[m.kind].parameters).length;},0);}
function requireParameterBudget(modules){const count=parameterTotal(modules);if(count>MAX_CHAIN_PARAMETERS)throw Error('Chain has '+count+' DSP parameters; maximum '+MAX_CHAIN_PARAMETERS+'. Remove a module.');return count;}
function normalize(input){
 const p=input?.version===1?migrateV1(input):input;
 if(!p||p.version!==2||!exact(p,['version','name','toneHz','inputDb','modules',...(Object.hasOwn(p,'layout')?['layout']:[])])||!Array.isArray(p.modules))throw Error('Invalid v2 project');
 requireParameterBudget(p.modules);if(p.modules.length>16)throw Error('Maximum 16 modules.');
 const modules=p.modules.map(m=>{
  if(!exact(m,['id','kind','parameters'])||!Object.hasOwn(registry,m.kind)||!m.parameters||typeof m.parameters!=='object'||Array.isArray(m.parameters)||!Object.hasOwn(m.parameters,'value'))throw Error('Invalid module');
  const specs=registry[m.kind].parameters;
  for(const k of Object.keys(m.parameters))if(!Object.hasOwn(specs,k))throw Error('Unknown parameter');
  const parameters={};
  for(const [k,s] of Object.entries(specs)){const v=Object.hasOwn(m.parameters,k)?m.parameters[k]:s.default;if(typeof v!=='number'||!Number.isFinite(v)||v<s.min||v>s.max)throw Error('Invalid parameter');parameters[k]=v;}
  return {id:m.id,kind:m.kind,parameters};
 });
 const {layout,...base}=p;
 const legacy=validate({...base,version:1,modules:modules.map(m=>({id:m.id,kind:Object.hasOwn(kinds,m.kind)?m.kind:'gain',value:Object.hasOwn(kinds,m.kind)?m.parameters.value:0}))});
 const result={...legacy,version:2,modules};if(Object.hasOwn(p,'layout'))result.layout=validateLayout(layout,modules);return result;
}
function isDynamicsKind(kind){return ['studio_compressor','lookahead_limiter','studio_gate','downward_expander','de_esser','transient_shaper','upward_compressor'].includes(kind);}
function parameterIds(project,format){
 if(!['clap','vst3','auv2','standalone'].includes(format))throw Error('Invalid format');
 const p=normalize(project),masked=format==='vst3'||format==='auv2',used=new Set(masked?[0x7fffffff]:[0xffffffff]),result=[];
 if(format==='clap'&&p.modules.some(m=>isDynamicsKind(m.kind)))used.add(0xfffffffe);
 for(const m of p.modules)for(const key of Object.keys(registry[m.kind].parameters)){
  // Preserve the original value ID exactly. Namespaced new IDs are collision-checked.
  const digest=createHash('sha256').update(key==='value'?m.id:'chipdip:param:v2:'+JSON.stringify([m.id,key])).digest();
  const raw=digest.readUInt32LE(0),id=masked?raw&0x7fffffff:raw;
  if(used.has(id))throw Error('Parameter ID collision');used.add(id);result.push({moduleId:m.id,key,id});
 }
 return result;
}
module.exports={registry,normalize,parameterIds,MAX_CHAIN_PARAMETERS,parameterTotal,requireParameterBudget,isDynamicsKind};
