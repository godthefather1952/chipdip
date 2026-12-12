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
