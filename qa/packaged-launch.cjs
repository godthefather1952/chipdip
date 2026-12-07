'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const {_electron:electron}=require('playwright');
const root=path.resolve(__dirname,'..');
const {cancelVst3}=require('./packaged-cancel.cjs');
const project={version:1,name:'Packaged QA gain',toneHz:1000,inputDb:-18,modules:[{id:'gain',kind:'gain',value:-6}]};
async function find(dir){
 for(const e of await fs.readdir(dir,{withFileTypes:true})){
  if(!e.isDirectory())continue;
  const p=path.join(dir,e.name);
  if(process.platform==='darwin'&&e.name==='CHIPDIP.app')return {dir:p,exe:'Contents/MacOS/CHIPDIP'};
  if(process.platform!=='darwin'&&e.name.endsWith('unpacked')){
   for(const exe of process.platform==='win32'?['CHIPDIP.exe']:['chipdip','CHIPDIP'])try{await fs.access(path.join(p,exe));return {dir:p,exe};}catch{}
  }
  const result=await find(p);if(result)return result;
 }
}
async function run(){
 const work=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-packaged-'));
 const evidence=path.join(root,'qa-output','packaged-exports');
 const fixtures={layout:JSON.parse(await fs.readFile(path.join(root,'native/export/layout.json'),'utf8')),gain:JSON.parse(await fs.readFile(path.join(root,'native/export/project.json'),'utf8'))};
 await fs.mkdir(evidence,{recursive:true});
 let app,profile=false;const moved=[];
 try{
  const found=await find(path.join(root,'dist'));assert(found,'Packaged executable missing');
  const relocated=path.join(work,path.basename(found.dir));await fs.cp(found.dir,relocated,{recursive:true,verbatimSymlinks:true});
  const exe=path.join(relocated,found.exe),cwd=path.join(work,'unrelated'),user=path.join(work,'profile'),output=path.join(work,'exports');
  await Promise.all([cwd,user,output].map(p=>fs.mkdir(p)));
  // Hide checkout resources, restoring even on failure. Do not modify shipped code.
  for(const rel of ['native','build/native','packages','apps/desktop']){
   const source=path.join(root,rel),hidden=source+'.bc08-hidden';await fs.rename(source,hidden);moved.push([hidden,source]);
  }
  if(process.platform==='linux'){
   const restriction=await fs.readFile('/proc/sys/kernel/apparmor_restrict_unprivileged_userns','utf8').catch(()=>'0');
   if(restriction.trim()==='1'){
    assert(/^\/[A-Za-z0-9_./-]+$/.test(exe),'Invalid QA executable path');
    const policy='abi <abi/4.0>,\ninclude <tunables/global>\nprofile chipdip-packaged-qa "'+exe+'" flags=(unconfined) {\n userns,\n}\n';
    const r=spawnSync('sudo',['apparmor_parser','-r'],{input:policy,encoding:'utf8'});assert.equal(r.status,0,r.stderr);profile=true;
   }
  }
  const env={...process.env,XDG_CONFIG_HOME:user};delete env.ELECTRON_RUN_AS_NODE;delete env.NODE_PATH;
  app=await electron.launch({executablePath:exe,args:['--user-data-dir='+user],cwd,env,chromiumSandbox:true,timeout:60000});
  const page=await app.firstWindow({timeout:60000});await page.waitForLoadState('domcontentloaded');await page.locator('#layout-new').waitFor({state:'visible'});
  assert.equal(await page.title(),'CHIPDIP');assert.equal(await page.evaluate(()=>typeof window.require),'undefined');
  const info=await app.evaluate(({app,BrowserWindow})=>{const p=BrowserWindow.getAllWindows()[0].webContents.getLastWebPreferences();return {node:process.versions.node,builtin:typeof process.getBuiltinModule,packaged:app.isPackaged,resources:process.resourcesPath,cwd:process.cwd(),profile:app.getPath('userData'),prefs:{sandbox:p.sandbox,contextIsolation:p.contextIsolation,nodeIntegration:p.nodeIntegration}};});
  console.log('Packaged Electron Node '+info.node+'; getBuiltinModule='+info.builtin);
  assert.equal(info.builtin,'function','Packaged Electron lacks getBuiltinModule');
  assert.equal(info.packaged,true);assert.deepEqual(info.prefs,{sandbox:true,contextIsolation:true,nodeIntegration:false});
  assert.equal(await fs.realpath(info.cwd),await fs.realpath(cwd));
  assert.equal(await fs.realpath(info.profile),await fs.realpath(user));
  const resources=await fs.realpath(info.resources);assert(resources.startsWith(await fs.realpath(relocated)+path.sep));
  await app.evaluate(({app})=>{const req=process.getBuiltinModule('module').createRequire(process.getBuiltinModule('path').join(app.getAppPath(),'package.json'));req('./packages/build-engine/resources.cjs').verifyCompileResources();});
  await app.evaluate(({dialog},directory)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[directory]});},output);
  const render=await page.evaluate(p=>window.chipdip.render(p),project);assert.equal(render.bytes.length,384044);
  for(const format of ['clap','vst3']){
   const result=await page.evaluate(({p,format})=>window.chipdip.exportSource(p,format,'com.chipdip.qa.packaged',format),{p:project,format});
   assert.equal(result.format,format);const manifest=JSON.parse(await fs.readFile(path.join(output,format,'manifest.json'),'utf8'));assert.equal(manifest.format,format);
  }
  for(const format of ['clap','vst3','standalone',...(process.platform==='darwin'?['auv2']:[])]){
   const fixture=format==='vst3'?fixtures.gain:fixtures.layout,folder='compiled-'+format,identity='com.chipdip.export.'+(format==='vst3'?'gainchain':'layout');
   if(format==='vst3')await cancelVst3({app,page,fixture,identity,folder,output});
   const checked=await page.evaluate(async ({fixture,folder,format,identity})=>{
    const stages=[],off=window.chipdip.onBuildStage(s=>stages.push(s));
    try{return {result:await window.chipdip.startBuild(fixture,identity,folder,format,'ChDp','A001'),stages};}finally{off();}
   },{fixture,folder,format,identity});
   assert(checked.result.ok,JSON.stringify(checked.result));assert.deepEqual(checked.stages,['toolchain','source','configure','compile','validate','export']);
   const dest=path.join(output,folder);assert.equal(path.dirname(checked.result.artifact),dest);
   const manifest=JSON.parse(await fs.readFile(path.join(dest,'manifest.json'),'utf8'));
   assert.equal(manifest.format,format);assert.equal(manifest.identity,identity);
   await fs.cp(dest,path.join(evidence,format),{recursive:true,errorOnExist:true,force:false});
   console.log('PASS packaged compile '+format+' '+checked.result.artifact);
   if(format==='vst3')console.log('PASS immediate retry in same destination after real cancellation');
  }
  const child=app.process();await app.close();app=null;assert(child.exitCode!==null||child.signalCode!==null,'Packaged process did not exit');
  console.log('PASS relocated packaged launch, sandbox, integrity, native render, source export and shutdown');
 }finally{
  if(app)await app.close().catch(()=>{});
  if(profile)spawnSync('sudo',['apparmor_parser','-R'],{input:'profile chipdip-packaged-qa {}\n',encoding:'utf8'});
  for(const [hidden,source] of moved.reverse())await fs.rename(hidden,source);
  await fs.rm(work,{recursive:true,force:true});
 }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
