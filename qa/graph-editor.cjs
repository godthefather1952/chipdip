'use strict';
// Test-only Electron driver for the W02 DSP graph editor. No test hook in the shipped app:
// only the OS open dialog is substituted; real IPC, project-engine validation and native render run.
// Run directly (node qa/graph-editor.cjs, under xvfb-run on Linux) or from qa/designer.cjs.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');

async function graphScenario({page,app,work,snap=async()=>{},step=async(name,fn)=>fn()}){
 const el=id=>page.locator('#'+id);
 const waitText=(id,text,timeout=15000)=>page.waitForFunction(({id,text})=>document.getElementById(id)?.textContent.includes(text),{id,text},{timeout});
 const node=id=>page.locator('#graph-canvas g[data-node="'+id+'"]');
 const port=(id,p)=>page.locator('#graph-canvas circle[data-port-node="'+id+'"][data-port="'+p+'"]');
 const edge=(from,to,p='in')=>page.locator('#graph-canvas g[data-edge-from="'+from+'"][data-edge-to="'+to+'"][data-edge-port="'+p+'"]');
 const handle=(from,to,p='in')=>edge(from,to,p).locator('circle[data-edge-handle]');
 const edges=()=>page.locator('#graph-canvas g[data-edge-from]').count();
 const settled=async()=>{await page.evaluate(()=>graphQueue);};
 const metrics=async()=>{await el('render').click();await waitText('status','Native render and measurement complete.');const t=await el('metrics').innerText();const m=/Input RMS (-?[\d.]+) dBFS \| Output RMS (-?[\d.]+) dBFS/.exec(t);assert.ok(m,t.slice(0,200));return t;};
 const file=path.join(work,'graph.chipdip');
 // Legacy V1 serial project: two gain stages.
 await fs.writeFile(file,JSON.stringify({version:1,name:'Graph QA',toneHz:440,inputDb:-18,modules:[{id:'gain-a',kind:'gain',value:-6},{id:'gain-b',kind:'gain',value:-3}]}));
 await app.evaluate(({dialog},f)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[f]});},file);
 let serialMetrics;
 await step('Graph: legacy V1 project opens as serial graph and renders',async()=>{
  await el('open').click();await waitText('status','Project opened.');await settled();
  await waitText('graph-summary','Active graph: serial chain · 4 nodes');
  for(const id of ['input','module_0','module_1','output'])assert.equal(await node(id).count(),1,id);
  assert.equal(await edges(),3);assert.equal(await page.locator('#graph-diagnostics li').count(),0);
  serialMetrics=await metrics();
  const m=/Input RMS (-?[\d.]+) dBFS \| Output RMS (-?[\d.]+) dBFS/.exec(serialMetrics);assert.ok(Math.abs(Number(m[2])-Number(m[1])+9)<.02,serialMetrics);
 });
 await step('Graph: disconnect keeps last valid graph and shows diagnostics',async()=>{
  for(const [a,b] of [['input','module_0'],['module_0','module_1'],['module_1','output']]){
   await handle(a,b).click();assert.equal(await el('graph-disconnect').isDisabled(),false);await el('graph-disconnect').click();await settled();
   assert.equal(await edge(a,b).count(),0);
   await waitText('graph-summary','Active graph: serial chain');assert.ok(await page.locator('#graph-diagnostics li[data-code="draft-invalid"]').count()===1);
  }
  assert.equal(await edges(),0);
 });
 await step('Graph: place split and merge, connect two branches through transactions',async()=>{
  await el('graph-add-split').click();await settled();await el('graph-add-merge').click();await settled();
  assert.equal(await node('split_1').count(),1);assert.equal(await node('merge_1').count(),1);
  for(const [a,b,p] of [['input','split_1','in'],['split_1','module_0','in'],['split_1','module_1','in'],['module_0','merge_1','in0'],['module_1','merge_1','in1'],['merge_1','output','in']]){
   await port(a,'out').click();await port(b,p).click();await settled();assert.equal(await edge(a,b,p).count(),1,a+'->'+b);
  }
  await waitText('graph-summary','Active graph: parallel routing · 6 nodes');
  assert.equal(await page.locator('#graph-diagnostics li').count(),0);
  await el('graph-canvas').scrollIntoViewIfNeeded();await snap('graph-01-parallel');
 });
 await step('Graph: invalid connection is rejected atomically',async()=>{
  const before=await edges();await port('module_0','out').click();await port('module_1','in').click();await settled();
  await waitText('graph-status','already connected');assert.equal(await edges(),before);
  await waitText('graph-summary','parallel routing');
 });
 await step('Graph: drag moves only the node view',async()=>{
  const g=node('merge_1');await g.scrollIntoViewIfNeeded();const before=await g.getAttribute('transform');
  const box=await g.boundingBox(),scale=await el('graph-canvas').evaluate(n=>n.getScreenCTM().a);
  await page.mouse.move(box.x+30*scale,box.y+20*scale);await page.mouse.down();await page.mouse.move(box.x+30*scale+64*scale,box.y+20*scale+48*scale,{steps:8});await page.mouse.up();await settled();
  const after=await node('merge_1').getAttribute('transform');assert.notEqual(after,before);
  await waitText('graph-summary','parallel routing');assert.equal(await edges(),6);
 });
 await step('Graph: project save and reopen restores routing and positions',async()=>{
  const position=await node('merge_1').getAttribute('transform');
  await app.evaluate(({dialog},f)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:f});},file);
  await el('save').click();await waitText('status','Project saved.');
  await el('graph-reset').click();await settled();assert.equal(await edges(),3);
  await el('open').click();await waitText('graph-status','Saved routing restored.');await settled();
  assert.equal(await edges(),6);assert.equal(await node('merge_1').getAttribute('transform'),position);
 });
 await step('Graph: damaged graph document recovery restores exact routing and positions',async()=>{
  const position=await node('merge_1').getAttribute('transform'),original=await fs.readFile(file);
  await fs.writeFile(file,'{broken graph');
  await el('open').click();await waitText('recovery-message','could not be opened');
  assert.equal(await fs.readFile(file,'utf8'),'{broken graph');
  await el('recovery-list').getByRole('button',{name:'Restore',exact:true}).first().click();
  await waitText('status','Restored revision');await settled();
  assert.deepEqual(await fs.readFile(file),original);assert.equal(await edges(),6);
  assert.equal(await node('merge_1').getAttribute('transform'),position);
 });
 await step('Graph: parallel graph is never flattened into the serial render or export',async()=>{
  await el('render').click();await waitText('status','will not flatten');
  assert.equal(await el('graph-blocked').isHidden(),false);
  await el('export-identity').fill('com.chipdip.qa.graph');await el('export-folder').fill('qa-graph-source');await el('export-source').click();
  await waitText('export-status','will not flatten');await assert.rejects(fs.stat(path.join(work,'qa-graph-source')),{code:'ENOENT'});
 });
 await step('Graph: remove and insert on an edge',async()=>{
  await node('split_1').click();await el('graph-remove').click();await settled();
  assert.equal(await node('split_1').count(),0);await waitText('graph-summary','parallel routing');
  assert.equal(await page.locator('#graph-diagnostics li[data-code="draft-invalid"]').count(),1);
  await el('graph-reset').click();await settled();await waitText('graph-summary','serial chain · 4 nodes');
  await handle('module_0','module_1').click();await el('graph-insert-split').click();await settled();
  assert.equal(await node('split_1').count(),1);assert.equal(await edge('module_0','split_1').count(),1);assert.equal(await edge('split_1','module_1').count(),1);
  await waitText('graph-summary','Active graph: parallel routing · 5 nodes');
 });
 await step('Graph: reset to serial renders identically to the legacy chain',async()=>{
  await el('graph-reset').click();await settled();await waitText('graph-summary','serial chain · 4 nodes');
  assert.equal(await el('graph-blocked').isHidden(),true);
  assert.equal(await metrics(),serialMetrics);
 });
}
module.exports={graphScenario};

