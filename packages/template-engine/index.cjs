'use strict';
// W06 template library. Templates are ordinary, fully explicit V2 projects wrapped in a
// versioned, data-only manifest. Validation always goes through the project-engine
// (normalize/validateLayout); this module never defines its own project schema.
const {createHash}=require('node:crypto'),{isDeepStrictEqual}=require('node:util');
const {registry,normalize,parameterIds}=require('../project-engine/module-registry.cjs');

const {migrateLayoutV3}=require('../project-engine/layout.cjs');
const MANIFEST_VERSION=1;
const CATEGORIES=Object.freeze(['utility','dynamics','eq','saturation','modulation','delay']);
const EXPORT_TARGETS=Object.freeze(['clap','vst3','standalone','auv2']);
const LICENSES=Object.freeze(['CC0-1.0']);
// Fixed, reviewed list. Nothing is discovered from disk or the network.
const BUILTIN_FILES=Object.freeze(['gain-utility.json','studio-compressor.json','three-band-eq.json']);
const ROLE=/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

function exact(o,keys){return !!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));}
const text=(v,max)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v);
function fail(msg){throw Error('Invalid template: '+msg);}
function deepFreeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const v of Object.values(o))deepFreeze(v);}return o;}

function validateManifest(m){
 if(!m||typeof m!=='object'||Array.isArray(m))fail('manifest must be an object');
 if(m.manifestVersion!==MANIFEST_VERSION)fail('unsupported manifest version '+JSON.stringify(m.manifestVersion));
 if(!exact(m,['manifestVersion','id','version','title','description','category','provenance','requires','exportTargets','project']))fail('unexpected or missing manifest fields');
 if(typeof m.id!=='string'||m.id.length>64||!/^chipdip\.[a-z0-9]+(?:-[a-z0-9]+)*$/.test(m.id))fail('id must look like chipdip.name');
 if(typeof m.version!=='string'||!/^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/.test(m.version))fail('version must be semantic MAJOR.MINOR.PATCH');
 if(!text(m.title,60))fail('title');
 if(!text(m.description,240))fail('description');
 if(!CATEGORIES.includes(m.category))fail('unknown category');
 const pv=m.provenance;
 if(!exact(pv,['origin','author','license','created'])||pv.origin!=='original'||!text(pv.author,80)||!LICENSES.includes(pv.license)||typeof pv.created!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(pv.created))fail('provenance must declare original work, author, an allowed license and a creation date');
 const rq=m.requires;
 if(!exact(rq,['projectVersion','moduleKinds'])||rq.projectVersion!==2||!Array.isArray(rq.moduleKinds)||!rq.moduleKinds.length)fail('requires must name projectVersion 2 and module kinds');
 for(const k of rq.moduleKinds)if(typeof k!=='string'||!Object.hasOwn(registry,k))fail('unknown module kind '+JSON.stringify(k));
 if(new Set(rq.moduleKinds).size!==rq.moduleKinds.length||rq.moduleKinds.some((k,i)=>i&&rq.moduleKinds[i-1]>k))fail('requires.moduleKinds must be sorted and unique');
 if(!Array.isArray(m.exportTargets)||!m.exportTargets.length||new Set(m.exportTargets).size!==m.exportTargets.length||m.exportTargets.some(t=>!EXPORT_TARGETS.includes(t)))fail('exportTargets must be unique known formats');
 const p=m.project;
 if(!p||typeof p!=='object'||p.version!==2)fail('project must be a V2 project');
 if(!Array.isArray(p.modules))fail('project modules');
 const ids=new Set();
 for(const mod of p.modules){
  if(typeof mod?.id!=='string'||!ROLE.test(mod.id)||mod.id.length>32)fail('module ids must be short lowercase role names');
  if(ids.has(mod.id))fail('duplicate module id '+JSON.stringify(mod.id));ids.add(mod.id);
  if(!Object.hasOwn(registry,mod.kind))fail('unknown module kind '+JSON.stringify(mod.kind));
 }
 let canonical;
 try{canonical=normalize(p);}catch(e){fail('project rejected by project-engine: '+e.message);}
 // Every default must be stated explicitly: the template is exactly its canonical form.
 if(!isDeepStrictEqual(canonical,p))fail('project must be canonical and state every parameter explicitly');
 const used=[...new Set(p.modules.map(x=>x.kind))].sort();
 if(!isDeepStrictEqual(used,rq.moduleKinds))fail('requires.moduleKinds must match the project modules exactly');
 if(!p.layout||p.layout.version!==2||!p.layout.controls.length)fail('template needs a V2 layout with bound controls');
 const bound=new Set(p.layout.controls.map(c=>c.moduleId));
 for(const mod of p.modules)if(!bound.has(mod.id))fail('module '+JSON.stringify(mod.id)+' has no bound control');
 for(const t of m.exportTargets){try{parameterIds(p,t);}catch(e){fail('not exportable to '+t+': '+e.message);}}
 return m;
}

let cache=null;
function catalog(){
 if(!cache){
  const seen=new Set();
  cache=deepFreeze(BUILTIN_FILES.map(f=>{
   const m=validateManifest(structuredClone(require('./templates/'+f)));
   if(seen.has(m.id))fail('duplicate template id '+m.id);seen.add(m.id);
   return m;
  }));
 }
 return cache;
}
function get(id){const m=catalog().find(t=>t.id===id);if(!m)throw Error('Unknown template');return m;}
function list(){
 return catalog().map(m=>({id:m.id,version:m.version,title:m.title,description:m.description,category:m.category,
  moduleKinds:[...m.requires.moduleKinds],exportTargets:[...m.exportTargets],provenance:{...m.provenance},controls:m.project.layout.controls.length}));
}
function instanceId(m,nonce,role){
 return role+'-'+createHash('sha256').update(['chipdip:template-instance:v1',m.id,m.version,nonce,role].join('\0')).digest('hex').slice(0,12);
}
// Deterministic: the same template, version and nonce always yield the same project.
// Different nonces yield fresh module IDs (and therefore fresh export parameter IDs).
function instantiate(template,{nonce,name}={}){
 const m=typeof template==='string'?get(template):validateManifest(template);
 if(!text(nonce,128))throw Error('Template instantiation needs a nonce');
 if(name!==undefined&&!text(name,100))throw Error('Invalid project name');
 const map=new Map(m.project.modules.map(x=>[x.id,instanceId(m,nonce,x.id)]));
 if(new Set(map.values()).size!==map.size)throw Error('Instance ID collision');
 const p=structuredClone(m.project);
 p.name=name??m.title;
 p.modules=p.modules.map(x=>({...x,id:map.get(x.id)}));
 p.layout.controls=p.layout.controls.map(c=>({...c,moduleId:map.get(c.moduleId)}));
 p.layout=migrateLayoutV3(p.layout,p.modules);
 return {project:normalize(p),origin:{templateId:m.id,templateVersion:m.version,nonce}};
}
module.exports={MANIFEST_VERSION,CATEGORIES,EXPORT_TARGETS,LICENSES,validateManifest,catalog,list,get,instantiate};
