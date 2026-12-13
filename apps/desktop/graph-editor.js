'use strict';
// W02 step 1: DSP graph node editor. Draws the A7 graph-v1 document held by project-engine.
// Every edit is a data-only transaction validated and compiled in the main process; this
// file holds no graph rules of its own. Uses renderer.js globals ($, api, modules, schema,
// project, config, svgElement, clamp).
const GRAPH_NODE_W=128,GRAPH_NODE_H=52,GRAPH_PORT_R=7;
let graphSession=null,graphEdited=false,graphKey='',graphSelected=null,graphPending=null,graphDrag=null,graphQueue=Promise.resolve();

function graphStatus(text){$('graph-status').textContent=text;}
function graphError(e){return String(e&&e.message||e).replace(/^Error invoking remote method '[^']+': (?:Error: )?/,'');}
let graphGeneration=0,graphRestored=false;
function graphRun(fn){
 const generation=graphGeneration;
 graphQueue=graphQueue.then(async()=>{if(generation!==graphGeneration)return;try{const s=await fn();if(generation===graphGeneration&&s){graphSession=s;drawGraph();}}catch(e){graphStatus(graphError(e));}});
 return graphQueue;
}
function graphApply(ops,message){
 return graphRun(async()=>{
  if(!graphSession)throw Error('Graph is not ready.');
  const generation=graphGeneration;
  const s=await api.graphApply(project(),graphSession,ops);
  if(generation!==graphGeneration)return;
  if(ops.some(o=>o.op!=='move')){graphEdited=true;invalidate();}
  graphPending=null;graphStatus(s.diagnostics.length?message+' Draft not yet valid; the last valid graph stays active.':message);return s;
 });
}
function graphReset(message='Graph follows the serial DSP chain.'){
 graphEdited=false;graphRestored=false;graphSelected=null;graphPending=null;
 return graphRun(async()=>{const s=await api.graphSession(project(),2);graphStatus(message);return s;});
}
// Called by renderer.js after the serial chain is redrawn and when a project is loaded.
function graphChainChanged(){
 const key=JSON.stringify([schema,modules.map(m=>m.id)]);if(key===graphKey&&graphSession)return;graphKey=key;
 if(!graphEdited)graphReset();
 else graphRun(async()=>{const s=await api.graphRefresh(project(),graphSession);graphStatus('DSP chain changed; graph revalidated.');return s;});
}
function graphProjectLoaded(session){
 graphGeneration++;graphSelected=null;graphPending=null;graphDrag=null;
 graphSession=session;graphRestored=!!session;graphEdited=!!session&&!session.summary.serial;
 graphKey=session?JSON.stringify([schema,modules.map(m=>m.id)]):'';
 if(session){drawGraph();graphStatus('Saved routing restored.');}
}
// Render, WAV preview and export use the serial native path. Refuse instead of flattening.
function graphBlocks(){
 if(!graphSession)return graphEdited||graphRestored?'Graph validation required before rendering.':null;const s=graphSession.summary;
 if(graphSession.diagnostics.length)return 'Fix graph diagnostics before rendering or exporting; CHIPDIP will not flatten the draft.';
 if(s.activeValid&&s.serial&&graphSession.graph.channels===2)return null;
 return s.activeValid?'The active DSP graph has parallel routing. Graph audio preview and export are not connected yet, and CHIPDIP will not flatten it to the serial chain. Reset the graph to the serial chain to render or export.'
  :'The DSP graph has no valid version for the current chain. Fix the graph diagnostics or reset the graph to the serial chain.';
}

function graphNodeLabel(n){
 if(n.kind==='effect'){const m=modules.find(x=>x.id===n.moduleId);return m?(config[m.kind]?.label||m.kind):'Missing module';}
 return {input:'Input',output:'Output',split:'Split',merge:'Merge ×'+n.inputs,group:'Group'}[n.kind]||n.kind;
}
function graphInPorts(n){return n.kind==='input'?[]:n.kind==='merge'?Array.from({length:n.inputs},(_,i)=>'in'+i):['in'];}
function graphPos(id){return graphSession.view.positions[id]||{x:40,y:240};}
function graphPortPoint(n,port){
 const p=graphPos(n.id);if(port==='out')return {x:p.x+GRAPH_NODE_W,y:p.y+GRAPH_NODE_H/2};
 const ports=graphInPorts(n),i=Math.max(0,ports.indexOf(port));return {x:p.x,y:p.y+GRAPH_NODE_H*(i+1)/(ports.length+1)};
}
const graphSameEdge=(a,b)=>a&&b&&a.from.node===b.from.node&&a.to.node===b.to.node&&a.to.port===b.to.port;
function graphSelect(sel){graphSelected=sel;drawGraph();}

function drawGraph(){
 const canvas=$('graph-canvas');canvas.replaceChildren();
 if(!graphSession){$('graph-summary').textContent='Graph loading…';return;}
 const {graph,summary,diagnostics}=graphSession,byId=new Map(graph.nodes.map(n=>[n.id,n]));
 let w=960,h=300;for(const n of graph.nodes){const p=graphPos(n.id);w=Math.max(w,p.x+GRAPH_NODE_W+40);h=Math.max(h,p.y+GRAPH_NODE_H+40);}
 canvas.setAttribute('viewBox','0 0 '+w+' '+h);
 const background=svgElement('rect',{width:w,height:h,fill:'#18181c','data-graph-background':1});
 background.addEventListener('pointerdown',()=>{graphPending=null;graphSelect(null);});canvas.append(background);
 for(const e of graph.edges){
  const a=byId.get(e.from.node),b=byId.get(e.to.node);if(!a||!b)continue;
  const s=graphPortPoint(a,'out'),t=graphPortPoint(b,e.to.port),dx=Math.max(40,(t.x-s.x)/2);
  const d='M'+s.x+' '+s.y+' C'+(s.x+dx)+' '+s.y+' '+(t.x-dx)+' '+t.y+' '+t.x+' '+t.y;
  const selected=graphSelected?.edge&&graphSameEdge(graphSelected.edge,e);
  const g=svgElement('g',{role:'button',tabindex:0,'aria-label':'Connection '+e.from.node+' to '+e.to.node+' '+e.to.port,'data-edge-from':e.from.node,'data-edge-to':e.to.node,'data-edge-port':e.to.port});
  g.append(svgElement('path',{d,fill:'none',stroke:'transparent','stroke-width':14}),svgElement('path',{d,fill:'none',stroke:selected?'#dcef48':'#8a8a94','stroke-width':selected?3:2}),
   // Midpoint handle: a target with area even when the curve is a horizontal line.
   svgElement('circle',{cx:(s.x+3*(s.x+dx)+3*(t.x-dx)+t.x)/8,cy:(s.y+t.y)/2,r:6,fill:selected?'#dcef48':'#8a8a94','data-edge-handle':1}));
  const pick=ev=>{ev.stopPropagation();graphSelect({edge:{from:{...e.from},to:{...e.to}}});};
  g.addEventListener('click',pick);g.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' ')pick(ev);});
  canvas.append(g);
 }
 for(const n of graph.nodes){
  const p=graphPos(n.id),selected=graphSelected?.node===n.id;
  const g=svgElement('g',{transform:'translate('+p.x+' '+p.y+')',role:'button',tabindex:0,'data-node':n.id,'data-kind':n.kind,'aria-label':graphNodeLabel(n)+' node '+n.id});
  g.append(svgElement('rect',{width:GRAPH_NODE_W,height:GRAPH_NODE_H,rx:8,fill:n.kind==='effect'?'#26262b':'#202030',stroke:selected?'#dcef48':'#55555e','stroke-width':selected?2:1}));
  g.append(svgElement('text',{x:12,y:22,fill:'#ededee','font-size':12},graphNodeLabel(n).slice(0,18)));
  g.append(svgElement('text',{x:12,y:40,fill:'#9999a4','font-size':10},n.id.slice(0,20)));
  for(const port of graphInPorts(n)){
   const q=graphPortPoint(n,port),c=svgElement('circle',{cx:q.x-p.x,cy:q.y-p.y,r:GRAPH_PORT_R,fill:'#141416',stroke:'#b9b9c2','stroke-width':2,role:'button',tabindex:0,'data-port-node':n.id,'data-port':port,'aria-label':'Input '+port+' of '+n.id});
   const onPort=ev=>{ev.stopPropagation();if(graphPending){graphApply([{op:'connect',from:graphPending,to:{node:n.id,port}}],'Connected '+graphPending.node+' to '+n.id+'.');return;}
    const e=graph.edges.find(x=>x.to.node===n.id&&x.to.port===port);if(e)graphSelect({edge:{from:{...e.from},to:{...e.to}}});};
   c.addEventListener('pointerdown',ev=>ev.stopPropagation());c.addEventListener('click',onPort);c.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' ')onPort(ev);});g.append(c);
  }
  if(n.kind!=='output'){
   const q=graphPortPoint(n,'out'),pending=graphPending?.node===n.id;
   const c=svgElement('circle',{cx:q.x-p.x,cy:q.y-p.y,r:GRAPH_PORT_R,fill:pending?'#dcef48':'#141416',stroke:'#dcef48','stroke-width':2,role:'button',tabindex:0,'data-port-node':n.id,'data-port':'out','aria-label':'Output of '+n.id+', select then choose an input'});
   const onPort=ev=>{ev.stopPropagation();graphPending=pending?null:{node:n.id,port:'out'};graphStatus(graphPending?'Choose an input port to connect from '+n.id+'.':'Connection cancelled.');drawGraph();};
   c.addEventListener('pointerdown',ev=>ev.stopPropagation());c.addEventListener('click',onPort);c.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' ')onPort(ev);});g.append(c);
  }
  g.addEventListener('pointerdown',ev=>{
   if(ev.button!==0)return;ev.preventDefault();const pt=graphPoint(ev);if(!pt)return;
   graphSelected={node:n.id};graphDrag={id:n.id,pointer:ev.pointerId,sx:pt.x,sy:pt.y,x:p.x,y:p.y,nx:p.x,ny:p.y,element:g};canvas.setPointerCapture(ev.pointerId);
   for(const r of canvas.querySelectorAll('g[data-node] > rect'))r.setAttribute('stroke',r.parentNode===g?'#dcef48':'#55555e');graphControls();
  });
  g.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();graphSelect({node:n.id});}else if(ev.key==='Delete'){graphSelected={node:n.id};$('graph-remove').click();}});
  canvas.append(g);
 }
 $('graph-summary').textContent=summary.activeValid?'Active graph: '+(summary.serial?'serial chain':'parallel routing')+' · '+summary.order.length+' nodes · '+summary.slotCount+' buffers'+(graphEdited?' · edited':''):'No active graph for the current chain.';
 const list=$('graph-diagnostics');list.replaceChildren();
 for(const d of diagnostics){const li=document.createElement('li');li.dataset.code=d.code;li.textContent=d.message;list.append(li);}
 graphControls();
}
function graphControls(){
 const s=graphSession,placed=new Set((s?.graph.nodes||[]).filter(n=>n.kind==='effect').map(n=>n.moduleId));
 const select=$('graph-module'),previous=select.value;select.replaceChildren();
 for(const m of modules)if(!placed.has(m.id)){const o=document.createElement('option');o.value=m.id;o.textContent=(config[m.kind]?.label||m.kind)+' · '+m.id.slice(0,8);select.append(o);}
 if([...select.options].some(o=>o.value===previous))select.value=previous;
 $('graph-add-effect').disabled=!select.options.length;
 const node=graphSelected?.node&&s?.graph.nodes.find(n=>n.id===graphSelected.node);
 $('graph-remove').disabled=!node||node.kind==='input'||node.kind==='output';
 const edge=!!graphSelected?.edge&&!!s?.graph.edges.some(e=>graphSameEdge(e,graphSelected.edge));
 for(const id of ['graph-disconnect','graph-insert-split','graph-insert-merge'])$(id).disabled=!edge;
 const hint=$('graph-blocked'),blocked=graphBlocks();hint.hidden=!blocked;hint.textContent=blocked||'';
}
function graphPoint(e){
 const canvas=$('graph-canvas'),matrix=canvas.getScreenCTM();if(!matrix)return null;
 const p=canvas.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(matrix.inverse());
}
function graphFreeSpot(){const n=graphSession?graphSession.graph.nodes.length:0;return {x:40+(n%6)*160,y:220+Math.floor(n/6)%4*72};}
$('graph-canvas').addEventListener('pointermove',e=>{
 const d=graphDrag;if(!d||d.pointer!==e.pointerId)return;const p=graphPoint(e);if(!p)return;
 d.nx=clamp(Math.round((d.x+p.x-d.sx)/8)*8,0,4000-GRAPH_NODE_W);d.ny=clamp(Math.round((d.y+p.y-d.sy)/8)*8,0,4000-GRAPH_NODE_H);
 d.element.setAttribute('transform','translate('+d.nx+' '+d.ny+')');
});
$('graph-canvas').addEventListener('pointerup',e=>{
 const d=graphDrag;if(!d||d.pointer!==e.pointerId)return;graphDrag=null;
 if(d.nx!==d.x||d.ny!==d.y)graphApply([{op:'move',node:d.id,x:d.nx,y:d.ny}],'Moved '+d.id+'.');else drawGraph();
});
$('graph-canvas').addEventListener('pointercancel',()=>{graphDrag=null;drawGraph();});
$('graph-add-split').onclick=()=>graphApply([{op:'add',node:{kind:'split'},at:graphFreeSpot()}],'Split added.');
$('graph-add-merge').onclick=()=>graphApply([{op:'add',node:{kind:'merge',inputs:2},at:graphFreeSpot()}],'Merge added.');
$('graph-add-effect').onclick=()=>{const id=$('graph-module').value;if(id)graphApply([{op:'add',node:{kind:'effect',moduleId:id},at:graphFreeSpot()}],'Module placed.');};
$('graph-remove').onclick=()=>{const id=graphSelected?.node;if(!id)return;graphSelected=null;graphApply([{op:'remove',node:id}],'Removed '+id+'.');};
$('graph-disconnect').onclick=()=>{const e=graphSelected?.edge;if(!e)return;graphSelected=null;graphApply([{op:'disconnect',from:e.from,to:e.to}],'Disconnected.');};
for(const [id,kind] of [['graph-insert-split','split'],['graph-insert-merge','merge']])$(id).onclick=()=>{
 const e=graphSelected?.edge;if(!e)return;graphSelected=null;
 const a=graphPos(e.from.node),b=graphPos(e.to.node);
 graphApply([{op:'insert',node:kind==='merge'?{kind,inputs:2}:{kind},edge:{from:e.from,to:e.to},at:{x:clamp(Math.round((a.x+b.x)/16)*8,0,3800),y:clamp(Math.round((a.y+b.y)/16)*8+64,0,3800)}}],'Inserted '+kind+'.');
};
$('graph-reset').onclick=()=>graphReset('Graph reset to the serial DSP chain.');
graphChainChanged();
