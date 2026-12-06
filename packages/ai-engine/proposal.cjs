'use strict';
// Provider-neutral, data-only contract. No execution or model/network access.
const {validate,kinds}=require('../project-engine/project.cjs');
const MAX_BYTES=32768;
function exact(obj,keys){
 if(!obj||typeof obj!=='object'||Array.isArray(obj)||Object.keys(obj).length!==keys.length||!keys.every(k=>Object.hasOwn(obj,k)))throw Error('Unexpected proposal fields');
}
function parseProposal(raw){
 if(typeof raw!=='string'||Buffer.byteLength(raw)>MAX_BYTES)throw Error('Proposal must be JSON text under 32 KiB');
 let p;try{p=JSON.parse(raw);}catch{throw Error('Invalid proposal JSON');}
 exact(p,['schema','project']);if(p.schema!=='chipdip.project-proposal.v1')throw Error('Unsupported proposal schema');
 exact(p.project,['version','name','toneHz','inputDb','modules']);
 if(!Array.isArray(p.project.modules)||p.project.modules.length>16)throw Error('Invalid module list');
 for(const m of p.project.modules)exact(m,['id','kind','value']);
 return validate(p.project);
}
function proposalContract(){
 return {schema:'chipdip.project-proposal.v1',project:{version:1,name:'Example',toneHz:440,inputDb:-18,modules:[{id:'gain-1',kind:'gain',value:0}]},supportedModules:Object.entries(kinds).map(([kind,v])=>({kind,min:v.min,max:v.max,default:v.default}))};
}
module.exports={parseProposal,proposalContract};
