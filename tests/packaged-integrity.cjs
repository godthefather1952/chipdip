'use strict';
// Generate real ASAR fixtures in ordinary Node; verify in Electron child processes.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createRequire}=require('node:module'),{pathToFileURL}=require('node:url'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const inventory=require('../packages/build-engine/resource-inventory.json');
const {digest,helperNames}=require('../packages/build-engine/resource-integrity.cjs');
const project={version:1,name:'Trusted QA gain',toneHz:1000,inputDb:-18,modules:[{id:'gain',kind:'gain',value:-3}]};
async function child(resources,output){
 assert(process.versions.electron,'Integrity child must use Electron ASAR-aware fs');
 const {configureResources}=require('../packages/build-engine/resources.cjs');
 configureResources({packaged:true,resourcesPath:resources});
 if(output==='--baseline'){require('../packages/build-engine/resources.cjs').verifyCompileResources();console.log('PASS valid ASAR baseline');return;}
 const formats=[['clap',require('../packages/build-engine/clap.cjs').compileClap],['vst3',require('../packages/build-engine/vst3.cjs').compileVst3],['standalone',require('../packages/build-engine/native-formats.cjs').compileStandalone]];
 if(process.platform==='darwin')formats.push(['auv2',require('../packages/build-engine/native-formats.cjs').compileAuv2]);
 for(const [format,compile] of formats){
  const dest=path.join(output,format),stages=[];
  const result=await compile(project,'com.chipdip.qa.integrity',dest,{manufacturer:'Chdp',subtype:'Gain',onProgress:s=>stages.push(s)});
  assert.equal(result.ok,false);assert.equal(result.reason,'resource-integrity-failed',JSON.stringify(result));
  assert.equal(result.stage,'resources');assert.deepEqual(stages,[],'Toolchain or build reached');assert(!fs.existsSync(dest),'Partial output left: '+format);
 }
 console.log('PASS child checked '+formats.length+' compile entry points');
}
async function parent(){
 assert(!process.versions.electron,'ASAR fixture creation must use ordinary Node');
 // Use the already-built executable; never trigger the npm Electron lazy downloader.
 function findExecutable(dir){
  for(const e of fs.readdirSync(dir,{withFileTypes:true})){
   if(!e.isDirectory())continue;
   const p=path.join(dir,e.name);
   const candidates=process.platform==='darwin'&&e.name==='CHIPDIP.app'?['Contents/MacOS/CHIPDIP']:e.name.endsWith('unpacked')?(process.platform==='win32'?['CHIPDIP.exe']:['chipdip','CHIPDIP']):[];
   for(const name of candidates){const exe=path.join(p,name);if(fs.existsSync(exe))return exe;}
   const found=findExecutable(p);if(found)return found;
  }
 }
 const executable=findExecutable(path.join(root,'dist'));
 assert(executable,'Packaged Electron executable not found');
 console.log('Integrity test executable: '+executable);
 const probe=spawnSync(executable,['-e','console.log(JSON.stringify({electron:process.versions.electron,node:process.versions.node,asar:typeof require("original-fs").readFileSync}))'],{env:{...process.env,ELECTRON_RUN_AS_NODE:'1'},encoding:'utf8',timeout:30000,windowsHide:true});
 assert.equal(probe.status,0,probe.stdout+' '+probe.stderr+' '+probe.error);
 const runtime=JSON.parse(probe.stdout.trim());assert(runtime.electron);assert.equal(runtime.asar,'function');console.log('Integrity Electron runtime: '+JSON.stringify(runtime));
 const builderRequire=createRequire(require.resolve('app-builder-lib'));
 const mod=await import(pathToFileURL(builderRequire.resolve('@electron/asar')).href);
 const createPackageFromFiles=mod.createPackageFromFiles||mod.default?.createPackageFromFiles;
 assert.equal(typeof createPackageFromFiles,'function');
 async function createPackage(src,dest){
  const files=[];
  function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const p=path.join(dir,e.name);files.push(p);if(e.isDirectory())walk(p);}}
  walk(src);
  console.log('Creating ASAR fixture: '+dest+' ('+files.length+' entries)');
  await createPackageFromFiles(src,dest,files);
  assert(fs.statSync(dest).size>0,'Empty ASAR fixture');
 }
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'chipdip integrity '));
 try{
  for(const kind of ['template','sdk','helper','manifest'])for(const action of ['modify','remove']){
   const dir=path.join(temp,kind+'-'+action),src=path.join(dir,'src'),res=path.join(dir,'resources'),native=path.join(res,'native'),out=path.join(dir,'out');
   fs.mkdirSync(src,{recursive:true});fs.mkdirSync(native,{recursive:true});fs.mkdirSync(out);
   const hashes={};
   for(const rel of inventory.archive){const dest=path.join(src,rel);fs.mkdirSync(path.dirname(dest),{recursive:true});const bytes=fs.readFileSync(path.join(root,rel));fs.writeFileSync(dest,bytes);hashes['archive/'+rel]=digest(bytes);}
   for(const name of helperNames(process.platform)){const file=name+(process.platform==='win32'?'.exe':'');const bytes=fs.readFileSync(path.join(root,'build/native/bin',file));fs.writeFileSync(path.join(native,file),bytes,{mode:0o700});hashes['native/'+name]=digest(bytes);}
   const manifest=path.join(src,'trusted-resources.json');
   fs.writeFileSync(manifest,JSON.stringify({schema:1,platform:process.platform,hashes}));
   if(kind==='template'&&action==='modify'){
    await createPackage(src,path.join(res,'app.asar'));
    const baseline=spawnSync(executable,[__filename,'--child',res,'--baseline'],{env:{...process.env,ELECTRON_RUN_AS_NODE:'1'},cwd:dir,encoding:'utf8',timeout:120000});
    assert.equal(baseline.status,0,baseline.stdout+' '+baseline.stderr+' '+baseline.error);assert.match(baseline.stdout,/PASS valid ASAR baseline/);console.log('PASS valid ASAR baseline');
    fs.unlinkSync(path.join(res,'app.asar'));
   }
   const target={template:path.join(src,'native/export/clap_plugin.cpp'),sdk:path.join(src,'packages/build-engine/trusted-sdk/vst3.json'),helper:path.join(native,'chipdip-sdk-lock'+(process.platform==='win32'?'.exe':'')),manifest}[kind];
   if(action==='remove')fs.unlinkSync(target);else fs.appendFileSync(target,'\nCORRUPTED');
   await createPackage(src,path.join(res,'app.asar'));
   const result=spawnSync(executable,[__filename,'--child',res,out],{env:{...process.env,ELECTRON_RUN_AS_NODE:'1'},cwd:dir,encoding:'utf8',timeout:120000});
   assert.equal(result.status,0,kind+'/'+action+' '+result.stdout+' '+result.stderr+' '+result.error);
   assert.match(result.stdout,new RegExp('PASS child checked '+(process.platform==='darwin'?4:3)+' compile entry points'));
   assert.deepEqual(fs.readdirSync(out),[]);
   console.log('PASS '+kind+'/'+action+' all supported compile entry points');
  }
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
// An unresolved asynchronous operation must never cause a silent success.
const watchdog=setTimeout(()=>{console.error('Integrity fixture runner exceeded deadline');process.exit(1);},240000);
(process.argv[2]==='--child'?child(process.argv[3],process.argv[4]):parent()).then(()=>{clearTimeout(watchdog);},e=>{clearTimeout(watchdog);console.error(e);process.exitCode=1;});
