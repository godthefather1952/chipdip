'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const e=require('../apps/desktop/designer-editor.js');
const panels=require('../apps/desktop/designer-panels.js');
const {validateLayout}=require('../packages/project-engine/layout.cjs');
const keyOf=c=>JSON.stringify([c.moduleId,c.key||'value']);
const ctl=(moduleId,x=0,y=0,key='value')=>({moduleId,key,type:'knob',label:moduleId,x,y});
const order=cs=>cs.map(c=>c.moduleId).join('');
const abcd=()=>['a','b','c','d'].map((m,i)=>ctl(m,i*100));
const k=(...ids)=>ids.map(id=>keyOf({moduleId:id}));

test('reorder forward/backward/front/back keeps relative order of the selection',()=>{
 const cs=abcd();
 assert.equal(order(e.reorder(cs,k('b'),'forward',keyOf)),'acbd');
 assert.equal(order(e.reorder(cs,k('b'),'backward',keyOf)),'bacd');
 assert.equal(order(e.reorder(cs,k('a','c'),'front',keyOf)),'bdac');
 assert.equal(order(e.reorder(cs,k('b','d'),'back',keyOf)),'bdac');
 // Adjacent selected items move together and never swap with each other.
 assert.equal(order(e.reorder(cs,k('b','c'),'forward',keyOf)),'adbc');
 assert.equal(order(e.reorder(cs,k('b','c'),'backward',keyOf)),'bcad');
 assert.equal(order(cs),'abcd','input is not mutated');
});

test('reorder returns the same array when nothing changes, so no empty undo step is recorded',()=>{
 const cs=abcd();
 for(const [sel,op] of [[k('d'),'forward'],[k('d'),'front'],[k('a'),'backward'],[k('a'),'back'],[k('c','d'),'front'],[[],'front'],[k('zz'),'back']])assert.equal(e.reorder(cs,sel,op,keyOf),cs,op);
 assert.throws(()=>e.reorder(cs,k('a'),'sideways',keyOf),/Unknown layer order/);
});

test('moveTo places a layer at a paint index and the result is still a valid saved layout',()=>{
 const cs=abcd();
 assert.equal(order(e.moveTo(cs,k('a')[0],3,keyOf)),'bcda');
 assert.equal(order(e.moveTo(cs,k('d')[0],0,keyOf)),'dabc');
 assert.equal(order(e.moveTo(cs,k('b')[0],99,keyOf)),'acdb');
 assert.equal(e.moveTo(cs,k('b')[0],1,keyOf),cs);
 assert.equal(e.moveTo(cs,'missing',0,keyOf),cs);assert.equal(e.moveTo(cs,k('a')[0],1.5,keyOf),cs);
 const modules=['a','b','c','d'].map(id=>({id,kind:'gain'}));
 const layout={version:2,width:640,height:360,background:'#202024',accent:'#dcef48',controls:e.reorder(cs,k('a'),'front',keyOf)};
 assert.deepEqual(validateLayout(layout,modules).controls.map(c=>c.moduleId),['b','c','d','a']);
});

test('hide and lock flags set, clear and toggle; normalizeView drops stale and duplicate bindings',()=>{
 let v=e.emptyView();
 v=e.setFlag(v,'hidden',k('a','b'),true);assert.deepEqual(v.hidden,k('a','b'));
 v=e.setFlag(v,'hidden',k('a'),false);assert.deepEqual(v.hidden,k('b'));
 v=e.setFlag(v,'locked',k('c'));assert.deepEqual(v.locked,k('c'));
 v=e.setFlag(v,'locked',k('c'));assert.deepEqual(v.locked,[]);
 assert.throws(()=>e.setFlag(v,'deleted',k('a'),true),/Unknown layer flag/);
 const n=e.normalizeView({hidden:[...k('d','x','d','a')],locked:'nope'},k('a','b','c','d'));
 assert.deepEqual(n,{hidden:k('a','d'),locked:[]});
 const view={hidden:k('a'),locked:k('b')};
 assert.equal(e.isEditable(view,k('a')[0]),false);assert.equal(e.isEditable(view,k('b')[0]),false);assert.equal(e.isEditable(view,k('c')[0]),true);
});

test('layer rows list the top layer first with flags',()=>{
 const rows=e.layerRows(abcd(),keyOf,{hidden:k('b'),locked:k('d')});
 assert.deepEqual(rows.map(r=>[r.label,r.index,r.hidden,r.locked]),[['d',3,false,true],['c',2,false,false],['b',1,true,false],['a',0,false,false]]);
});

