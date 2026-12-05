const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {inspectPlugin,MAX_METADATA}=require('../packages/plugin-intelligence/inspect.cjs');
const {registry}=require('../packages/plugin-intelligence/registry.cjs');
async function fixture(fn){const dir=await fs.mkdtemp(path.join(os.tmpdir(),'chipdip-plugins-'));try{await fn(dir);}finally{await fs.rm(dir,{recursive:true,force:true});}}
async function bundle(dir){const root=path.join(dir,'Example.vst3'),resources=path.join(root,'Contents','Resources');await fs.mkdir(resources,{recursive:true});return {root,resources};}
test('VST3 JSON5 declared metadata without execution',()=>fixture(async dir=>{
 const {root,resources}=await bundle(dir);await fs.writeFile(path.join(resources,'moduleinfo.json'),"{ // declaration\n Name:'Example', Version:'1.2', 'Factory Info':{Vendor:'Independent'}, Classes:[{CID:'test',Name:'Effect',Category:'Audio Module Class','Sub Categories':['Fx']},], }");
 const r=await inspectPlugin(root);assert.equal(r.format,'VST3');assert.equal(r.name,'Example');assert.equal(r.vendor,'Independent');assert.equal(r.version,'1.2');assert.equal(r.classes[0].name,'Effect');assert.equal(r.metadataStatus,'declared');assert.equal(r.execution,'not-loaded');
}));
test('missing or malformed metadata does not imply compatibility',()=>fixture(async dir=>{
 const {root,resources}=await bundle(dir);assert.equal((await inspectPlugin(root)).metadataStatus,'unavailable');
 await fs.writeFile(path.join(resources,'moduleinfo.json'),'not json');assert.equal((await inspectPlugin(root)).metadataStatus,'unreadable');
 await fs.writeFile(path.join(resources,'moduleinfo.json'),Buffer.alloc(MAX_METADATA+1));assert.equal((await inspectPlugin(root)).metadataStatus,'unreadable');
}));
test('binary formats are registered but never executed; unknown extensions rejected',()=>fixture(async dir=>{
 for(const [ext,fmt] of [['.clap','CLAP'],['.component','AUv2'],['.vst3','VST3']]){
  const p=path.join(dir,'test'+ext);await fs.writeFile(p,'not native code');const r=await inspectPlugin(p);assert.equal(r.format,fmt);assert.equal(r.execution,'not-loaded');assert.equal(r.metadataStatus,'unavailable');
 }
 await assert.rejects(inspectPlugin(path.join(dir,'bad.exe')),/Supported extensions/);
 await assert.rejects(inspectPlugin('relative.vst3'),/local plugin/);
}));
test('metadata symlinks are rejected', {skip:process.platform==='win32'},()=>fixture(async dir=>{
 const {root,resources}=await bundle(dir),outside=path.join(dir,'private.json');await fs.writeFile(outside,'{Name:"Outside"}');await fs.symlink(outside,path.join(resources,'moduleinfo.json'));const r=await inspectPlugin(root);assert.equal(r.metadataStatus,'unreadable');assert.notEqual(r.name,'Outside');
}));
test('registry persists, deduplicates, strips private path, and supports removal',()=>fixture(async dir=>{
 const p=path.join(dir,'test.clap');await fs.writeFile(p,'data');const r=await inspectPlugin(p),file=path.join(dir,'registry.json'),store=registry(file);
 await Promise.all([store.upsert(r),store.upsert(r)]);const rows=await registry(file).list();assert.equal(rows.length,1);assert.equal(rows[0].id,r.id);assert.equal(rows[0].path,undefined);assert.equal((await store.remove(r.id)).length,0);assert.deepEqual(await registry(file).list(),[]);
}));
