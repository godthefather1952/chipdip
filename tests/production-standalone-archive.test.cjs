'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const {exportSource}=require('../packages/export-engine/standalone.cjs'),{normalize}=require('../packages/project-engine/module-registry.cjs');
const {verifyArtifact}=require('../qa/production/artifact-evidence.cjs');
const g=require('./fixtures/bc09/legacy-project.json'),repo=path.resolve(__dirname,'..');
const digest=b=>createHash('sha256').update(b).digest('hex');
test('R4.02 build owned unsigned headless standalone archive, verify bytes and relocate outside checkout',{timeout:300000},async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-r4-archive-'));
 const run=(cmd,args,cwd=root,timeout=120000)=>execFileSync(cmd,args,{cwd,encoding:'utf8',timeout,maxBuffer:2*1024*1024,windowsHide:true,stdio:['ignore','pipe','pipe']});
 try{
  const sha=run('git',['rev-parse','HEAD'],repo,10000).trim();assert.match(sha,/^[a-f0-9]{40}$/);
  const {layout,...base}=g.v1,p=normalize({...base,modules:[{...base.modules[0],value:-6}]});
  const src=path.join(root,'src'),build=path.join(root,'build'),stage=path.join(root,'stage'),relocated=path.join(root,'relocated'),cwd=path.join(root,'unrelated');
  await exportSource(p,g.identity,src);
  const configLog=run('cmake',['-S',src,'-B',build,'-DCHIPDIP_PHYSICAL_AUDIO=OFF','-DCMAKE_BUILD_TYPE=Release']);
  const buildLog=run('cmake',['--build',build,'--config','Release','--parallel','2']);
  const name='chipdip-standalone'+(process.platform==='win32'?'.exe':'');let exe=path.join(build,name);try{await fs.stat(exe);}catch{exe=path.join(build,'Release',name);}await fs.stat(exe);
  for(const dir of [stage,relocated,cwd])await fs.mkdir(dir);
  const bytes=await fs.readFile(exe),manifest=await fs.readFile(path.join(src,'manifest.json'));
  const record={schema:1,buildSha:sha,platform:process.platform,arch:process.arch,configuration:'Release',physicalAudio:false,signed:false,files:[{name,bytes:bytes.length,sha256:digest(bytes)},{name:'manifest.json',bytes:manifest.length,sha256:digest(manifest)}],configureLogSha256:digest(configLog),buildLogSha256:digest(buildLog),cmakeVersion:run('cmake',['--version'],root,10000).split(/\r?\n/)[0]};
  await fs.copyFile(exe,path.join(stage,name));if(process.platform!=='win32')await fs.chmod(path.join(stage,name),0o755);
  await fs.writeFile(path.join(stage,'manifest.json'),manifest);const evidence=Buffer.from(JSON.stringify(record,null,2)+'\n');await fs.writeFile(path.join(stage,'build-evidence.json'),evidence);
  const archive=path.join(root,'owned-unsigned-standalone.zip');run('cmake',['-E','tar','cf',archive,'--format=zip',name,'manifest.json','build-evidence.json'],stage);
  const archiveBytes=await fs.readFile(archive),expected={version:1,buildSha:sha,kind:'unsigned-native-archive',platform:process.platform,arch:process.arch,bytes:archiveBytes.length,sha256:digest(archiveBytes)};
  const verified=await verifyArtifact(sha,expected,archive);assert.equal(verified.bytesVerified,true);assert.equal(verified.signatureVerified,false);assert.equal(verified.releaseAllowed,false);
  const tampered=path.join(root,'tampered.zip'),bad=Buffer.from(archiveBytes);bad[Math.floor(bad.length/2)]^=1;await fs.writeFile(tampered,bad);await assert.rejects(verifyArtifact(sha,expected,tampered),/ARTIFACT_HASH_MISMATCH/);
  for(const dir of [src,build,stage])await fs.rm(dir,{recursive:true,force:true});
  run('cmake',['-E','tar','xf',archive],relocated);
  assert.deepEqual((await fs.readdir(relocated)).sort(),[name,'manifest.json','build-evidence.json'].sort());
  for(const f of record.files){const b=await fs.readFile(path.join(relocated,f.name));assert.equal(b.length,f.bytes);assert.equal(digest(b),f.sha256);}
  assert.deepEqual(await fs.readFile(path.join(relocated,'build-evidence.json')),evidence);
  const result=run(path.join(relocated,name),['--self-test'],cwd,10000),match=/Input RMS (-?[\d.]+) Output RMS (-?[\d.]+)/.exec(result);assert(match,result);const gain=Number(match[2])-Number(match[1]);assert(Math.abs(gain+6)<.002,result);
  console.log('R4_ARCHIVE '+JSON.stringify({archive:expected,record,buildEvidenceSha256:digest(evidence),measuredGainDb:gain,relocatedSelfTest:true,tamperRejected:true,retainedArtifact:false,signatureVerified:false,releaseAllowed:false}));
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
