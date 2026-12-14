'use strict';
// Test-only Electron driver. No test hook in shipped application.
// Only native OS dialog selections are substituted; actual main IPC and file IO run.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const { _electron:electron }=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'qa-output');
const results=[];let app,page,work,phase='startup';const pageErrors=[];
async function check(name,fn){phase=name;const t=Date.now();try{await fn();results.push({name,status:'passed',ms:Date.now()-t});console.log('PASS '+name);}catch(e){results.push({name,status:'failed',ms:Date.now()-t,error:String(e.message).slice(0,1500)});throw e;}}
function el(id){return page.locator('#'+id);}
const control=()=>page.locator('#layout-canvas g[data-module="gain-1"]');
async function position(){const v=await control().getAttribute('transform');const m=/^translate\((\d+) (\d+)\)$/.exec(v);assert.ok(m,'Unexpected transform: '+v);return [Number(m[1]),Number(m[2])];}
async function waitText(id,text){await page.waitForFunction(({id,text})=>document.getElementById(id)?.textContent.includes(text),{id,text},{timeout:15000});}
async function snap(name){await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});}
async function launch(appRoot=root){
 app=await electron.launch({executablePath:require('electron'),args:['--user-data-dir='+path.join(work,'config'),path.join(appRoot,'apps','desktop','main.cjs')],cwd:appRoot,chromiumSandbox:true,timeout:30000,
  env:{...process.env,XDG_CONFIG_HOME:path.join(work,'config')}});
 page=await app.firstWindow({timeout:30000});page.setDefaultTimeout(10000);
 page.on('pageerror',e=>pageErrors.push(String(e.message).slice(0,500)));
 await page.waitForLoadState('domcontentloaded');await el('layout-new').waitFor({state:'visible'});
 assert.equal(await page.title(),'CHIPDIP');
 // Keep sandbox, context isolation and Node integration settings intact.
 const prefs=await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0],p=w.webContents.getLastWebPreferences();return {sandbox:p.sandbox,contextIsolation:p.contextIsolation,nodeIntegration:p.nodeIntegration};});
 assert.deepEqual(prefs,{sandbox:true,contextIsolation:true,nodeIntegration:false});
 assert.equal(await page.evaluate(()=>typeof window.require),'undefined');
 const dataPath=await app.evaluate(({app})=>app.getPath('userData'));
 await fs.mkdir(dataPath,{recursive:true});const actualProfile=await fs.realpath(dataPath),actualWork=await fs.realpath(work);assert.ok(actualProfile.startsWith(actualWork+path.sep),'QA profile must be isolated: '+actualProfile+' vs '+actualWork);
 await app.evaluate(({dialog},{file,directory})=>{
  dialog.showSaveDialog=async()=>({canceled:false,filePath:file});
  dialog.showOpenDialog=async(_window,options)=>({canceled:false,filePaths:[options?.properties?.includes('openDirectory')?directory:file]});
 },{file:path.join(work,'layout.chipdip'),directory:work});
}
async function close(){if(app){await app.close();app=null;page=null;}}
async function run(){
 await fs.mkdir(out,{recursive:true});work=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-desktop-qa-'));
 try{
  await check('Launch real Electron application with isolated profile',launch);
  await check('Create canvas and resize',async()=>{
   await el('layout-new').click();await el('layout-width').fill('720');await el('layout-height').fill('400');await el('layout-resize').click();
   assert.equal(await el('layout-canvas').getAttribute('viewBox'),'0 0 720 400');
  });
  await check('Add bound knob and edit label/type',async()=>{
   await el('layout-add').click();assert.equal(await control().count(),1);
   await el('layout-label').fill('Output Gain');await el('layout-type').selectOption('slider');await el('layout-apply').click();
   assert.equal(await control().getAttribute('aria-label'),'Output Gain control, select to edit');
   assert.equal(await el('layout-type').inputValue(),'slider');
   assert.ok(await control().locator('rect').count()>=3);
  });
  await check('Move control using real pointer drag and snap',async()=>{
   await control().scrollIntoViewIfNeeded();const before=await position();
   const box=await control().boundingBox();assert.ok(box);
   const scale=await el('layout-canvas').evaluate(n=>n.getScreenCTM().a);
   assert.ok(scale>0);
   const x=box.x+box.width/2,y=box.y+box.height/2;
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+120*scale,y+80*scale,{steps:12});await page.mouse.up();
   const after=await position();assert.notDeepEqual(after,before);
   assert.deepEqual(after,[120,80]);assert.equal(after[0]%8,0);assert.equal(after[1]%8,0);
  });
  await check('Undo and redo movement',async()=>{
   await el('layout-undo').click();assert.deepEqual(await position(),[0,0]);
   await el('layout-redo').click();assert.deepEqual(await position(),[120,80]);
  });
  await check('Change bound DSP value through real slider keyboard input',async()=>{
   await control().click();const slider=el('layout-value');
   // Native range interaction: End then ArrowLeft changes value. The range has step=any.
   await slider.focus();await slider.press('Home');assert.equal(Number(await slider.inputValue()),-36);
   assert.equal(Number(await page.locator('#chain input').first().inputValue()),-36);
   // Exact -6 dB is set in the DSP numeric editor; verify reverse binding as well.
   await page.locator('#chain input').first().fill('-6');
   assert.equal(Number(await slider.inputValue()),-6);
   assert.match(await el('layout-value-label').innerText(),/-6/);
  });
  await check('Render actual native audio and verify measured gain',async()=>{
   await el('render').click();await waitText('status','Native render and measurement complete.');
   const text=await el('metrics').innerText();
   const match=/Input RMS (-?[\d.]+) dBFS \| Output RMS (-?[\d.]+) dBFS/.exec(text);
   assert.ok(match,text.slice(0,200));assert.ok(Math.abs(Number(match[2])-Number(match[1])+6)<.02);
   assert.match(text,/Preview-clipped frames 0/);
   assert.match(await el('audio').getAttribute('src'),/^blob:/);
   await waitText('studio-meter-status','Offline native PCM · 4096 frames');
   await el('studio-audit').click();await waitText('studio-audit-status','Authored geometry and bindings match.');
   await waitText('studio-host-status','External execution disabled');
  });
  await check('Save project through real IPC and filesystem',async()=>{
   await el('name').fill('QA layout');await el('save').click();await waitText('status','Project saved.');
   const saved=JSON.parse(await fs.readFile(path.join(work,'layout.chipdip'),'utf8'));
   assert.equal(saved.name,'QA layout');assert.equal(saved.modules[0].value,-6);
   assert.deepEqual(saved.layout,{version:1,width:720,height:400,background:'#202024',accent:'#dcef48',
    controls:[{moduleId:'gain-1',type:'slider',label:'Output Gain',x:120,y:80}]});
   await el('layout-canvas').scrollIntoViewIfNeeded();await snap('01-designer-saved');
  });
  await check('Close and relaunch then reopen persisted layout',async()=>{
   await close();await launch();await el('open').click();await waitText('status','Project opened.');
   assert.equal(await el('name').inputValue(),'QA layout');
   assert.equal(await el('layout-canvas').getAttribute('viewBox'),'0 0 720 400');
   assert.deepEqual(await position(),[120,80]);await control().click();
   assert.equal(await el('layout-type').inputValue(),'slider');assert.equal(await el('layout-label').inputValue(),'Output Gain');
   assert.equal(Number(await el('layout-value').inputValue()),-6);
   await el('layout-canvas').scrollIntoViewIfNeeded();await snap('02-designer-reopened');
  });
  await check('Export real CLAP and VST3 source through the desktop IPC',async()=>{
   await el('export-identity').fill('com.chipdip.qa.layout');
   await el('export-folder').fill('qa-clap-source');
   await el('export-format').selectOption('clap');await el('export-source').click();
   await waitText('export-status','Source exported to');
   const clap=path.join(work,'qa-clap-source');
   const clapManifest=JSON.parse(await fs.readFile(path.join(clap,'manifest.json'),'utf8'));
   assert.equal(clapManifest.format,'clap');assert.equal(clapManifest.project.layout.controls[0].label,'Output Gain');
   assert.match(await fs.readFile(path.join(clap,'generated_layout.hpp'),'utf8'),/array<chipdip::ui::Control,1>/);
   await el('export-folder').fill('qa-vst3-source');
   await el('export-format').selectOption('vst3');await el('export-source').click();
   await waitText('export-status','qa-vst3-source');
   const vst3=path.join(work,'qa-vst3-source');
   const vstManifest=JSON.parse(await fs.readFile(path.join(vst3,'manifest.json'),'utf8'));
   assert.equal(vstManifest.format,'vst3');
   const editor=await fs.readFile(path.join(vst3,'editor.uidesc'),'utf8');
   assert.match(editor,/class="CSlider"/);
   const id=vstManifest.params.find(p=>p.moduleId==='gain-1').id;
   assert.ok(editor.includes(`<control-tag name="p${id}" tag="${id}"/>`),'native editor binds exported parameter');
   assert.ok((await fs.stat(path.join(vst3,'plugin.cpp'))).size>100);
   await el('export-source').click();await waitText('export-status','already exists');
   assert.equal(JSON.parse(await fs.readFile(path.join(vst3,'manifest.json'),'utf8')).format,'vst3');
   await el('export-identity').fill('not an identity');await el('export-folder').fill('invalid-identity');
   await el('export-source').click();await waitText('export-status','identity');
   await assert.rejects(fs.stat(path.join(work,'invalid-identity')),{code:'ENOENT'});
  });
  await check('Native CLAP build cancel during compile, error log, retry and reveal',async()=>{
   await el('export-identity').fill('com.chipdip.qa.layout');
   await el('build-folder').fill('qa-cancel-build');
   await el('build-start').click();
   await page.waitForFunction(()=>document.getElementById('build-stages').textContent.includes('compile — running')||!document.getElementById('build-start').disabled,null,{timeout:420000});
   assert.match(await el('build-stages').innerText(),/compile — running/,await el('build-status').innerText()+' '+await el('build-log').textContent());
   await el('build-cancel').click();
   await page.waitForFunction(()=>document.getElementById('build-status').textContent.includes('Build cancelled'),null,{timeout:60000});
   await assert.rejects(fs.stat(path.join(work,'qa-cancel-build')),{code:'ENOENT'});
   // Existing directory forces real export failure without modifying trusted templates.
   await fs.mkdir(path.join(work,'qa-existing-build'));await fs.writeFile(path.join(work,'qa-existing-build','sentinel'),'preserve');
   await el('build-folder').fill('qa-existing-build');await el('build-start').click();
   await waitText('build-status','Build failed');await el('build-errors').locator('summary').click();
   assert.match(await el('build-log').innerText(),/EEXIST|exist/i);
   assert.equal(await fs.readFile(path.join(work,'qa-existing-build','sentinel'),'utf8'),'preserve');
   await el('build-folder').fill('qa-retry-build');await el('build-start').click();
   await page.waitForFunction(()=>document.getElementById('build-status').textContent.includes('Build complete:'),null,{timeout:300000});
   const artifact=path.join(work,'qa-retry-build','chipdip-generated-clap.clap');
   assert.ok((await fs.stat(artifact)).size>0);
   assert.equal(await el('build-stages').locator('li').count(),6);
   assert.ok((await el('build-stages').locator('li').allTextContents()).every(s=>s.endsWith('complete')));
   // Intercept only OS shell launch; verify the actual IPC supplies the exported artifact.
   await app.evaluate(({shell})=>{shell.showItemInFolder=p=>{globalThis.__qaRevealed=p;};});
   await el('build-reveal').click();
   for(let i=0;i<50;i++){if(await app.evaluate(()=>globalThis.__qaRevealed||null))break;await new Promise(r=>setTimeout(r,100));}
   assert.equal(await app.evaluate(()=>globalThis.__qaRevealed),artifact);
   await snap('03-native-build');
  });
  await check('Real compiler diagnostic from isolated desktop template',async()=>{
   const fixture=path.join(work,'compiler-error-app');await fs.mkdir(fixture);
   for(const dir of ['apps/desktop','packages','native/export','native/src','build/native/bin']){
    await fs.mkdir(path.dirname(path.join(fixture,dir)),{recursive:true});
    await fs.cp(path.join(root,dir),path.join(fixture,dir),{recursive:true});
   }
   await fs.symlink(path.join(root,'node_modules'),path.join(fixture,'node_modules'),process.platform==='win32'?'junction':'dir');
   await fs.appendFile(path.join(fixture,'native/export/clap_plugin.cpp'),'\n#error CHIPDIP_INTENTIONAL_COMPILER_FAILURE\n');
   await close();await launch(fixture);await el('open').click();await waitText('status','Project opened.');
   await el('export-identity').fill('com.chipdip.qa.layout');await el('build-folder').fill('qa-compiler-error');
   const before=new Set((await fs.readdir(os.tmpdir())).filter(n=>n.startsWith('chipdip-clap-')));
   await el('build-start').click();
   await page.waitForFunction(()=>document.getElementById('build-status').textContent.includes('Build failed'),null,{timeout:300000});
   await el('build-errors').locator('summary').click();
   assert.match(await el('build-log').innerText(),/CHIPDIP_INTENTIONAL_COMPILER_FAILURE/);
   assert.equal(await el('build-reveal').isDisabled(),true);
   await assert.rejects(fs.stat(path.join(work,'qa-compiler-error')),{code:'ENOENT'});
   assert.deepEqual((await fs.readdir(os.tmpdir())).filter(n=>n.startsWith('chipdip-clap-')&&!before.has(n)),[]);
   await snap('04-real-compiler-error');
   await close();await launch();await el('open').click();await waitText('status','Project opened.');
   await el('export-identity').fill('com.chipdip.qa.layout');await el('build-folder').fill('qa-compiler-retry');await el('build-start').click();
   await page.waitForFunction(()=>document.getElementById('build-status').textContent.includes('Build complete:'),null,{timeout:300000});
   assert.ok((await fs.stat(path.join(work,'qa-compiler-retry','chipdip-generated-clap.clap'))).size>0);
  });
  await check('Build every supported format and reveal its own artifact',async()=>{
   const formats=['vst3','standalone',...(process.platform==='darwin'?['auv2']:[])];
   assert.equal(await el('build-format').locator('[value=auv2]').evaluate(n=>n.disabled),process.platform!=='darwin','AU option disabled state');
   await app.evaluate(({shell})=>{shell.showItemInFolder=p=>{globalThis.__qaRevealed=p;};});
   for(const format of formats){await el('build-format').selectOption(format);await el('build-folder').fill('qa-'+format);if(format==='auv2'){await el('build-manufacturer').fill('ChDp');await el('build-subtype').fill('Q001');}await el('build-start').click();await page.waitForFunction(()=>!document.getElementById('build-start').disabled,null,{timeout:1200000});assert.match(await el('build-status').innerText(),/Build complete:/,await el('build-log').textContent());const dir=path.join(work,'qa-'+format);const m=JSON.parse(await fs.readFile(path.join(dir,'manifest.json'),'utf8'));assert.equal(m.format,format);const artifact=await el('build-artifact').innerText();assert.equal(path.dirname(artifact),dir);const st=await fs.stat(artifact);if(format==='standalone'){assert.ok(st.isFile()&&st.size>0);}else{assert.ok(st.isDirectory());const files=await fs.readdir(path.join(artifact,'Contents'),{recursive:true,withFileTypes:true});const binaries=files.filter(e=>e.isFile()&&(format==='vst3'?e.name.endsWith('.vst3')||e.name.endsWith('.so')||e.name==='chipdip-generated-vst3':e.name==='chipdip-generated-auv2'));assert.ok(binaries.length>0,'native bundle binary missing');for(const e of binaries)assert.ok((await fs.stat(path.join(e.parentPath||e.path,e.name))).size>0);}await el('build-reveal').click();await page.waitForTimeout(300);assert.equal(await app.evaluate(()=>globalThis.__qaRevealed),artifact);}
   await el('build-format').selectOption('vst3');assert.match(await el('build-artifact').innerText(),/\.vst3$/);await el('build-reveal').click();await page.waitForTimeout(300);assert.match(await app.evaluate(()=>globalThis.__qaRevealed),/\.vst3$/);
  });
  await check('V2 mix control binding, native preview, save and reopen',async()=>{
   await el('schema-upgrade').click();
   assert.equal(await page.locator('#chain input[data-parameter="mix"]').inputValue(),'1');
   await el('layout-module').selectOption({label:'Gain (dB) · Wet mix'});await el('layout-add').click();
   const wet=()=>page.locator('#layout-canvas g[data-parameter="mix"]');assert.equal(await wet().count(),1);await wet().click();
   await el('layout-value').press('Home');assert.equal(await page.locator('#chain input[data-parameter="mix"]').inputValue(),'0');
   await page.locator('#chain input[data-parameter="mix"]').fill('0.25');assert.equal(Number(await el('layout-value').inputValue()),.25);
   await el('render').click();await waitText('status','Native render and measurement complete.');
   const m=/Input RMS (-?[\d.]+) dBFS \| Output RMS (-?[\d.]+) dBFS/.exec(await el('metrics').innerText());assert(m);
   assert(Math.abs(Number(m[2])-Number(m[1])-20*Math.log10(1+.25*(Math.pow(10,-6/20)-1)))<.03);
   await el('save').click();await waitText('status','Project saved.');
   const saved=JSON.parse(await fs.readFile(path.join(work,'layout.chipdip'),'utf8'));assert.equal(saved.version,2);assert.deepEqual(saved.modules[0].parameters,{value:-6,mix:.25});assert.equal(saved.layout.version,2);assert.equal(saved.layout.controls.filter(c=>c.key==='mix').length,1);
   await close();await launch();await el('open').click();await waitText('status','Project opened.');
   assert.equal(await wet().count(),1);await wet().click();assert.equal(Number(await el('layout-value').inputValue()),.25);
   await el('export-identity').fill('com.chipdip.qa.layout');await el('export-format').selectOption('clap');await el('export-folder').fill('qa-v2-source');await el('export-source').click();await waitText('export-status','Source exported to');
   const manifest=JSON.parse(await fs.readFile(path.join(work,'qa-v2-source','manifest.json'),'utf8'));assert.equal(manifest.schema,2);assert.equal(manifest.params.find(p=>p.key==='mix').defaultValue,.25);
  });
  await check('Deleting module removes its binding',async()=>{
   await page.locator('#chain .stage').first().getByRole('button',{name:'×',exact:true}).click();
   assert.equal(await control().count(),0);assert.equal(await el('layout-undo').isDisabled(),true);
  });
  await check('BC09-03 distortion selection, controls, native preview, save and reopen',async()=>{
   while(await page.locator('#chain .stage').count())await page.locator('#chain .stage').last().getByRole('button',{name:'×',exact:true}).click();
   const before=0;
   await el('kind').selectOption('hard_clipper');await el('add').click();assert.equal(await page.locator('#chain .stage').count(),before+1);
   const clip=page.locator('#chain .stage').last(),clipValue=clip.locator('input').first();
   assert.equal(Number(await clipValue.inputValue()),-6);assert.equal(await clip.locator('input[data-parameter="gain"]').count(),0,'distortion exposes no EQ gain');
   await clipValue.fill('-24');
   await el('kind').selectOption('sample_rate_reducer');await el('add').click();
   const hold=page.locator('#chain .stage').last(),holdValue=hold.locator('input').first();assert.equal(Number(await holdValue.inputValue()),8000);await holdValue.fill('12000');
   await el('render').click();await waitText('status','Native render and measurement complete.');
   const metrics=await el('metrics').innerText();const m=/Input RMS (-?[\d.]+) dBFS \| Output RMS (-?[\d.]+) dBFS/.exec(metrics);assert(m,'Unparseable native distortion measurement: '+metrics);
   // Independent expectation: RMS of a sine (measured input RMS) hard-clipped at -24 dBFS; the 12 kHz hold keeps RMS within 0.5 dB.
   const A=10**(Number(m[1])/20)*Math.SQRT2,c=10**(-24/20);let sum=0;const N=200000;for(let i=0;i<N;i++){const x=A*Math.sin(2*Math.PI*i/N);sum+=Math.min(Math.max(x,-c),c)**2;}
   const clipped=10*Math.log10(sum/N);assert(Math.abs(Number(m[2])-clipped)<.5,'clipped RMS '+m[2]+' vs '+clipped);assert(Number(m[2])<Number(m[1])-3);
   await el('save').click();await waitText('status','Project saved.');
   const saved=JSON.parse(await fs.readFile(path.join(work,'layout.chipdip'),'utf8'));
   const kinds=saved.modules.map(x=>x.kind);assert(kinds.includes('hard_clipper')&&kinds.includes('sample_rate_reducer'));
   assert.equal(saved.modules.find(x=>x.kind==='hard_clipper').parameters.value,-24);assert.equal(saved.modules.find(x=>x.kind==='sample_rate_reducer').parameters.value,12000);
   await close();await launch();await el('open').click();await waitText('status','Project opened.');
   const reopened=page.locator('#chain .stage');assert.equal(await reopened.count(),before+2);
   assert.equal(Number(await reopened.nth(before).locator('input').first().inputValue()),-24);assert.equal(Number(await reopened.nth(before+1).locator('input').first().inputValue()),12000);
   for(let i=0;i<2;i++)await page.locator('#chain .stage').last().getByRole('button',{name:'×',exact:true}).click();
   assert.equal(await page.locator('#chain .stage').count(),before);
  });
  await check('BC09-04 modulation selection, rate and mix controls, native preview, save and reopen',async()=>{
   while(await page.locator('#chain .stage').count())await page.locator('#chain .stage').last().getByRole('button',{name:'×',exact:true}).click();
   await el('kind').selectOption('ring_modulator');await el('add').click();
   const ring=page.locator('#chain .stage').last();assert.equal(Number(await ring.locator('input').first().inputValue()),440);await ring.locator('input').first().fill('1900');
   await el('kind').selectOption('phaser');await el('add').click();
   const phaser=page.locator('#chain .stage').last();assert.equal(Number(await phaser.locator('input').first().inputValue()),.5);
   await phaser.locator('input[data-parameter="mix"]').fill('0');
   await el('render').click();await waitText('status','Native render and measurement complete.');
   const metrics=await el('metrics').innerText();const m=/Input RMS (-?[\d.]+) dBFS \| Output RMS (-?[\d.]+) dBFS/.exec(metrics);assert(m,'Unparseable native modulation measurement: '+metrics);
   // Independent expectation: a sine times an unrelated 1.9 kHz carrier halves the power (-3.01 dB); phaser at mix 0 is dry.
   assert(Math.abs(Number(m[2])-Number(m[1])+10*Math.log10(2))<.15,'ring-modulated RMS '+m[2]+' vs input '+m[1]);
   await el('save').click();await waitText('status','Project saved.');
   const saved=JSON.parse(await fs.readFile(path.join(work,'layout.chipdip'),'utf8'));
   assert.deepEqual(saved.modules.map(x=>x.kind),['ring_modulator','phaser']);assert.equal(saved.modules[0].parameters.value,1900);assert.equal(saved.modules[1].parameters.mix,0);
   await close();await launch();await el('open').click();await waitText('status','Project opened.');
   const reopened=page.locator('#chain .stage');assert.equal(await reopened.count(),2);
   assert.equal(Number(await reopened.nth(0).locator('input').first().inputValue()),1900);assert.equal(Number(await reopened.nth(1).locator('input[data-parameter="mix"]').inputValue()),0);
   while(await page.locator('#chain .stage').count())await page.locator('#chain .stage').last().getByRole('button',{name:'×',exact:true}).click();
  });
  await check('EQ module selection, controls, saved V2 migration and native preview',async()=>{
   await el('kind').selectOption('parametric_bell');await el('add').click();
   const gain=page.locator('#chain input[data-parameter="gain"]'),q=page.locator('#chain input[data-parameter="q"]');
   assert.equal(Number(await gain.inputValue()),0);assert.equal(Number(await q.inputValue()),Math.SQRT1_2);
   await gain.fill('12');await q.fill('2.5');await page.locator('#chain input').first().fill('440');
   await el('layout-module').selectOption({label:'Bell (Hz) · Q'});await el('layout-add').click();
   const qc=page.locator('#layout-canvas g[data-parameter="q"]');assert.equal(await qc.count(),1);await qc.click();
   assert.equal(Number(await el('layout-value').inputValue()),2.5);
   await el('render').click();await waitText('status','Native render and measurement complete.');
   const metrics=await el('metrics').innerText();const m=/Input RMS (-?[\d.]+) dBFS \| Output RMS (-?[\d.]+) dBFS/.exec(metrics);assert(m,'Unparseable native EQ measurement: '+metrics);assert(Math.abs(Number(m[2])-Number(m[1])-12)<.08);
   await el('save').click();await waitText('status','Project saved.');
   const saved=JSON.parse(await fs.readFile(path.join(work,'layout.chipdip'),'utf8'));assert.equal(saved.modules[0].parameters.gain,12);assert.equal(saved.modules[0].parameters.q,2.5);
   await close();await launch();await el('open').click();await waitText('status','Project opened.');
   assert.equal(Number(await page.locator('#chain input[data-parameter="gain"]').inputValue()),12);
   assert.equal(Number(await page.locator('#chain input[data-parameter="q"]').inputValue()),2.5);
   delete saved.modules[0].parameters.gain;delete saved.modules[0].parameters.q;await fs.writeFile(path.join(work,'layout.chipdip'),JSON.stringify(saved));
   await el('open').click();await waitText('status','Project opened.');
   await page.waitForFunction(()=>Number(document.querySelector('#chain input[data-parameter="gain"]')?.value)===0);assert.equal(Number(await page.locator('#chain input[data-parameter="gain"]').inputValue()),0);
   assert.equal(Number(await page.locator('#chain input[data-parameter="q"]').inputValue()),Math.SQRT1_2);
  });

  await check('DSP-051 independent mid/side designer controls, stereo WAV preview, save and reopen',async()=>{
   while(await page.locator('#chain .stage').count())await page.locator('#chain .stage').last().getByRole('button',{name:'×',exact:true}).click();
   await el('kind').selectOption('mid_side');await el('add').click();await el('layout-new').click();
   const mid=()=>page.locator('#chain .stage input').first(),side=()=>page.locator('#chain input[data-parameter="gain"]'),mix=()=>page.locator('#chain input[data-parameter="mix"]');
   const bound=k=>page.locator('#layout-canvas g[data-parameter="'+k+'"]');
   assert.equal(Number(await mid().inputValue()),0);assert.equal(Number(await side().inputValue()),0);
   await el('layout-module').selectOption({label:'Mid level (dB)'});await el('layout-add').click();
   await el('layout-module').selectOption({label:'Mid level (dB) · Side level (dB)'});await el('layout-add').click();
   assert.equal(await bound('value').count(),1);assert.equal(await bound('gain').count(),1);
   await bound('gain').click();await el('layout-value').press('End');assert.equal(Number(await side().inputValue()),18);assert.equal(Number(await mid().inputValue()),0);
   await side().fill('9');assert.equal(Number(await el('layout-value').inputValue()),9);
   await bound('value').click();await el('layout-value').press('Home');assert.equal(Number(await mid().inputValue()),-18);assert.equal(Number(await side().inputValue()),9);
   await mid().fill('-6');assert.equal(Number(await el('layout-value').inputValue()),-6);await mix().fill('0.65');
   await el('save').click();await waitText('status','Project saved.');
   const saved=JSON.parse(await fs.readFile(path.join(work,'layout.chipdip'),'utf8'));
   assert.deepEqual(saved.modules[0].parameters,{value:-6,mix:.65,gain:9});assert.deepEqual(saved.layout.controls.map(c=>c.key),['value','gain']);assert(saved.layout.controls.every(c=>c.moduleId===saved.modules[0].id));
   await close();await launch();await el('open').click();await waitText('status','Project opened.');
   assert.equal(Number(await mid().inputValue()),-6);assert.equal(Number(await side().inputValue()),9);assert.equal(Number(await mix().inputValue()),.65);
   for(const [key,value] of [['value',-6],['gain',9]]){await bound(key).click();assert.equal(Number(await el('layout-value').inputValue()),value);}
   // Pure-mid and pure-side PCM16 stimuli prove distinct controls reach native stereo processing.
   for(const [name,sign,db] of [['mid',1,-6],['side',-1,9]]){
    const rate=48000,n=4800,wav=Buffer.alloc(44+4*n);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*4,28);wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(n*4,40);
    for(let i=0;i<n;i++){const x=Math.round(32768*.08*Math.sin(2*Math.PI*1000*i/rate));wav.writeInt16LE(x,44+4*i);wav.writeInt16LE(sign*x,46+4*i);}
    const file=path.join(work,'qa-'+name+'.wav');await fs.writeFile(file,wav);
    await app.evaluate(({dialog},f)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[f]});},file);
    await el('wav-process').click();await waitText('wav-status','Processed locally.');
    const text=await el('wav-metrics').innerText(),m=/48000 Hz · 2 channels · dry (-?[\d.]+) dBFS RMS · wet (-?[\d.]+) dBFS RMS · clipped samples 0/.exec(text);assert(m,text);
    const expected=20*Math.log10(.35+.65*10**(db/20));assert(Math.abs(Number(m[2])-Number(m[1])-expected)<.03,name+' RMS '+text+' expected delta '+expected);
    assert.match(await el('wav-wet').getAttribute('src'),/^blob:/);
   }
   await app.evaluate(({dialog},{file,directory})=>{dialog.showOpenDialog=async(_window,options)=>({canceled:false,filePaths:[options?.properties?.includes('openDirectory')?directory:file]});},{file:path.join(work,'layout.chipdip'),directory:work});
   await snap('05-mid-side-designer');
  });

  await check('DSP stage remove target remains clickable in compact and wide windows',async()=>{
   const size=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].getContentSize());
   try{
    for(const width of [900,1200]){
     await app.evaluate(({BrowserWindow},w)=>BrowserWindow.getAllWindows()[0].setContentSize(w,700),width);
     await page.waitForFunction(w=>w<=1000?innerWidth<=1000:innerWidth>1000,width);
     const count=await page.locator('#chain .stage').count();
     await el('kind').selectOption('parametric_bell');await el('add').click();
     assert.equal(await page.locator('#chain .stage').count(),count+1);
     const stage=page.locator('#chain .stage').last();
     const remove=stage.getByRole('button',{name:'×',exact:true});
     await remove.scrollIntoViewIfNeeded();
     assert(await remove.evaluate(b=>{const s=b.closest('.stage').getBoundingClientRect(),r=b.getBoundingClientRect();return r.left>=s.left&&r.right<=s.right&&r.top>=s.top&&r.bottom<=s.bottom;}),'remove target must remain inside stage');
     await remove.click();assert.equal(await page.locator('#chain .stage').count(),count);
    }
   }finally{await app.evaluate(({BrowserWindow},s)=>BrowserWindow.getAllWindows()[0].setContentSize(s[0],s[1]),size);}
  });

  await check('Variable DSP capacity and desktop overflow error',async()=>{
   const p={version:2,name:'Capacity',toneHz:440,inputDb:-18,modules:Array.from({length:16},(_,i)=>({id:'cap-'+i,kind:'studio_compressor',parameters:{value:-18}}))};
   await fs.writeFile(path.join(work,'layout.chipdip'),JSON.stringify(p));await el('open').click();await waitText('status','Project opened.');await waitText('schema-status','96/96 DSP parameters');
   assert.equal(await page.locator('#chain .stage').count(),16);assert.equal(await page.locator('#chain .stage input').count(),96);
   await el('kind').selectOption('studio_compressor');await el('add').click();await waitText('status','Chain has 102 DSP parameters; maximum 96');assert.equal(await page.locator('#chain .stage').count(),16);
   const overflowing={...p,modules:[...p.modules,{id:'overflow',kind:'studio_compressor',parameters:{value:-18}}]};await fs.writeFile(path.join(work,'layout.chipdip'),JSON.stringify(overflowing));await page.evaluate(()=>status('Checking imported parameter budget'));await el('open').click();await waitText('status','Chain has 102 DSP parameters; maximum 96');assert.equal(await page.locator('#chain .stage').count(),16);
   // Test-only fault injection: simulate a stale invalid renderer graph, without any shipped hook.
   // Both actual buttons must reject synchronously, before IPC reaches a destination dialog.
   await app.evaluate(({dialog})=>{globalThis.__capacityDialogs=0;dialog.showOpenDialog=async()=>{globalThis.__capacityDialogs++;return {canceled:true,filePaths:[]};};});
   await page.evaluate(()=>{modules.push({id:'overflow-stale',kind:'studio_compressor',value:-18,mix:1,...extrasFor('studio_compressor')});});
   try{await el('export-source').click();await waitText('export-status','Chain has 102 DSP parameters; maximum 96');await el('build-start').click();await waitText('build-status','Chain has 102 DSP parameters; maximum 96');assert.equal(await app.evaluate(()=>globalThis.__capacityDialogs),0);assert.equal(await el('export-source').isEnabled(),true);assert.equal(await el('build-start').isEnabled(),true);}finally{await page.evaluate(()=>{modules.pop();chain();});}
   await waitText('schema-status','96/96 DSP parameters');
  });


  await check('Synchronized WAV A/B: actual imported PCM, RMS matching and rendered crossfade continuity',async()=>{
   const proposal={schema:'chipdip.project-proposal.v1',project:{version:1,name:'AB gain',toneHz:1000,inputDb:-18,modules:[{id:'gain-a',kind:'gain',value:-6}]}};
   await el('proposal-json').fill(JSON.stringify(proposal));await el('proposal-apply').click();await waitText('proposal-status','Validated project applied.');
   const rate=48000,frames=rate*4,bytes=frames*4,b=Buffer.alloc(44+bytes);b.write('RIFF');b.writeUInt32LE(36+bytes,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(bytes,40);
   for(let i=0;i<frames;i++)for(let c=0;c<2;c++)b.writeInt16LE(Math.round((c?5000:10000)*Math.sin(2*Math.PI*(c?330:220)*i/rate)),44+i*4+c*2);
   const file=path.join(work,'ab.wav');await fs.writeFile(file,b);
   await app.evaluate(({dialog},file)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[file]});},file);
   try{
    await el('wav-process').click();await waitText('wav-status','Processed locally.');await el('wav-preview').waitFor({state:'visible'});
    assert.equal(await el('wav-match').isChecked(),true);assert.match(await el('wav-ab-level').innerText(),/dry -6\.00 dB, wet 0\.00 dB/);
    const metrics=await el('wav-metrics').innerText(),m=/dry (-?[\d.]+) dBFS RMS · wet (-?[\d.]+) dBFS/.exec(metrics);assert(m);assert(Math.abs(Number(m[2])-Number(m[1])+6)<.02);
    const evidence=await page.evaluate(async p=>{
     const x=await window.chipdip.processFile(p),api=window.ChipdipPreviewAB,pair=api.prepare(Uint8Array.from(x.dry),Uint8Array.from(x.wet));
     let pcmError=0;for(let c=0;c<pair.dry.channels;c++)for(let i=0;i<pair.dry.frames;i++)pcmError=Math.max(pcmError,Math.abs(pair.wet.planes[c][i]-pair.dry.planes[c][i]*10**(-6/20))*32768);
     const ctx=new OfflineAudioContext(2,48000,48000),session=api.nodes(ctx,pair,true,'dry',0);
     if(!session.switchTo('wet',.25)||session.switchTo('dry',.255)||!session.switchTo('dry',.5))throw Error('Switch scheduling');
     const audio=await ctx.startRendering();let maxError=0,maxJump=0;
     for(let c=0;c<2;c++){const y=audio.getChannelData(c);for(let i=0;i<y.length;i++){
      const t=i/48000,w=t<.25?0:t<.26?(t-.25)/.01:t<.5?1:t<.51?1-(t-.5)/.01:0;
      const expected=pair.dry.planes[c][i]*pair.scales[0]*(1-w)+pair.wet.planes[c][i]*pair.scales[1]*w;
      maxError=Math.max(maxError,Math.abs(y[i]-expected));if(i>0)maxJump=Math.max(maxJump,Math.abs(y[i]-y[i-1]));
     }}
     return {pcmError,maxError,maxJump,frames:pair.dry.frames,levelError:Math.abs(pair.dry.rms*pair.scales[0]-pair.wet.rms*pair.scales[1])};
    },proposal.project);
    assert.equal(evidence.frames,frames);assert(evidence.pcmError<=.501);assert(evidence.maxError<2e-5,JSON.stringify(evidence));assert(evidence.maxJump<.01);assert(evidence.levelError<1e-12);
    await el('wav-ab').click();await waitText('wav-ab-state','Playing dry');await page.waitForTimeout(100);
    await el('wav-ab').click();await waitText('wav-ab-state','Playing wet');await page.waitForTimeout(100);
    await el('wav-ab').click();await waitText('wav-ab-state','Playing dry');await el('wav-stop').click();await waitText('wav-ab-state','Stopped');
    console.log('A6_AUDIO_EVIDENCE '+JSON.stringify(evidence));await snap('05-synchronized-ab');
   }finally{await app.evaluate(({dialog},{file,directory})=>{dialog.showOpenDialog=async(_window,options)=>({canceled:false,filePaths:[options?.properties?.includes('openDirectory')?directory:file]});},{file:path.join(work,'layout.chipdip'),directory:work});}
  });

  // W05: shared playhead, seek/pause/resume, rendered RMS match, rejection and save/reopen without temp-audio leaks.
  const w05Wav=(rate,channels,frames,fn,bits=16)=>{
   const bytes=frames*channels*2,b=Buffer.alloc(44+bytes);b.write('RIFF');b.writeUInt32LE(36+bytes,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(channels,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*channels*2,28);b.writeUInt16LE(channels*2,32);b.writeUInt16LE(bits,34);b.write('data',36);b.writeUInt32LE(bytes,40);
   for(let i=0;i<frames;i++)for(let c=0;c<channels;c++)b.writeInt16LE(fn(i,c),44+(i*channels+c)*2);return b;
  };
  const w05Select=async(file,saveFile)=>app.evaluate(({dialog},{file,saveFile})=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[file]});if(saveFile)dialog.showSaveDialog=async()=>({canceled:false,filePath:saveFile});},{file,saveFile});
  const w05Restore=async()=>app.evaluate(({dialog},{file,directory})=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});dialog.showOpenDialog=async(_window,options)=>({canceled:false,filePaths:[options?.properties?.includes('openDirectory')?directory:file]});},{file:path.join(work,'layout.chipdip'),directory:work});
  const w05Pos=async()=>{const t=await el('wav-position').innerText(),m=/^(\d+\.\d{3}) \/ (\d+\.\d{3}) s$/.exec(t.trim());assert(m,t);return [Number(m[1]),Number(m[2])];};
  const w05Temp=async()=>{const dir=await app.evaluate(({app})=>app.getPath('temp'));return (await fs.readdir(dir)).filter(n=>n.startsWith('chipdip-wav-')).sort();};
  const w05Fixture=path.join(work,'w05-ab.wav');
  await fs.writeFile(w05Fixture,w05Wav(48000,2,48000*4,(i,c)=>Math.round((c?5000:10000)*Math.sin(2*Math.PI*(c?330:220)*i/48000))));

  await check('W05 shared playhead: play, A/B, pause/resume and seek keep one position',async()=>{
   await w05Select(w05Fixture);
   try{
    await el('wav-process').click();await waitText('wav-status','Processed locally.');await el('wav-preview').waitFor({state:'visible'});
    assert.deepEqual(await w05Pos(),[0,4]);await waitText('wav-ab-state','Stopped');
    assert.equal(await el('wav-latency').innerText(),'A/B latency: 0 frames (0.00 ms). No compensation needed. Raw audio players and measurements are unchanged.');
    assert.match(await el('wav-ab-level').innerText(),/not LUFS/);
    await el('wav-play').click();await waitText('wav-ab-state','Playing dry');assert.equal(await el('wav-play').innerText(),'Pause');
    await page.waitForTimeout(500);const [p1]=await w05Pos();assert(p1>.2&&p1<2,'playhead advanced '+p1);
    await el('wav-ab').click();await waitText('wav-ab-state','Playing wet');const [p2]=await w05Pos();assert(p2>=p1,'A/B toggle must not reset playhead '+p1+' -> '+p2);
    await el('wav-play').click();await waitText('wav-ab-state','Paused wet');const [p3]=await w05Pos();assert(p3>=p2);
    await page.waitForTimeout(300);assert.equal((await w05Pos())[0],p3,'paused playhead is frozen');
    await el('wav-ab').click();await waitText('wav-ab-state','Paused dry');assert.equal((await w05Pos())[0],p3,'A/B while paused keeps playhead');
    await el('wav-play').click();await waitText('wav-ab-state','Playing dry');await page.waitForTimeout(300);
    const [p4]=await w05Pos();assert(p4>p3&&p4<p3+2,'resume continues from pause '+p3+' -> '+p4);
    await el('wav-seek').evaluate(n=>{n.value='2.5';n.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.waitForTimeout(150);const [p5]=await w05Pos();assert(p5>=2.5&&p5<3.5,'seek while playing '+p5);await waitText('wav-ab-state','Playing dry');
    await el('wav-play').click();await waitText('wav-ab-state','Paused dry');
    await el('wav-seek').evaluate(n=>{n.value='1.25';n.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.deepEqual(await w05Pos(),[1.25,4]);
    await el('wav-ab').click();await waitText('wav-ab-state','Paused wet');assert.deepEqual(await w05Pos(),[1.25,4]);
    await el('wav-stop').click();await waitText('wav-ab-state','Stopped');assert.deepEqual(await w05Pos(),[0,4]);
    // Exercise the real loop UI, including invalid regions and shared paused position.
    await el('wav-loop-start').fill('1');await el('wav-loop-end').fill('1.001');
    await el('wav-loop').click();await waitText('wav-status','Loop must be at least 20 ms inside the preview');
    assert.equal(await el('wav-loop').isChecked(),false);
    await el('wav-loop-end').fill('2');await el('wav-loop').check();await waitText('wav-status','Loop region applied.');
    await el('wav-play').click();await waitText('wav-ab-state','Playing dry');
    await page.waitForTimeout(1300);const [loopPosition]=await w05Pos();
    assert(loopPosition>=1&&loopPosition<2,'loop position remains in region '+loopPosition);
    await el('wav-play').click();await waitText('wav-ab-state','Paused dry');
    const loopPaused=await w05Pos();await el('wav-ab').click();await waitText('wav-ab-state','Paused wet');assert.deepEqual(await w05Pos(),loopPaused);
    await el('wav-loop').uncheck();await waitText('wav-status','Loop disabled.');
    await el('wav-stop').click();await waitText('wav-ab-state','Stopped');assert.deepEqual(await w05Pos(),[0,4]);
    // Sample-level oracle on the same code path: resume/seek at 1.0 s fades in on wet, pause at 0.3 s fades out; matched RMS from rendered output.
    const evidence=await page.evaluate(async p=>{
     const x=await window.chipdip.processFile(p),api=window.ChipdipPreviewAB,pair=api.prepare(Uint8Array.from(x.dry),Uint8Array.from(x.wet)),rate=pair.dry.rate,f=api.fadeSeconds;
     const ctx=new OfflineAudioContext(2,rate/2,rate),s=api.nodes(ctx,pair,true,'wet',0,1.0);s.fadeOut(.3);
     const audio=await ctx.startRendering();let maxError=0,maxJump=0;
     for(let c=0;c<2;c++){const y=audio.getChannelData(c);for(let i=0;i<y.length;i++){
      const t=i/rate,env=t<f?t/f:t<.3?1:t<.3+f?1-(t-.3)/f:0,expected=pair.wet.planes[c][rate+i]*pair.scales[1]*env;
      maxError=Math.max(maxError,Math.abs(y[i]-expected));if(i>0)maxJump=Math.max(maxJump,Math.abs(y[i]-y[i-1]));
     }}
     const rendered=async side=>{const c=new OfflineAudioContext(2,pair.dry.frames,rate);api.nodes(c,pair,true,side,0);const b=await c.startRendering();let sum=0;for(let ch=0;ch<2;ch++)for(const v of b.getChannelData(ch))sum+=v*v;return Math.sqrt(sum/(2*b.length));};
     const dryRms=await rendered('dry'),wetRms=await rendered('wet');
     return {maxError,maxJump,dryRmsDb:20*Math.log10(dryRms),wetRmsDb:20*Math.log10(wetRms),sourceDryDb:20*Math.log10(pair.dry.rms),sourceWetDb:20*Math.log10(pair.wet.rms),matchDb:pair.matchDb};
    },{version:1,name:await el('name').inputValue(),toneHz:Number(await el('hz').inputValue()),inputDb:Number(await el('db').inputValue()),modules:[{id:'gain-a',kind:'gain',value:-6}]});
    assert(evidence.maxError<2e-5,JSON.stringify(evidence));assert(evidence.maxJump<.01,JSON.stringify(evidence));
    assert(Math.abs(evidence.sourceWetDb-evidence.sourceDryDb+6)<.02,'measured native gain '+JSON.stringify(evidence));
    assert(Math.abs(evidence.matchDb[0]+6)<.02&&evidence.matchDb[1]===0,JSON.stringify(evidence));
    assert(Math.abs(evidence.dryRmsDb-evidence.wetRmsDb)<.01,'rendered RMS match '+JSON.stringify(evidence));
    console.log('W05_PLAYHEAD_EVIDENCE '+JSON.stringify({p1,p2,p3,p4,p5,...evidence}));await snap('06-w05-shared-playhead');
   }finally{await w05Restore();}
  });

  await check('W05 malformed and oversized WAV rejected without leaking temp audio',async()=>{
   const before=await w05Temp();
   const bad24=w05Wav(48000,2,4800,()=>0,24),truncated=w05Wav(48000,2,4800,()=>100).subarray(0,1000),oversized=Buffer.alloc(64*1024*1024+2);
   oversized.write('RIFF');oversized.writeUInt32LE(oversized.length-8,4);oversized.write('WAVE',8);
   for(const [name,bytes,message] of [['w05-24bit.wav',bad24,'Audio import failed'],['w05-truncated.wav',truncated,'Audio import failed'],['w05-oversized.wav',oversized,'Audio must be 64 MiB or less']]){
    const file=path.join(work,name);await fs.writeFile(file,bytes);await w05Select(file);
    try{
     await el('wav-process').click();await waitText('wav-status',message);
     assert.equal(await el('wav-preview').isHidden(),true,name);assert.equal(await el('wav-match').isDisabled(),true,name);
     assert.equal(await el('wav-dry').getAttribute('src'),null,name);await waitText('wav-ab-state','Stopped');
     assert.deepEqual(await w05Temp(),before,'temp audio leaked after '+name);
    }finally{await w05Restore();await fs.rm(file,{force:true});}
   }
  });

  await check('W05 save and reopen with A/B state: no audio in project, previews released, playground reusable',async()=>{
   const saved=path.join(work,'w05-ab-state.chipdip'),before=await w05Temp();
   await w05Select(w05Fixture,saved);
   try{
    await el('wav-process').click();await waitText('wav-status','Processed locally.');
    assert.deepEqual(await w05Temp(),before,'temp audio left after processing');
    await el('wav-seek').evaluate(n=>{n.value='1.5';n.dispatchEvent(new Event('input',{bubbles:true}));});
    await el('wav-ab').click();await waitText('wav-ab-state','Paused wet');assert.deepEqual(await w05Pos(),[1.5,4]);
    const urls=[await el('wav-dry').getAttribute('src'),await el('wav-wet').getAttribute('src')];assert(urls.every(u=>/^blob:/.test(u)),String(urls));
    await el('save').click();await waitText('status','Project saved.');
    await waitText('wav-ab-state','Paused wet');assert.deepEqual(await w05Pos(),[1.5,4],'save keeps A/B state');
    const raw=await fs.readFile(saved,'utf8'),json=JSON.parse(raw);
    assert(raw.length<1e6);assert.doesNotMatch(raw,/RIFF|blob:|data:audio|chipdip-wav-/);
    assert.deepEqual(Object.keys(json).filter(k=>!['version','name','toneHz','inputDb','modules','layout'].includes(k)),[]);
    assert.equal(json.modules[0].kind,'gain');
    await w05Select(saved);
    await el('open').click();await waitText('status','Project opened.');
    assert.equal(await el('wav-preview').isHidden(),true);await waitText('wav-ab-state','Stopped');
    assert.equal(await el('wav-match').isDisabled(),true);assert.equal(await el('wav-dry').getAttribute('src'),null);assert.equal(await el('wav-wet').getAttribute('src'),null);
    for(const u of urls)assert.equal(await page.evaluate(async u=>{try{await (await fetch(u)).arrayBuffer();return 'readable';}catch{return 'revoked';}},u),'revoked','blob URL not revoked: '+u);
    assert.equal(await el('name').inputValue(),json.name);assert.equal(await page.locator('#chain input').first().inputValue(),String(json.modules[0].value??json.modules[0].parameters.value));
    assert.deepEqual(await w05Temp(),before,'temp audio left after reopen');
    await w05Select(w05Fixture);await el('wav-process').click();await waitText('wav-status','Processed locally.');
    await el('wav-ab').click();await waitText('wav-ab-state','Playing dry');await page.waitForTimeout(100);await el('wav-ab').click();await waitText('wav-ab-state','Playing wet');
    await el('wav-stop').click();await waitText('wav-ab-state','Stopped');
    assert.deepEqual(await w05Temp(),before);
   }finally{await w05Restore();}
  });

  await check('Designer tools: smart-guide drag, marquee, align, distribute, duplicate, nudge, undo, save and reopen',async()=>{
   const p={version:2,name:'Designer tools',toneHz:440,inputDb:-18,modules:[{id:'g1',kind:'gain',parameters:{value:-6}},{id:'lp1',kind:'lowpass',parameters:{value:3000}},{id:'hp1',kind:'highpass',parameters:{value:80}}],
    layout:{version:2,width:720,height:400,background:'#202024',accent:'#dcef48',controls:[{moduleId:'g1',key:'value',type:'knob',label:'Gain',x:0,y:0},{moduleId:'lp1',key:'value',type:'knob',label:'Tone',x:300,y:44},{moduleId:'hp1',key:'value',type:'slider',label:'Cut',x:560,y:200}]}};
   // The capacity check leaves a cancelling chooser stub; restore the project-file selection.
   await app.evaluate(({dialog},{file,directory})=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});dialog.showOpenDialog=async(_w,o)=>({canceled:false,filePaths:[o?.properties?.includes('openDirectory')?directory:file]});},{file:path.join(work,'layout.chipdip'),directory:work});
   await fs.writeFile(path.join(work,'layout.chipdip'),JSON.stringify(p));await page.evaluate(()=>status('Opening designer tools project'));
   await el('open').click();await waitText('status','Project opened.');
   const ctl=(m,k='value')=>page.locator(`#layout-canvas g[data-module="${m}"][data-parameter="${k}"]`);
   const at=async(m,k)=>{const v=await ctl(m,k).getAttribute('transform');const r=/^translate\((\d+) (\d+)\)$/.exec(v);assert.ok(r,'Unexpected transform: '+v);return [Number(r[1]),Number(r[2])];};
   await el('layout-canvas').scrollIntoViewIfNeeded();
   const ctm=await el('layout-canvas').evaluate(n=>{const m=n.getScreenCTM();return {a:m.a,d:m.d,e:m.e,f:m.f};});
   const screen=(x,y)=>[ctm.a*x+ctm.e,ctm.d*y+ctm.f];
   assert.equal(await el('layout-show-grid').isChecked(),true);assert.equal(await page.locator('#layout-grid').count(),1);
   // Drag "Cut" up next to "Tone": its top edge snaps to Tone's top edge (44) via a smart guide, not the 8 px grid (48).
   let [sx,sy]=screen(608,250);await page.mouse.move(sx,sy);await page.mouse.down();
   let [tx,ty]=screen(608-96,250-154);await page.mouse.move(tx,ty,{steps:14});
   assert.ok(await page.locator('#layout-overlay line[data-axis="y"]').count()>=1,'horizontal smart guide visible while dragging');
   await page.mouse.up();assert.deepEqual(await at('hp1'),[464,44]);
   assert.equal(await page.locator('#layout-overlay line').count(),0,'guides cleared after drop');
   // Marquee from empty canvas selects Tone and Cut; shift-click adds Gain.
   [sx,sy]=screen(700,390);[tx,ty]=screen(250,20);await page.mouse.move(sx,sy);await page.mouse.down();await page.mouse.move(tx,ty,{steps:8});
   assert.equal(await page.locator('#layout-marquee').count(),1);await page.mouse.up();
   await waitText('layout-selection','2 controls selected');
   await ctl('g1').click({modifiers:['Shift']});
   await waitText('layout-selection','3 controls selected');
   await el('layout-align-top').click();
   assert.deepEqual([await at('g1'),await at('lp1'),await at('hp1')],[[0,0],[300,0],[464,0]]);
   await el('layout-distribute-h').click();
   assert.deepEqual([await at('g1'),await at('lp1'),await at('hp1')],[[0,0],[232,0],[464,0]]);
   // Duplicate: one control per parameter, so the copy binds to the same module's next free parameter.
   await ctl('lp1').click();assert.equal(await el('layout-label').inputValue(),'Tone');
   await page.keyboard.press('ControlOrMeta+d');
   assert.equal(await ctl('lp1','mix').count(),1);assert.deepEqual(await at('lp1','mix'),[248,16]);
   await waitText('layout-status','bound to the next unbound parameter');
   await page.keyboard.press('ArrowRight');await page.keyboard.press('Shift+ArrowDown');
   assert.deepEqual(await at('lp1','mix'),[249,24]);
   // Each operation is exactly one undo step.
   await el('layout-undo').click();assert.deepEqual(await at('lp1','mix'),[249,16]);
   await el('layout-undo').click();assert.deepEqual(await at('lp1','mix'),[248,16]);
   await el('layout-undo').click();assert.equal(await ctl('lp1','mix').count(),0);
   await el('layout-undo').click();assert.deepEqual(await at('lp1'),[300,0],'distribute undone');
   for(let i=0;i<4;i++)await el('layout-redo').click();
   assert.deepEqual(await at('lp1'),[232,0]);assert.deepEqual(await at('lp1','mix'),[249,24]);
   // Copy/paste of the duplicate takes another free parameter, with a fresh unique binding.
   await ctl('lp1','mix').click();await page.keyboard.press('ControlOrMeta+c');await page.keyboard.press('ControlOrMeta+v');
   assert.equal(await page.locator('#layout-canvas g[data-binding]').count(),5);
   const bindings=await page.locator('#layout-canvas g[data-binding]').evaluateAll(n=>n.map(x=>x.getAttribute('data-binding')));
   assert.equal(new Set(bindings).size,5,'unique bindings: '+bindings.join(' '));
   await el('layout-undo').click();assert.equal(await page.locator('#layout-canvas g[data-binding]').count(),4);
   await el('layout-canvas').scrollIntoViewIfNeeded();await snap('05-designer-tools');
   await el('save').click();await waitText('status','Project saved.');
   const saved=JSON.parse(await fs.readFile(path.join(work,'layout.chipdip'),'utf8'));
   assert.deepEqual(saved.layout.controls.map(c=>[c.moduleId,c.key,c.x,c.y]),[['g1','value',0,0],['lp1','value',232,0],['hp1','value',464,0],['lp1','mix',249,24]]);
   assert.deepEqual(Object.keys(saved.layout).sort(),['accent','background','controls','height','version','width'],'no editor-only state saved');
   await close();await launch();await el('open').click();await waitText('status','Project opened.');
   assert.deepEqual([await at('g1'),await at('lp1'),await at('hp1'),await at('lp1','mix')],[[0,0],[232,0],[464,0],[249,24]]);
  });

  await check('W01 three-panel designer: layers reorder/hide/lock, zoom/pan, numeric properties, corner resize, v3 save/export/reopen',async()=>{
   const p={version:2,name:'Three panel',toneHz:440,inputDb:-18,modules:[{id:'g1',kind:'gain',parameters:{value:-6}},{id:'lp1',kind:'lowpass',parameters:{value:3000}},{id:'hp1',kind:'highpass',parameters:{value:80}}],
    layout:{version:2,width:720,height:400,background:'#202024',accent:'#dcef48',controls:[{moduleId:'g1',key:'value',type:'knob',label:'Gain',x:0,y:0},{moduleId:'lp1',key:'value',type:'knob',label:'Tone',x:120,y:0},{moduleId:'hp1',key:'value',type:'slider',label:'Cut',x:240,y:0}]}};
   await app.evaluate(({dialog},{file,directory})=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});dialog.showOpenDialog=async(_w,o)=>({canceled:false,filePaths:[o?.properties?.includes('openDirectory')?directory:file]});},{file:path.join(work,'layout.chipdip'),directory:work});
   await fs.writeFile(path.join(work,'layout.chipdip'),JSON.stringify(p));await page.evaluate(()=>status('Opening three-panel project'));
   await el('open').click();await waitText('status','Project opened.');
   const ctl=m=>page.locator(`#layout-canvas g[data-module="${m}"]`);
   const row=m=>page.locator(`#layout-layers li[data-binding='${JSON.stringify([m,'value'])}']`);
   const at=async m=>{const v=await ctl(m).getAttribute('transform');const r=/^translate\((\d+) (\d+)\)$/.exec(v);assert.ok(r,'Unexpected transform: '+v);return [Number(r[1]),Number(r[2])];};
   const paintOrder=()=>page.locator('#layout-canvas g[data-binding]').evaluateAll(n=>n.map(x=>x.getAttribute('data-module')));
   const layerOrder=()=>page.locator('#layout-layers li').evaluateAll(n=>n.map(x=>JSON.parse(x.getAttribute('data-binding'))[0]));
   const undo=()=>el('layout-undo').click(),redo=()=>el('layout-redo').click();
   // Focus workspace: element/layer panel, artboard and inspector side by side.
   await el('layout-focus').click();assert.equal(await el('layout-focus').getAttribute('aria-pressed'),'true');
   const [left,center,right]=await Promise.all(['designer-left','layout-viewport','designer-right'].map(id=>el(id).boundingBox()));
   assert.ok(left&&center&&right);assert.ok(left.x+left.width<=center.x+1&&center.x+center.width<=right.x+1,'three panels in a row: '+JSON.stringify([left,center,right]));
   assert.ok(left.y<center.y+center.height&&right.y<center.y+center.height,'panels share a row');
   await snap('06-three-panel');
   // Layer panel lists the top layer first; paint order is the saved control order.
   assert.deepEqual(await layerOrder(),['hp1','lp1','g1']);assert.deepEqual(await paintOrder(),['g1','lp1','hp1']);
   await row('g1').locator('.layer-name').click();assert.equal(await el('layout-label').inputValue(),'Gain');
   assert.equal(await el('layout-w').inputValue(),'96');assert.equal(await el('layout-h').inputValue(),'100');assert.equal(await el('layout-w').getAttribute('readonly'),null,'W/H editable in V2 projects');
   await el('layout-layer-front').click();assert.deepEqual(await paintOrder(),['lp1','hp1','g1']);assert.deepEqual(await layerOrder(),['g1','hp1','lp1']);
   await undo();assert.deepEqual(await paintOrder(),['g1','lp1','hp1'],'reorder is one undo step');
   await redo();assert.deepEqual(await paintOrder(),['lp1','hp1','g1']);
   await ctl('g1').click();await page.keyboard.press('ControlOrMeta+BracketLeft');assert.deepEqual(await paintOrder(),['lp1','g1','hp1']);
   await page.keyboard.press('ControlOrMeta+Shift+BracketLeft');assert.deepEqual(await paintOrder(),['g1','lp1','hp1']);
   await page.keyboard.press('ControlOrMeta+Shift+BracketLeft');await waitText('layout-status','Layer order unchanged.');
   // Hide: removed from the artboard and one undo step (saved as a layout v3 flag in V2 projects).
   await row('lp1').locator('.layer-hide').click();assert.equal(await ctl('lp1').count(),0);assert.equal(await row('lp1').getAttribute('class'),'is-hidden');
   assert.equal(await row('lp1').locator('.layer-hide').getAttribute('aria-pressed'),'true');
   await undo();assert.equal(await ctl('lp1').count(),1,'hide is one undo step');await redo();assert.equal(await ctl('lp1').count(),0);
   // Lock: visible but not selectable, movable or included in select-all.
   await row('hp1').locator('.layer-lock').click();assert.equal(await ctl('hp1').getAttribute('data-locked'),'true');
   const before=await at('hp1');const hb=await ctl('hp1').boundingBox();
   await page.mouse.move(hb.x+hb.width/2,hb.y+hb.height/2);await page.mouse.down();await page.mouse.move(hb.x+hb.width/2+80,hb.y+hb.height/2+80,{steps:6});await page.mouse.up();
   assert.deepEqual(await at('hp1'),before,'locked control does not move');
   await el('layout-canvas').focus();await page.keyboard.press('ControlOrMeta+a');
   assert.equal(await page.locator('#layout-canvas g[aria-pressed="true"]').count(),1,'select-all skips hidden and locked layers');
   await page.keyboard.press('Delete');assert.equal(await ctl('hp1').count(),1);assert.equal(await ctl('g1').count(),0);await undo();assert.equal(await ctl('g1').count(),1);
   await row('hp1').locator('.layer-name').click();await waitText('layout-status','Show and unlock "Cut" to edit it.');
   await undo();assert.equal(await ctl('hp1').getAttribute('data-locked'),null,'lock is one undo step');
   await row('lp1').locator('.layer-hide').click();assert.equal(await ctl('lp1').count(),1);
   // Numeric properties: X/Y commit on Enter as one transaction; exact DSP value entry.
   await ctl('g1').click();await el('layout-x').fill('480');await el('layout-x').press('Enter');assert.deepEqual(await at('g1'),[480,0]);
   await undo();assert.deepEqual(await at('g1'),[0,0]);await redo();assert.deepEqual(await at('g1'),[480,0]);
   await ctl('g1').click();await el('layout-x').fill('700');await el('layout-x').press('Enter');await waitText('layout-status','on-canvas integer coordinates');assert.deepEqual(await at('g1'),[480,0]);
   await el('layout-value-number').fill('-12.5');await el('layout-value-number').press('Enter');
   assert.equal(Number(await page.locator('#chain input').first().inputValue()),-12.5);assert.equal(Number(await el('layout-value').inputValue()),-12.5);
   await el('layout-value-number').fill('99');await el('layout-value-number').press('Enter');await waitText('layout-status','Value must be -36 to 12.');
   assert.equal(Number(await page.locator('#chain input').first().inputValue()),-12.5);
   // Multi-selection X/Y moves the selection bounds as one step.
   await row('lp1').locator('.layer-name').click();await row('hp1').locator('.layer-name').click({modifiers:['Shift']});
   assert.equal(await el('layout-group-inspector').isHidden(),false);assert.equal(await el('layout-group-x').inputValue(),'120');
   await el('layout-group-x').fill('16');await el('layout-group-y').fill('200');await el('layout-group-apply').click();
   assert.deepEqual([await at('lp1'),await at('hp1')],[[16,200],[136,200]]);await undo();assert.deepEqual([await at('lp1'),await at('hp1')],[[120,0],[240,0]]);await redo();
   // Zoom never changes saved coordinates; dragging at 200% moves by canvas pixels.
   await el('layout-zoom-100').click();assert.equal(await el('layout-zoom-level').innerText(),'100%');
   await el('layout-zoom-in').click();assert.equal(await el('layout-zoom-level').innerText(),'125%');
   const box=await el('layout-viewport').boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
   await page.keyboard.down('Control');await page.mouse.wheel(0,-200);await page.keyboard.up('Control');
   assert.ok(Number(await el('layout-zoom-level').getAttribute('data-zoom'))>1.25,'ctrl+wheel zooms in');
   await el('layout-canvas').focus();await page.keyboard.press('1');for(let i=0;i<3;i++)await el('layout-zoom-in').click();assert.equal(await el('layout-zoom-level').innerText(),'200%');
   assert.equal(await el('layout-canvas').getAttribute('width'),'1440');assert.equal(await el('layout-canvas').getAttribute('viewBox'),'0 0 720 400');
   await ctl('g1').scrollIntoViewIfNeeded();
   const ctm=await el('layout-canvas').evaluate(n=>{const m=n.getScreenCTM();return {a:m.a,d:m.d,e:m.e,f:m.f};});assert.ok(Math.abs(ctm.a-2)<.01,'canvas scale '+ctm.a);
   const scr=(x,y)=>[ctm.a*x+ctm.e,ctm.d*y+ctm.f];let [sx,sy]=scr(528,50);
   await page.mouse.move(sx,sy);await page.mouse.down();[sx,sy]=scr(528+40,50+64);await page.mouse.move(sx,sy,{steps:10});await page.mouse.up();
   assert.deepEqual(await at('g1'),[520,64]);
   // Middle-drag pans the artboard.
   const scroll0=await el('layout-viewport').evaluate(v=>v.scrollLeft);assert.ok(scroll0>0,'zoomed artboard scrolled to the control');
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down({button:'middle'});await page.mouse.move(box.x+box.width/2+120,box.y+box.height/2,{steps:6});await page.mouse.up({button:'middle'});
   assert.ok(await el('layout-viewport').evaluate(v=>v.scrollLeft)<scroll0,'middle-drag pans');
   await el('layout-zoom-fit').click();assert.equal(await el('layout-zoom-fit').getAttribute('aria-pressed'),'true');
   // Corner resize (layout v3): drag Gain's south-east handle; the right edge snaps to the grid and the
   // bottom edge to the 200 px smart guide (Tone/Cut tops), as one undoable step.
   await ctl('g1').click();const handle=page.locator('#layout-handles rect[data-handle="se"]');assert.equal(await handle.count(),1);
   const hs=await el('layout-canvas').evaluate(n=>n.getScreenCTM().a),hbox=await handle.boundingBox();
   let [hx,hy]=[hbox.x+hbox.width/2,hbox.y+hbox.height/2];await page.mouse.move(hx,hy);await page.mouse.down();
   await page.mouse.move(hx+48*hs,hy+40*hs,{steps:10});assert.equal(await page.locator('#layout-resize-preview').count(),1,'resize preview while dragging');
   assert.ok(await page.locator('#layout-overlay line[data-axis="y"]').count()>=1,'guide shown while resizing');await page.mouse.up();
   const boxSize=async m=>ctl(m).locator('rect[data-role="box"]').evaluate(r=>[Number(r.getAttribute('width'))+2,Number(r.getAttribute('height'))+2]);
   assert.deepEqual(await boxSize('g1'),[144,136]);assert.deepEqual(await at('g1'),[520,64]);await waitText('layout-status','Control resized to 144 × 136.');
   await undo();assert.deepEqual(await boxSize('g1'),[96,100],'resize is one undo step');await redo();assert.deepEqual(await boxSize('g1'),[144,136]);
   // Inspector W/H: exact size, per-type limits enforced.
   await ctl('hp1').click();assert.equal(await el('layout-w').getAttribute('readonly'),null);
   await el('layout-w').fill('30');await el('layout-h').fill('120');await el('layout-h').press('Enter');assert.deepEqual(await boxSize('hp1'),[30,120]);
   await ctl('hp1').click();await el('layout-h').fill('50');await el('layout-h').press('Enter');await waitText('layout-status','A slider must be 24–400 px wide and 64–800 px high.');assert.deepEqual(await boxSize('hp1'),[30,120]);
   // Send Cut to the back, hide Tone, then save: order, sizes and the hidden flag are saved in layout v3.
   await row('hp1').locator('.layer-name').click();await el('layout-layer-back').click();assert.deepEqual(await paintOrder(),['hp1','g1','lp1']);
   await row('lp1').locator('.layer-hide').click();
   await el('save').click();await waitText('status','Project saved.');
   const saved=JSON.parse(await fs.readFile(path.join(work,'layout.chipdip'),'utf8'));assert.equal(saved.layout.version,3);
   assert.deepEqual(saved.layout.controls.map(c=>[c.moduleId,c.x,c.y,c.w,c.h,!!c.hidden]),[['hp1',136,200,30,120,false],['g1',520,64,144,136,false],['lp1',16,200,96,100,true]]);
   assert.deepEqual(Object.keys(saved.layout).sort(),['accent','background','controls','height','version','width']);
   await el('layout-focus').click();assert.equal(await el('layout-focus').getAttribute('aria-pressed'),'false');
   // Export: the hidden control is skipped with a visible preflight warning; sizes reach the native layout.
   await el('export-identity').fill('com.chipdip.qa.v3');await el('export-format').selectOption('clap');await el('export-folder').fill('qa-v3-source');await el('export-source').click();
   await waitText('export-status','Source exported to');await waitText('export-status','Preflight warnings: Hidden control "Tone" (lp1.value) is not included in the exported interface.');
   const header=await fs.readFile(path.join(work,'qa-v3-source','generated_layout.hpp'),'utf8');assert.match(header,/,520,64,144,136,/);assert.match(header,/,136,200,30,120,/);
   assert.deepEqual(JSON.parse(await fs.readFile(path.join(work,'qa-v3-source','manifest.json'),'utf8')).preflightWarnings.length,1);
   await close();await launch();await el('open').click();await waitText('status','Project opened.');
   assert.deepEqual(await paintOrder(),['hp1','g1'],'layer order persists; Tone stays hidden');assert.deepEqual([await at('g1'),await at('hp1')],[[520,64],[136,200]]);
   assert.deepEqual([await boxSize('g1'),await boxSize('hp1')],[[144,136],[30,120]],'sizes persist');
   assert.equal(await page.locator('#layout-layers li.is-hidden').count(),1,'hidden flag persists');
  });

  await check('W04 proposal v2 preview, stale edit rejection and explicit apply',async()=>{
   const before=await el('name').inputValue();
   await el('proposal-example-v2').click();await waitText('proposal-status','Validate to review');
   await el('proposal-apply').click();await waitText('proposal-status','Full project replacement');
   assert.equal(await el('name').inputValue(),before);
   await el('name').fill('Edited during review');
   await el('proposal-apply').click();await waitText('proposal-status','Project changed');
   assert.equal(await el('name').inputValue(),'Edited during review');
   await el('proposal-apply').click();await waitText('proposal-status','Full project replacement');
   await el('proposal-apply').click();await waitText('proposal-status','Validated project applied');
   assert.equal(await el('name').inputValue(),'Example');
   assert.equal(await page.locator('#layout-layers li').count(),2);
  });

  await require('./graph-editor.cjs').graphScenario({page,app,work,snap,step:check});
  await check('No uncaught renderer errors',async()=>assert.deepEqual(pageErrors,[]));
 }catch(e){
  console.error('Desktop QA failure at '+phase+': '+String(e.message).slice(0,1500));
  if(page)try{console.error('Build snapshot:',await page.evaluate(()=>Object.fromEntries(['build-status','build-stages','build-log'].map(id=>[id,document.getElementById(id)?.textContent]))));}catch{}
  if(page)try{await snap('failure');}catch{}
  process.exitCode=1;
 }finally{
  try{await close();}catch(e){process.exitCode=1;console.error('Electron close failed: '+e.message);}
  await fs.writeFile(path.join(out,'report.json'),JSON.stringify({commit:process.env.GITHUB_SHA||null,
   platform:process.platform,dialogSelection:'stubbed in test driver only',results,pageErrors,
   passed:!process.exitCode},null,2));
  await fs.rm(work,{recursive:true,force:true});
 }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
