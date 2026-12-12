'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {compileGraph,compileTopology,migrateSerial,nativePlanHeader}=require('../packages/project-engine/graph.cjs');
const {parameterIds}=require('../packages/project-engine/module-registry.cjs');
function fixtureGraph() {
 const edge=(a,b,p='in')=>({from:{node:a,port:'out'},to:{node:b,port:p}});
 return {version:1,channels:2,nodes:[{id:'input',kind:'input'},{id:'split',kind:'split'},{id:'A',kind:'effect',moduleId:'a'},{id:'G',kind:'group',graph:{nodes:[{id:'gi',kind:'input'},{id:'B',kind:'effect',moduleId:'b'},{id:'go',kind:'output'}],edges:[edge('gi','B'),edge('B','go')]}},{id:'sum',kind:'merge',inputs:2},{id:'output',kind:'output'}],edges:[edge('input','split'),edge('split','A'),edge('split','G'),edge('A','sum','in0'),edge('G','sum','in1'),edge('sum','output')]};
}
const project={version:2,name:'A7 graph',toneHz:440,inputDb:-18,modules:[{id:'a',kind:'gain',parameters:{value:6}},{id:'b',kind:'gain',parameters:{value:-6}}]};
test('nested graph compiler: canonical order and stable bindings',()=>{
 const a=compileGraph(project,fixtureGraph()),g=fixtureGraph();g.nodes.reverse();g.edges.reverse();g.nodes.find(n=>n.id==='G').graph.nodes.reverse();
 assert.deepEqual(compileGraph(project,g),a);
 assert.deepEqual(a.nodes.map(n=>n.id),['input','split','A','gi','B','go','sum','output']);
 assert.deepEqual(a.nodes.find(n=>n.id==='sum').inputs,[2,5]);
 assert.equal(a.slotCount,3);for(const f of ['clap','vst3','auv2','standalone'])assert.deepEqual(a.bindings[f],parameterIds(project,f));
 const h=nativePlanHeader(a);assert.equal(h,require('node:fs').readFileSync(require('node:path').join(__dirname,'../native/tests/graph_a7_fixture.hpp'),'utf8').replace(/\r\n/g,'\n'));assert.match(h,/Kind::merge,0,2,\{2,5\}/);assert.equal(nativePlanHeader({...a,nodes:[]}),h);
 assert.deepEqual(compileGraph(project,JSON.parse(JSON.stringify(a.graph))),a);
});
test('serial migration preserves original module IDs and params without changing V1/V2',()=>{
 const p={version:1,name:'Old',toneHz:440,inputDb:-18,modules:[{id:'a',kind:'gain',value:6},{id:'b',kind:'gain',value:-6}]};
 const before=JSON.stringify(p),plan=migrateSerial(p,1);assert.equal(JSON.stringify(p),before);assert.deepEqual(plan.nodes.map(n=>n.kind),['input','effect','effect','output']);assert.deepEqual(plan.project.modules.map(m=>m.id),['a','b']);assert.equal(plan.slotCount,2);
});
test('invalid graph edits fail closed',()=>{
 for(const edit of [g=>g.edges.pop(),g=>g.nodes[1].id='input',g=>g.edges[0].from.port='in',g=>g.edges[0].to.node='missing',g=>g.edges.push(g.edges[0]),g=>g.edges[0].from.node='sum',g=>g.nodes[2].moduleId='b',g=>g.nodes[3].graph.edges[0].from.node='input',g=>g.channels=3,g=>g.nodes[1].kind='control',g=>g.nodes[4].inputs=9]){
 const g=fixtureGraph();edit(g);const before=JSON.stringify(g);assert.throws(()=>compileGraph(project,g),/GRAPH:/);assert.equal(JSON.stringify(g),before);}
 assert.throws(()=>compileTopology(['a','b'],{...fixtureGraph(),version:2}),/schema/);
});
module.exports={fixtureGraph,project};