test('zoom clamps, steps through presets and fits the canvas without exceeding 100%',()=>{
 assert.equal(e.clampZoom(10),e.ZOOM_MAX);assert.equal(e.clampZoom(0),e.ZOOM_MIN);assert.equal(e.clampZoom('x'),1);assert.equal(e.clampZoom(NaN),1);
 assert.equal(e.stepZoom(1,1),1.25);assert.equal(e.stepZoom(1,-1),.75);assert.equal(e.stepZoom(.8,1),1);assert.equal(e.stepZoom(.8,-1),.75);
 assert.equal(e.stepZoom(4,1),4);assert.equal(e.stepZoom(.25,-1),.25);
 assert.equal(e.fitZoom({width:640,height:360},{width:2000,height:2000}),1);
 assert.equal(e.fitZoom({width:1200,height:400},{width:648,height:2000}),.5);
 assert.equal(e.fitZoom({width:640,height:360},{width:0,height:0}),1);
 assert.equal(e.fitZoom({width:1200,height:1200},{width:100,height:100}),e.ZOOM_MIN);
});

test('numeric property parsing accepts only in-range integers and finite in-range parameter values',()=>{
 assert.deepEqual(e.parseInteger(' 42 ',0,544,'X'),{ok:true,value:42});
 assert.deepEqual(e.parseInteger('0',0,10),{ok:true,value:0});
 for(const bad of ['', '1.5', '1e3', '0x10', 'abc', '-1', '545', null, undefined, '9'.repeat(30)])assert.equal(e.parseInteger(bad,0,544,'X').ok,false,String(bad));
 assert.match(e.parseInteger('600',0,544,'X').error,/X must be 0–544/);
 const spec={min:-36,max:12};
 assert.deepEqual(e.parseParameter('-6.25',spec),{ok:true,value:-6.25});
 assert.deepEqual(e.parseParameter('.5',spec),{ok:true,value:.5});
 for(const bad of ['', 'NaN', 'Infinity', '-37', '12.01', '1,5', '--1', 'abc', '1e99'])assert.equal(e.parseParameter(bad,spec).ok,false,bad);
});

test('checkLayout mirrors project-engine geometry, binding and label rules for panel transactions',()=>{
 const base={version:2,width:640,height:360,background:'#202024',accent:'#dcef48',controls:[ctl('a',0,0),ctl('b',100,0)]};
 const opts={bindings:new Set(k('a','b','c')),keyOf};
 assert.equal(e.checkLayout(base,opts),null);
 const bad=[
  l=>{l.controls[1].moduleId='a';},
  l=>{l.controls[0].moduleId='zz';},
  l=>{l.controls[0].x=545;},
  l=>{l.controls[0].y=-1;},
  l=>{l.controls[0].x=1.5;},
  l=>{l.controls[0].label='';},
  l=>{l.controls[0].label='x'.repeat(41);},
  l=>{l.controls[0].label='a\u0000b';},
  l=>{l.controls[0].type='button';},
  l=>{l.controls[0].width=120;},
  l=>{l.extra=true;},
  l=>{l.background='red';},
  l=>{l.width=2000;},
  l=>{l.controls=Array.from({length:97},()=>ctl('a'));},
 ];
 for(const [i,mutate] of bad.entries()){const l=structuredClone(base);mutate(l);assert.notEqual(e.checkLayout(l,opts),null,'case '+i);}
 // Every layout accepted here is also accepted by the project engine.
 const modules=['a','b','c'].map(id=>({id,kind:'gain'}));
 assert.doesNotThrow(()=>validateLayout(base,modules));
});

test('designer panel registry validates ids, titles and mount functions and reserves layers',()=>{
 const mount=()=>{};
 panels.register({id:'templates',title:'Templates',mount});
 assert.deepEqual(panels.list().map(p=>p.id),['templates']);
 assert.throws(()=>panels.register({id:'templates',title:'Again',mount}),/already registered/);
 assert.throws(()=>panels.register({id:'layers',title:'Layers',mount}),/Invalid designer panel id/);
 for(const id of ['', 'Has Caps', '../x', 'x'.repeat(40), 5])assert.throws(()=>panels.register({id,title:'T',mount}),/Invalid designer panel id/);
 for(const title of ['', 'x'.repeat(25), 'a\nb', 7])assert.throws(()=>panels.register({id:'p'+Math.random().toString(36).slice(2,8),title,mount}),/title/);
 assert.throws(()=>panels.register({id:'nomount',title:'T'}),/mount/);
 assert.throws(()=>panels.register(null),/Invalid designer panel/);
 assert.ok(Object.isFrozen(panels.list()[0]));
});