if(require.main===module){
 const {_electron:electron}=require('playwright');
 const root=path.resolve(__dirname,'..'),out=path.join(root,'qa-output');
 (async()=>{
  await fs.mkdir(out,{recursive:true});const work=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-graph-qa-'));
  const results=[],pageErrors=[];let app;
  try{
   // Local developer containers that run as root cannot start Chromium's sandbox. Only an explicit
   // opt-in disables it for this local driver; CI (qa/designer.cjs) always keeps the sandbox.
   const localRoot=process.env.CHIPDIP_QA_LOCAL_ROOT==='1'&&process.getuid?.()===0;
   app=await electron.launch({executablePath:require('electron'),args:[...(localRoot?['--no-sandbox']:[]),'--user-data-dir='+path.join(work,'config'),path.join(root,'apps','desktop','main.cjs')],cwd:root,chromiumSandbox:!localRoot,timeout:30000,env:{...process.env,XDG_CONFIG_HOME:path.join(work,'config')}});
   const page=await app.firstWindow({timeout:30000});page.setDefaultTimeout(10000);page.on('pageerror',e=>pageErrors.push(String(e.message).slice(0,500)));
   await page.waitForLoadState('domcontentloaded');await page.locator('#graph-canvas').waitFor({state:'visible'});
   await graphScenario({page,app,work,snap:name=>page.screenshot({path:path.join(out,name+'.png')}),step:async(name,fn)=>{const t=Date.now();try{await fn();results.push({name,status:'passed',ms:Date.now()-t});console.log('PASS '+name);}catch(e){results.push({name,status:'failed',error:String(e.message).slice(0,1500)});throw e;}}});
   assert.deepEqual(pageErrors,[]);
  }catch(e){console.error('Graph QA failure: '+String(e.message).slice(0,1500));process.exitCode=1;}
  finally{if(app)await app.close().catch(()=>{});await fs.writeFile(path.join(out,'graph-report.json'),JSON.stringify({results,pageErrors,passed:!process.exitCode},null,2));await fs.rm(work,{recursive:true,force:true});}
 })();
}
