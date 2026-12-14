'use strict';
const {app,BrowserWindow,ipcMain,dialog,shell}=require('electron');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {execFile}=require('node:child_process'),{promisify}=require('node:util'),{randomUUID}=require('node:crypto');
const {validateProject:validate}=require('../../packages/project-engine/project-store.cjs');
const {createRecoveryStore,checkRevisionId}=require('../../packages/project-engine/project-recovery.cjs');
const {encodeDocument,decodeDocument}=require('../../packages/project-engine/graph-document.cjs');
const graphEdit=require('../../packages/project-engine/graph-edit.cjs');
let projectStore,projectFile=null,projectBusy=false;
async function exclusive(fn){if(projectBusy)throw Error('Project operation already running');projectBusy=true;try{return await fn();}finally{projectBusy=false;}}
const dspArgs=p=>p.version===2?['--v2-catalog-graphic',...p.modules.flatMap(m=>[m.kind,...['value','mix','gain','q','ratio','attack','release','makeup','range','frequency','feedback','damping',...[125,250,500,1000,2000,4000,8000].map(f=>'graphic_band_'+f)].map(k=>String(m.parameters[k]??({gain:0,q:Math.SQRT1_2,ratio:4,attack:10,release:100,makeup:0,range:80,frequency:6000,feedback:.25,damping:.35,...Object.fromEntries([125,250,500,1000,2000,4000,8000].map(f=>['graphic_band_'+f,0]))})[k]))])]:p.modules.flatMap(m=>[m.kind,String(m.value)]);const exec=promisify(execFile);
const {inspectPlugin}=require('../../packages/plugin-intelligence/inspect.cjs');
const {registry}=require('../../packages/plugin-intelligence/registry.cjs');
const {presetStore}=require('../../packages/preset-engine/presets.cjs');
const {parseProposal,proposalContract}=require('../../packages/ai-engine/proposal.cjs');
const templates=require('../../packages/template-engine/index.cjs');
const {checkOllamaReady}=require('../../packages/ai-engine/ollama.cjs');
const {plan,exportSource}=require('../../packages/export-engine/clap.cjs');
const {vstPlan,exportVst3}=require('../../packages/export-engine/vst3.cjs');
const {layoutPlan}=require('../../packages/export-engine/layout.cjs');
const {auditNativeLayout}=require('../../packages/export-engine/visual-parity.cjs');
const {measureVisualBlock}=require('../../packages/project-engine/visual-meter.cjs');
const {parsePcm}=require('./preview-ab.js');
const {makeLocalVision}=require('../../packages/ai-engine/local-vision.cjs');
let visionJob=null,fitBusy=false;
const {fitOwnedGainLowpass}=require('../../packages/plugin-intelligence/owned-chain-fit.cjs');
const {scoreOwnedComparison}=require('../../packages/plugin-intelligence/owned-comparison.cjs');
const {validateReviewedControls}=require('../../packages/project-engine/reviewed-controls.cjs');
const {constants}=require('node:fs');
async function readFitWav(file){
 if(typeof file!=='string'||!path.isAbsolute(file)||path.extname(file).toLowerCase()!=='.wav'||(process.platform==='win32'&&file.startsWith('\\\\')))throw Error('Choose a local WAV');
 const before=await fs.lstat(file,{bigint:true});
 if(!before.isFile()||before.isSymbolicLink()||before.size>1024n*1024n||before.size<44n)throw Error('Choose a regular WAV up to 1 MiB');
 const same=(a,b)=>a.dev===b.dev&&a.ino===b.ino&&a.size===b.size&&a.mtimeNs===b.mtimeNs&&a.ctimeNs===b.ctimeNs;
 const h=await fs.open(file,constants.O_RDONLY|(process.platform==='win32'?0:((constants.O_NOFOLLOW||0)|(constants.O_NONBLOCK||0))));
 try{const opened=await h.stat({bigint:true});if(!opened.isFile()||!same(before,opened))throw Error('WAV changed');
  const bytes=Buffer.alloc(Number(opened.size)+1);let n=0;while(n<bytes.length){const r=await h.read(bytes,n,bytes.length-n,n);if(!r.bytesRead)break;n+=r.bytesRead;}
  const after=await h.stat({bigint:true}),named=await fs.lstat(file,{bigint:true});if(!same(opened,after)||!same(after,named)||BigInt(n)!==opened.size)throw Error('WAV changed');
  const p=parsePcm(Uint8Array.from(bytes.subarray(0,n)),{expanded:true});
  if(p.channels!==1||p.frames<256||p.frames>16384||p.clipped)throw Error('Use unclipped mono WAV with 256–16384 frames');
  return {rate:p.rate,samples:Float64Array.from(p.planes[0])};
 }finally{await h.close();}
}
let window,latest=null,busy=false,pluginStore,pluginBusy=false,presets,aiBusy=false,exportBusy=false,sourceExplorer=null;
const {createSourceExplorer}=require('../../packages/code-studio/source-explorer.cjs');
const {createProviderRouter}=require('../../packages/ai-engine/provider-router.cjs');
const aiProviders=createProviderRouter();
const localAI=aiProviders.engine('ollama',1);
const localAdvancedAI=aiProviders.engine('ollama',2);
const {configureResources,nativeExecutable:nativeBin}=require('../../packages/build-engine/resources.cjs');
configureResources({packaged:app.isPackaged,resourcesPath:process.resourcesPath});
const library=()=>path.join(app.getPath('userData'),'intelligence-v1.json');
async function readLibrary(){try{const a=JSON.parse(await fs.readFile(library(),'utf8'));if(!Array.isArray(a))throw Error('Invalid library');return a;}catch(e){if(e.code==='ENOENT')return [];throw e;}}
async function writeLibrary(a){const file=library(),tmp=file+'.'+randomUUID()+'.tmp';try{await fs.writeFile(tmp,JSON.stringify(a,null,2),{mode:0o600});await fs.rename(tmp,file);}finally{await fs.rm(tmp,{force:true});}}
function handle(name,fn){ipcMain.handle(name,async(e,...args)=>{if(!window||e.sender!==window.webContents||e.senderFrame!==window.webContents.mainFrame)throw Error('Unauthorized sender');return fn(...args);});}
const {compileClap}=require('../../packages/build-engine/clap.cjs');
const {compileVst3}=require('../../packages/build-engine/vst3.cjs');
const {compileAuv2,compileStandalone}=require('../../packages/build-engine/native-formats.cjs');
const {auPlan}=require('../../packages/export-engine/auv2.cjs');
const builds={clap:compileClap,vst3:compileVst3,auv2:compileAuv2,standalone:compileStandalone};
let buildJob=null;const artifacts=new Map();
function setup(){
 handle('build:start',async(p,identity,folder,format='clap',manufacturer,subtype)=>{
  if(buildJob||exportBusy)throw Error('Export already running');
  p=validate(p);if(!Object.hasOwn(builds,format))throw Error('Invalid build format');
  if(format==='auv2'){if(process.platform!=='darwin')throw Error('AUv2 requires macOS');auPlan(p,identity,manufacturer,subtype);}else (format==='vst3'?vstPlan:plan)(p,identity);
  if(typeof folder!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(folder))throw Error('Invalid folder name');
  const controller=new AbortController(),owner=window;buildJob=controller;artifacts.delete(format);
  try{
   const selected=await dialog.showOpenDialog(owner,{title:'Choose native '+format+' export location',properties:['openDirectory','createDirectory']});
   if(selected.canceled||controller.signal.aborted)return {ok:false,reason:'cancelled'};
   const result=await builds[format](p,identity,path.join(selected.filePaths[0],folder),{manufacturer,subtype,signal:controller.signal,onProgress:stage=>{console.info('[native-build] stage:',stage);if(window===owner&&!owner.isDestroyed())owner.webContents.send('build:stage',stage);}});
   console.info('[native-build] result:',result.ok?'success':result.reason,'stage:',result.stage||'none');
   if(result.ok&&window===owner&&!owner.isDestroyed())artifacts.set(format,result.artifact);
   return result;
  }finally{buildJob=null;}
 });
 handle('build:cancel',()=>{buildJob?.abort();return !!buildJob;});
 handle('build:platform',()=>process.platform);
 handle('build:reveal',async(format='clap')=>{const artifact=artifacts.get(format);if(!artifact)throw Error('No successful artifact');await fs.stat(artifact);shell.showItemInFolder(artifact);});

 pluginStore=registry(path.join(app.getPath('userData'),'plugins-v1.json'));
 presets=presetStore(path.join(app.getPath('userData'),'presets-v1.json'));
 handle('preset:list',()=>presets.list());
 handle('preset:save',(name,project)=>presets.save(name,project));
 handle('preset:remove',id=>presets.remove(id));
 // W06 templates: fixed bundled catalog; instances get fresh IDs and pass the canonical validator.
 handle('template:list',()=>templates.list());
 handle('template:instantiate',id=>exclusive(()=>{
  if(typeof id!=='string')throw Error('Invalid template');
  const draft=validate(templates.instantiate(id,{nonce:randomUUID()}).project);
  // A new unsaved project must never restore over the previous file.
  projectFile=null;
  return draft;
 }));
 handle('proposal:parse',raw=>parseProposal(raw));
 const review=require('./proposal-review.cjs').createReview();
 handle('proposal:preview',review.preview);
 handle('proposal:apply',review.apply);
 handle('proposal:example-v2',review.example);
 handle('proposal:contract',()=>proposalContract());
 handle('ai:generate',async(description)=>{
  if(aiBusy)throw Error('AI generation already running');aiBusy=true;
  try{await checkOllamaReady();return await localAI.generateProject(description);}finally{aiBusy=false;}
 });
 handle('ai:generate-v2',async(description,current)=>{
  if(aiBusy)throw Error('AI generation already running');const base=validate(current);aiBusy=true;
  try{await checkOllamaReady();const result=await localAdvancedAI.generate(description,{base,includeDraft:true});return result.draft;}finally{aiBusy=false;}
 });
 const audioMax=64*1024*1024,audioExtensions=['wav','mp3','flac'];
 async function processAudio(p,dropped){
  p=validate(p);if(busy)throw Error('Audio processing already running');busy=true;let dir;
  try{
   let file=dropped;
   if(file===undefined){const selected=await dialog.showOpenDialog(window,{properties:['openFile'],filters:[{name:'Supported audio',extensions:audioExtensions}]});if(selected.canceled)return null;file=selected.filePaths[0];}
   if(typeof file!=='string'||!path.isAbsolute(file)||!audioExtensions.includes(path.extname(file).slice(1).toLowerCase()))throw Error('Choose a local WAV, MP3 or FLAC audio file.');
   const source=await fs.open(file,'r');let data;
   try{
    const stat=await source.stat();if(!stat.isFile()||stat.size<4||stat.size>audioMax)throw Error('Audio must be 64 MiB or less');
    data=Buffer.alloc(stat.size);let offset=0;
    while(offset<data.length){const r=await source.read(data,offset,data.length-offset,offset);if(!r.bytesRead)throw Error('File changed during read');offset+=r.bytesRead;}
    const extra=Buffer.alloc(1);if((await source.read(extra,0,1,offset)).bytesRead)throw Error('File changed during read');
   }finally{await source.close();}
   dir=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-wav-'));const original=path.join(dir,'source.audio'),input=path.join(dir,'input.wav'),output=path.join(dir,'output.wav');
   await fs.writeFile(original,data,{mode:0o600,flag:'wx'});data=null;
   const bin=nativeBin('chipdip-wav-process'),options={timeout:120000,maxBuffer:65536,windowsHide:true};
   try{await exec(bin,['--decode-import',original,input],options);}catch{throw Error('Audio import failed. Use supported mono/stereo WAV, MP3 or FLAC, up to 120 seconds and 64 MiB decoded, at 44.1/48/88.2/96/176.4/192 kHz.');}
   let result;try{result=await exec(bin,['--playground',input,output,...dspArgs(p)],options);}catch{throw Error('WAV processing failed. Check project parameters and sample rate.');}
   const metrics=JSON.parse(result.stdout);
   for(const f of [input,output]){const size=await fs.stat(f);if(size.size<44||size.size>audioMax)throw Error('Invalid processed WAV');}
   return {metrics,dry:Uint8Array.from(await fs.readFile(input)),wet:Uint8Array.from(await fs.readFile(output))};
  }finally{busy=false;if(dir)await fs.rm(dir,{recursive:true,force:true,maxRetries:10,retryDelay:200});}
 }
 handle('audio:processFile',p=>processAudio(p));
 handle('audio:dropFile',(p,file)=>processAudio(p,file));
 async function importPlugin(selected){
  if(pluginBusy)throw Error('Plugin inspection already running');pluginBusy=true;
  try{return await pluginStore.upsert(await inspectPlugin(selected));}finally{pluginBusy=false;}
 }
 handle('intelligence:fitAudio',async()=>{
  if(fitBusy)throw Error('Fit already running');fitBusy=true;const owner=window;
  try{
   const consent=await dialog.showMessageBox(owner,{type:'question',buttons:['Cancel','Choose four WAV files'],defaultId:0,cancelId:0,title:'Local reference fitting',message:'Use authorized, aligned reference audio?',detail:'Select separate training dry/wet and held-out dry/wet clips. Files must be short mono WAVs, matching sample rate and pair length, unclipped, aligned and generated from the same reset processing chain. Local gain/low-pass fitting only; no third-party binary is loaded.'});
   if(consent.response!==1)return null;
   const samples=[];for(const title of ['Training dry input','Training processed reference','Held-out dry input','Held-out processed reference']){
    if(window!==owner||owner.isDestroyed())return null;
    const r=await dialog.showOpenDialog(owner,{title,properties:['openFile'],filters:[{name:'WAV',extensions:['wav']}]});
    if(r.canceled)return null;samples.push(await readFitWav(r.filePaths[0]));
   }
   if(samples.some(x=>x.rate!==samples[0].rate))throw Error('All four WAVs must share a sample rate');
   const [a,b,c,d]=samples.map(x=>x.samples),sampleRate=samples[0].rate;
   const result=fitOwnedGainLowpass({training:{input:a,reference:b},heldOut:{input:c,reference:d},sampleRate});
   const lp=result.project.modules.find(m=>m.kind==='lowpass'),g=result.project.modules.find(m=>m.kind==='gain');
   const alpha=lp?-Math.expm1(-2*Math.PI*lp.parameters.value/sampleRate):1,gain=10**(g.parameters.value/20);let state=0;
   const candidate=Float64Array.from(c,x=>{state+=alpha*(x-state);return state*gain;});
   return {...result,comparison:scoreOwnedComparison({dry:c,reference:d,candidate}),source:'authorized aligned WAV pairs; offline model prediction only'};
  }finally{fitBusy=false;}
 });
 handle('designer:reviewedControls',(p,draft,bindings)=>validateReviewedControls(validate(p),draft,bindings));
 handle('intelligence:hostingStatus',()=>({externalExecution:false,reason:'HOST_005_SEC_009_BLOCKED',mode:'metadata-only',limitations:['External binary execution disabled until platform containment and authorization are verified.']}));
 handle('designer:auditNative',(p,format)=>{
  if(!['clap','vst3'].includes(format))throw Error('Unsupported audit format');
  p=validate(p);const planned=(format==='clap'?plan:vstPlan)(p,'com.chipdip.layout.audit');
  return auditNativeLayout(planned.project,planned.params);
 });
 handle('designer:visionDraft',async(p,model)=>{
  p=validate(p);if(visionJob)throw Error('Vision request already running');
  if(typeof model!=='string'||!/^[A-Za-z0-9_.:-]{1,100}$/.test(model)||/cloud/i.test(model))throw Error('Choose a locally installed vision model');
  const controller=new AbortController(),owner=window;visionJob=controller;
  try{
   const consent=await dialog.showMessageBox(owner,{type:'question',buttons:['Cancel','Choose authorized PNG'],defaultId:0,cancelId:0,title:'Local visual reference',message:'Use an authorized reference image?',detail:'The image is sent only to your configured loopback Ollama server. Use an offline local vision model and verify that your server does not forward requests. The result is a review-only draft; no project is changed.'});
   if(consent.response!==1||controller.signal.aborted)return null;
   const selected=await dialog.showOpenDialog(owner,{properties:['openFile'],filters:[{name:'PNG image (up to 1 MiB)',extensions:['png']}]});
   if(selected.canceled||controller.signal.aborted)return null;
   const file=selected.filePaths[0],s=await fs.lstat(file);if(s.isSymbolicLink()||!s.isFile()||s.size<45||s.size>1024*1024)throw Error('Choose a regular PNG up to 1 MiB');
   if(process.platform==='win32'&&file.startsWith('\\\\'))throw Error('Network paths are not supported');
   const source=await fs.open(file,'r');let png;
   try{const stat=await source.stat();if(!stat.isFile()||stat.size!==s.size)throw Error('Image changed');png=Buffer.alloc(stat.size+1);let offset=0;while(offset<png.length){const r=await source.read(png,offset,png.length-offset,offset);if(!r.bytesRead)break;offset+=r.bytesRead;}if(offset!==stat.size)throw Error('Image changed');png=png.subarray(0,offset);}finally{await source.close();}
   const v=makeLocalVision({model});return await v.propose({authorized:true,png,width:p.layout?.width||640,height:p.layout?.height||360,modules:p.modules,signal:controller.signal});
  }finally{visionJob=null;}
 });
 handle('designer:cancelVision',()=>{visionJob?.abort();return !!visionJob;});
 handle('plugin:list',()=>pluginStore.list());
 handle('plugin:remove',id=>pluginStore.remove(id));
 handle('plugin:choose',async mode=>{
  if(!['file','bundle'].includes(mode))throw Error('Invalid selection mode');
  const options={properties:[mode==='bundle'?'openDirectory':'openFile'],title:'Select an authorized reference plugin'};
  if(mode==='file')options.filters=[{name:'Audio plugins',extensions:['vst3','clap','component']}];
  const result=await dialog.showOpenDialog(window,options);
  return result.canceled?null:importPlugin(result.filePaths[0]);
 });
 handle('plugin:drop',importPlugin);
 // Project paths come only from native dialogs and stay in the main process.
 // Recovery IPC takes no path: only a restore-point ID for the current project.
 projectStore=createRecoveryStore({root:path.join(app.getPath('userData'),'recovery-v1')});
 handle('project:save',(p,session)=>{p=encodeDocument(validate(p),session);return exclusive(async()=>{const r=await dialog.showSaveDialog(window,{defaultPath:'project.chipdip',filters:[{name:'CHIPDIP project',extensions:['chipdip']}]});if(r.canceled)return false;await projectStore.saveProject(r.filePath,p);projectFile=r.filePath;return true;});});
 handle('project:open',()=>exclusive(async()=>{const r=await dialog.showOpenDialog(window,{properties:['openFile'],filters:[{name:'CHIPDIP project',extensions:['chipdip']}]});if(r.canceled)return null;projectFile=r.filePaths[0];const result=await projectStore.openProject(projectFile);if(result.status!=='ok')return result;return {...result,...decodeDocument(result.project)};}));
 handle('project:revisions',async()=>projectFile?projectStore.listRevisions(projectFile):[]);
 handle('project:restore',id=>{checkRevisionId(id);if(!projectFile)throw Error('Open a project first');return exclusive(async()=>{const doc=await projectStore.restoreRevision(projectFile,id);return doc.schema==='chipdip.graph-project.v1'?decodeDocument(doc):doc;});});
 handle('graph:session',(p,channels)=>graphEdit.createSession(validate(p),channels));
 handle('graph:apply',(p,session,ops)=>graphEdit.applyTransaction(validate(p),session,ops));
 handle('graph:refresh',(p,session)=>graphEdit.refresh(validate(p),session));
 handle('plugin:exportSource',async(p,format,identity,folderName)=>{
  if(exportBusy||buildJob)throw Error('Export already running');
  p=validate(p);
  if(format!=='clap'&&format!=='vst3')throw Error('Select CLAP or VST3');
  if(typeof folderName!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(folderName))throw Error('Folder name must use 1–48 letters, numbers, _ or -');
  // Reject invalid identity, unsupported DSP/layout and collisions before opening a dialog.
  const warnings=layoutPlan((format==='clap'?plan:vstPlan)(p,identity)).warnings;
  exportBusy=true;
  try{
   const selected=await dialog.showOpenDialog(window,{title:'Choose a folder for generated plugin source',properties:['openDirectory','createDirectory']});
   if(selected.canceled)return null;
   const destination=path.join(selected.filePaths[0],folderName);
   try{await (format==='clap'?exportSource:exportVst3)(p,identity,destination);}catch(e){if(e.code==='EEXIST')throw Error('That source folder already exists. Choose a new folder name.');throw e;}
   sourceExplorer=null;
   let sourceViewError;try{sourceExplorer=await createSourceExplorer(destination);}catch(e){sourceViewError=String(e.message||e).slice(0,200);}
   return {format,folderName,destination,warnings,sourceViewError};
  }finally{exportBusy=false;}
 });
 handle('source:list',async()=>{const e=sourceExplorer;if(!e)throw Error('Generate plugin source first.');const result=await e.list();if(e!==sourceExplorer)throw Error('Source export changed');return result;});
 handle('source:read',async(name)=>{const e=sourceExplorer;if(!e)throw Error('Generate plugin source first.');const result=await e.read(name);if(e!==sourceExplorer)throw Error('Source export changed');return result;});
 handle('audio:render',async(p)=>{
  p=validate(p);if(busy)throw Error('Render already running');busy=true;latest=null;let dir;
  try{dir=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-'));const wav=path.join(dir,'tone.wav');
   const bin=nativeBin('chipdip-render');
   const {stdout}=await exec(bin,[wav,String(p.toneHz),String(p.inputDb),...dspArgs(p)],{timeout:10000,maxBuffer:65536,windowsHide:true});
   const metrics=JSON.parse(stdout);const data=await fs.readFile(wav);if(data.length!==384044)throw Error('Unexpected WAV size');
   latest={id:randomUUID(),date:new Date().toISOString(),source:'builtin-tone-measurement',project:p,metrics};
   const pcm=parsePcm(Uint8Array.from(data),{expanded:true});
   const meter=measureVisualBlock(pcm.planes.map(ch=>Float64Array.from(ch.subarray(0,4096))),pcm.rate);
   return {metrics,bytes:Uint8Array.from(data),meter};
  }finally{busy=false;if(dir)await fs.rm(dir,{recursive:true,force:true,maxRetries:10,retryDelay:200});}
 });
 handle('library:list',readLibrary);
 handle('library:save',async()=>{if(busy||!latest)throw Error('Render a tone first');busy=true;try{const records=await readLibrary();if(!records.some(r=>r.id===latest.id)){records.unshift(latest);await writeLibrary(records.slice(0,500));}return records.slice(0,500);}finally{busy=false;}});
}
function create(){window=new BrowserWindow({width:1200,height:820,minWidth:760,minHeight:600,backgroundColor:'#141416',webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true}});window.webContents.setWindowOpenHandler(()=>({action:'deny'}));window.webContents.on('will-navigate',e=>e.preventDefault());window.on('closed',()=>{buildJob?.abort();visionJob?.abort();artifacts.clear();sourceExplorer=null;window=null;});window.loadFile(path.join(__dirname,'index.html'));}
app.whenReady().then(()=>{setup();create();app.on('activate',()=>{if(!window)create();});});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
