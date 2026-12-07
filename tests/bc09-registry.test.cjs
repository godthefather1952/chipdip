'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {registry,normalize,parameterIds}=require('../packages/project-engine/module-registry.cjs');
const {kinds}=require('../packages/project-engine/project.cjs'),g=require('./fixtures/bc09/legacy-project.json');
test('native registry matches canonical descriptors and frozen legacy bounds',()=>{
 const header=fs.readFileSync(path.join(__dirname,'../native/src/module_registry.hpp'),'utf8');
 const rows=Object.entries(registry).map(([k,{parameters:v}])=>{const {smoothingMs,...legacy}=v.value;if(Object.hasOwn(kinds,k))assert.deepEqual(legacy,kinds[k]);return ' {"'+k+'",{'+[v.value.min,v.value.max,v.value.default,v.value.smoothingMs].join(',')+'},{'+[v.mix.min,v.mix.max,v.mix.default,v.mix.smoothingMs].join(',')+'}},';});
 assert.equal(header.split(/\r?\n/).filter(s=>s.startsWith(' {"')).join('\n'),rows.join('\n'));
});
test('native v2 parameter maps and stable legacy identities',()=>{
 const p=normalize(g.v1);assert.deepEqual(p,normalize(g.v2));assert(p.modules.every(m=>m.parameters.mix===1));
 for(const format of ['clap','vst3','auv2','standalone']){
  const ids=parameterIds(p,format);assert.equal(ids.length,22);
  for(const x of ids.filter(x=>x.key==='value'))assert.equal(x.id,g.ids.find(y=>y.moduleId===x.moduleId)[format]);
  assert.deepEqual(parameterIds({...p,modules:[...p.modules].reverse()},format).reverse().sort((a,b)=>a.id-b.id),ids.sort((a,b)=>a.id-b.id));
 }
 p.modules[0].parameters.mix=.25;assert.equal(normalize(p).modules[0].parameters.mix,.25);
 p.modules[0].parameters.mix=2;assert.throws(()=>normalize(p));
});
