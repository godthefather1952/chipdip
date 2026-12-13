'use strict';
// Only built-in, explicitly enabled local adapters are registered. No cloud fallback,
// arbitrary URLs, credentials or renderer-provided executable code.
const {makeOllamaAdapter,MODEL}=require('./ollama.cjs');
const {createEngine}=require('./engine.cjs');
const {createProposalEngine}=require('./proposal-engine-v2.cjs');
const providers=Object.freeze([{id:'ollama',label:'Ollama',model:MODEL,local:true,versions:Object.freeze([1,2])}].map(Object.freeze));
function createProviderRouter({fetchImpl}={}){
 const cache=new Map();
 return Object.freeze({
  list:()=>providers.map(p=>({...p,versions:[...p.versions]})),
  engine(id,version){
   const p=providers.find(p=>p.id===id);
   if(!p||!p.versions.includes(version))throw Error('AI_PROVIDER_UNAVAILABLE');
   const key=id+':'+version;
   if(!cache.has(key)){
    const adapter=makeOllamaAdapter({proposalVersion:version,fetchImpl});
    cache.set(key,version===1?createEngine(adapter):createProposalEngine(adapter));
   }
   return cache.get(key);
  }
 });
}
module.exports={createProviderRouter};
