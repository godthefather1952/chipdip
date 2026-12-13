'use strict';
// Test-only Electron driver for W07 project recovery (PROJECT-004/008).
// No test hook ships in the application: only native OS dialog selections are
// substituted; the real main-process IPC, project store and file IO run.
// Flow: create -> save twice -> quit -> corrupt file -> relaunch -> open ->
// recovery chooser -> restore last valid revision with identical IDs; then an
// interrupted save (file older than newest restore point) -> relaunch -> restore.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const { _electron:electron }=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'qa-output');
const results=[];let app,page,work,file,phase='startup';const pageErrors=[];
async function check(name,fn){phase=name;const t=Date.now();try{await fn();results.push({name,status:'passed',ms:Date.now()-t});console.log('PASS '+name);}catch(e){results.push({name,status:'failed',ms:Date.now()-t,error:String(e.message).slice(0,1500)});throw e;}}
const el=id=>page.locator('#'+id);
async function waitText(id,text){await page.waitForFunction(({id,text})=>document.getElementById(id)?.textContent.includes(text),{id,text},{timeout:15000});}
async function snap(name){await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});}
async function launch(){
 app=await electron.launch({executablePath:require('electron'),args:['--user-data-dir='+path.join(work,'config'),path.join(root,'apps','desktop','main.cjs')],cwd:root,chromiumSandbox:true,timeout:30000,
  env:{...process.env,XDG_CONFIG_HOME:path.join(work,'config')}});
 page=await app.firstWindow({timeout:30000});page.setDefaultTimeout(10000);
 page.on('pageerror',e=>pageErrors.push(String(e.message).slice(0,500)));
 await page.waitForLoadState('domcontentloaded');await el('open').waitFor({state:'visible'});
 const prefs=await app.evaluate(({BrowserWindow})=>{const p=BrowserWindow.getAllWindows()[0].webContents.getLastWebPreferences();return {sandbox:p.sandbox,contextIsolation:p.contextIsolation,nodeIntegration:p.nodeIntegration};});
 assert.deepEqual(prefs,{sandbox:true,contextIsolation:true,nodeIntegration:false});
 const dataPath=await app.evaluate(({app})=>app.getPath('userData'));
 await fs.mkdir(dataPath,{recursive:true});assert.ok((await fs.realpath(dataPath)).startsWith(await fs.realpath(work)+path.sep),'QA profile must be isolated');
 await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});dialog.showOpenDialog=async()=>({canceled:false,filePaths:[file]});},file);
 return dataPath;
}
async function close(){if(app){await app.close();app=null;page=null;}}
const ids=p=>({modules:p.modules.map(m=>m.id),kinds:p.modules.map(m=>m.kind)});
async function recoveryFiles(dataPath){
 const rootDir=path.join(dataPath,'recovery-v1'),[key]=await fs.readdir(rootDir);
 return (await fs.readdir(path.join(rootDir,key))).map(n=>path.join(rootDir,key,n));
}
async function run(){
 await fs.mkdir(out,{recursive:true});work=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-recovery-qa-'));file=path.join(work,'recovery.chipdip');
 let dataPath,good,older;
 try{
  await check('Launch real Electron application with isolated profile',async()=>{dataPath=await launch();});
  await check('Create project with a generated module ID and save twice',async()=>{
   await el('kind').selectOption('lowpass');await el('add').click();
   await el('name').fill('Recovery QA one');await el('save').click();await waitText('status','Project saved.');
   older=JSON.parse(await fs.readFile(file,'utf8'));
   await page.evaluate(()=>{document.getElementById('status').textContent='';});
   await el('name').fill('Recovery QA two');await el('save').click();await waitText('status','Project saved.');
   good=JSON.parse(await fs.readFile(file,'utf8'));
   assert.equal(good.name,'Recovery QA two');assert.equal(good.modules.length,2);
   assert.match(good.modules[1].id,/^[0-9a-f-]{36}$/,'renderer-generated UUID module ID');
   assert.deepEqual(ids(older),ids(good));
   assert.equal((await recoveryFiles(dataPath)).filter(f=>f.endsWith('.chipdip')).length,2);
  });
  let damaged;
  await check('Quit, corrupt the saved file (truncated) and relaunch',async()=>{
   await close();const bytes=await fs.readFile(file);damaged=bytes.subarray(0,Math.floor(bytes.length/2));await fs.writeFile(file,damaged);
   await launch();
  });
  await check('Open damaged project shows recovery chooser without modifying the file',async()=>{
   await el('open').click();await waitText('status','Recovery is available');
   assert.equal(await el('recovery').isVisible(),true);
   const names=await el('recovery-list').locator('strong').allTextContents();
   assert.deepEqual(names,['Recovery QA two','Recovery QA one']);
   assert.deepEqual(await fs.readFile(file),damaged);
   await el('revision-compare-run').click();await waitText('revision-compare-result','"name"');
   const diff=JSON.parse(await el('revision-compare-result').textContent());assert.deepEqual(diff.fields,['name']);assert.deepEqual(diff.modules.changed,[]);assert.deepEqual(await fs.readFile(file),damaged);
   await snap('recovery-01-chooser');
  });
  await check('Restore last valid revision with identical IDs and quarantined damaged bytes',async()=>{
   await el('recovery-list').locator('button').first().click();await waitText('status','Restored revision');
   assert.equal(await el('recovery').isVisible(),false);assert.equal(await el('name').inputValue(),'Recovery QA two');
   const restored=JSON.parse(await fs.readFile(file,'utf8'));assert.deepEqual(restored,good);assert.deepEqual(ids(restored),ids(good));
   const q=(await recoveryFiles(dataPath)).filter(f=>/corrupt-\d{15}\.bin$/.test(f));assert.equal(q.length,1);assert.deepEqual(await fs.readFile(q[0]),damaged);
   await snap('recovery-02-restored');
  });
  await check('Interrupted save: older file on disk, newer restore point offered after relaunch',async()=>{
   await close();
   // Simulate a crash after the restore point was recorded but before the
   // atomic rename: an older valid file with an older timestamp, plus an
   // orphaned partial temp file in the project folder.
   await fs.writeFile(file,JSON.stringify(older,null,2));const past=new Date(Date.now()-3600000);await fs.utimes(file,past,past);
   const orphan=path.join(work,'.chipdip-00000000-0000-4000-8000-000000000000.tmp');await fs.writeFile(orphan,'{"partial":');
   await launch();await el('open').click();await waitText('status','Project opened.');
   assert.equal(await el('name').inputValue(),'Recovery QA one');assert.equal(await el('recovery').isVisible(),true);
   assert.match(await el('recovery-message').textContent(),/interrupted save/);
   await el('recovery-list').locator('button').first().click();await waitText('status','Restored revision');
   const restored=JSON.parse(await fs.readFile(file,'utf8'));assert.deepEqual(restored,good);
   assert.equal(await fs.readFile(orphan,'utf8'),'{"partial":','orphan temp is never treated as the project or deleted');
  });
  await check('Restore points list is bounded and newest first after relaunch',async()=>{
   await close();await launch();await el('open').click();await waitText('status','Project opened.');
   await el('revisions').click();await page.waitForFunction(()=>!document.getElementById('recovery').hidden);
   const names=await el('recovery-list').locator('strong').allTextContents();
   assert.ok(names.length>=2&&names.length<=10,'bounded list: '+names.length);assert.equal(names[0],'Recovery QA two');
  });
  await check('No uncaught renderer errors',async()=>assert.deepEqual(pageErrors,[]));
 }catch(e){
  console.error('Recovery QA failure at '+phase+': '+String(e.message).slice(0,1500));
  if(page)try{await snap('recovery-failure');}catch{}
  process.exitCode=1;
 }finally{
  try{await close();}catch(e){process.exitCode=1;console.error('Electron close failed: '+e.message);}
  await fs.writeFile(path.join(out,'recovery-report.json'),JSON.stringify({commit:process.env.GITHUB_SHA||null,platform:process.platform,dialogSelection:'stubbed in test driver only',results,pageErrors,passed:!process.exitCode},null,2));
  await fs.rm(work,{recursive:true,force:true});
 }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
