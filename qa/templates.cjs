'use strict';
// Test-only Electron driver for the W06 "New from template" chooser. No test hook in the shipped app:
// only the native save dialog is substituted; real main-process IPC, validation, file IO and native render run.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {_electron:electron}=require('playwright');
const {normalize}=require('../packages/project-engine/module-registry.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'qa-output');
const pageErrors=[],results=[];let app,page,work;
async function check(name,fn){const t=Date.now();try{await fn();results.push({name,status:'passed',ms:Date.now()-t});console.log('PASS '+name);}catch(e){results.push({name,status:'failed',error:String(e.message).slice(0,1500)});throw e;}}
const el=id=>page.locator('#'+id);
async function waitText(id,text){await page.waitForFunction(({id,text})=>document.getElementById(id)?.textContent.includes(text),{id,text},{timeout:20000});}
async function fromTemplate(title){
 await el('template-new').click();await el('template-dialog').waitFor({state:'visible'});
 await page.locator('#template-list label',{hasText:title}).locator('input').check();
 await el('status').evaluate(n=>{n.textContent='';});
 await el('template-create').click();await waitText('status','Project created from template: '+title);
 assert.equal(await el('template-dialog').isVisible(),false);
 return page.$$eval('#layout-canvas g[data-module]',ns=>ns.map(n=>n.getAttribute('data-module')));
}
async function rms(){
 await el('render').click();await waitText('metrics','Output RMS');
 const t=await el('metrics').textContent(),m=/Input RMS (-?\d+\.\d+) dBFS \| Output RMS (-?\d+\.\d+) dBFS/.exec(t);assert.ok(m,t);
 return {input:Number(m[1]),output:Number(m[2])};
}
(async()=>{
 await fs.mkdir(out,{recursive:true});work=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-tpl-qa-'));
 try{
  // Chromium sandbox stays on by default (as in CI). CHIPDIP_QA_LOCAL_NO_SANDBOX=1 exists only for root-run dev containers.
  app=await electron.launch({executablePath:require('electron'),args:['--user-data-dir='+path.join(work,'config'),path.join(root,'apps','desktop','main.cjs')],cwd:root,
   chromiumSandbox:process.env.CHIPDIP_QA_LOCAL_NO_SANDBOX!=='1',timeout:30000,env:{...process.env,XDG_CONFIG_HOME:path.join(work,'config')}});
  page=await app.firstWindow({timeout:30000});page.setDefaultTimeout(15000);
  page.on('pageerror',e=>pageErrors.push(String(e.message).slice(0,500)));
  await page.waitForLoadState('domcontentloaded');
  let first,second;
  await check('chooser lists the three bundled templates',async()=>{
   await el('template-new').click();await el('template-dialog').waitFor({state:'visible'});
   const titles=await page.$$eval('#template-list label strong',ns=>ns.map(n=>n.textContent.trim()));
   assert.deepEqual(titles,['Gain Utility','Studio Compressor','Three-Band EQ']);
   assert.equal(await el('template-create').isDisabled(),true);
   await el('template-cancel').click();assert.equal(await el('template-dialog').isVisible(),false);
  });
  await check('creating from a template loads a bound layout with fresh IDs',async()=>{
   first=await fromTemplate('Studio Compressor');
   assert.equal(first.length,6);assert.ok(first.every(id=>/^comp-[0-9a-f]{12}$/.test(id)&&id===first[0]),first.join());
   assert.equal(await el('name').inputValue(),'Studio Compressor');
   await page.screenshot({path:path.join(out,'template-compressor.png')});
  });
  await check('a second instance gets different IDs',async()=>{
   second=await fromTemplate('Studio Compressor');
   assert.equal(second.length,6);assert.notEqual(second[0],first[0]);
  });
  await check('template instance renders through the native engine with gain reduction',async()=>{
   const r=await rms();assert.ok(r.output<r.input-2,'compressor reduced level: '+JSON.stringify(r));
  });
  await check('template instance saves as a valid project with the same IDs',async()=>{
   const file=path.join(work,'from-template.chipdip');
   await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},file);
   await el('save').click();
   let text;for(let i=0;i<50&&!text;i++){try{text=await fs.readFile(file,'utf8');}catch{await new Promise(r=>setTimeout(r,100));}}
   const p=JSON.parse(text);assert.deepEqual(normalize(p),p);
   assert.deepEqual(p.modules.map(m=>m.id),[second[0]]);assert.equal(p.modules[0].kind,'studio_compressor');
   assert.equal(p.layout.controls.length,6);assert.ok(p.layout.controls.every(c=>c.moduleId===second[0]));
  });
  await check('new template detaches the prior project and restore points',async()=>{
   await waitText('status','Project saved.');
   await el('revisions').click();
   await page.locator('#recovery-list button').first().waitFor({state:'visible'});
   const file=path.join(work,'from-template.chipdip'),before=await fs.readFile(file);
   await fromTemplate('Gain Utility');
   assert.equal(await el('recovery').isVisible(),false);
   assert.equal(await page.locator('#recovery-list button').count(),0);
   assert.deepEqual(await page.evaluate(()=>window.chipdip.revisions()),[]);
   assert.deepEqual(await fs.readFile(file),before);
  });
  await check('gain and EQ templates create and render at unity by default',async()=>{
   for(const title of ['Gain Utility','Three-Band EQ']){const ids=await fromTemplate(title);assert.ok(ids.length>=2);const r=await rms();assert.ok(Math.abs(r.output-r.input)<0.02,title+': '+JSON.stringify(r));}
  });
  assert.deepEqual(pageErrors,[]);
  console.log('TEMPLATE QA PASSED');
 }finally{
  await fs.writeFile(path.join(out,'templates-results.json'),JSON.stringify({results,pageErrors},null,2));
  await app?.close().catch(()=>{});await fs.rm(work,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
