'use strict';
// AUv2 source wraps the same validated VST3 processor; building is macOS only.
const fs=require('node:fs/promises'),path=require('node:path');
const {vstPlan,exportVst3}=require('./vst3.cjs');
const ROOT=path.resolve(__dirname,'../..');
const sdk='bd98b31feff57a15989fcfab4cd86dc63382b1ac';
const xml=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function auPlan(project,identity,manufacturer,subtype){
 const p=vstPlan(project,identity);
 if(typeof manufacturer!=='string'||!/^[A-Za-z0-9]{4}$/.test(manufacturer)||
    typeof subtype!=='string'||!/^[A-Za-z0-9]{4}$/.test(subtype))
  throw Error('Supply explicit four-character AU manufacturer and subtype codes');
 return {...p,manufacturer,subtype};
}
function infoPlist(p){
 const fields=[['CFBundleIdentifier',p.identity+'.auv2'],['CFBundleName',p.project.name],
  ['CFBundleExecutable','chipdip-generated-auv2'],['CFBundlePackageType','BNDL']];
 const entries=fields.map(([key,value])=>`<key>${key}</key><string>${xml(value)}</string>`).join('\n');
 return `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict>\n${entries}\n<key>CFBundleVersion</key><string>1</string>\n<key>AudioComponents</key><array><dict>\n<key>factoryFunction</key><string>AUWrapperFactory</string>\n<key>name</key><string>CHIPDIP: ${xml(p.project.name)}</string>\n<key>description</key><string>${xml(p.project.name)}</string>\n<key>manufacturer</key><string>${p.manufacturer}</string>\n<key>subtype</key><string>${p.subtype}</string>\n<key>type</key><string>aufx</string>\n<key>version</key><integer>1</integer>\n</dict></array>\n<key>AudioUnit SupportedNumChannels</key><array><dict><key>Inputs</key><string>2</string><key>Outputs</key><string>2</string></dict></array>\n</dict></plist>\n`;
}
async function exportAuv2(project,identity,manufacturer,subtype,out){
 const p=auPlan(project,identity,manufacturer,subtype),folder=path.resolve(out);
 await exportVst3(project,identity,folder);
 try{
  await fs.copyFile(path.join(ROOT,'native/export/auv2/Bundle.cmake'),path.join(folder,'auv2.cmake'));
  await fs.writeFile(path.join(folder,'Info.plist'),infoPlist(p),{flag:'wx'});
  const cmakePath=path.join(folder,'CMakeLists.txt');
  const cmake=await fs.readFile(cmakePath,'utf8');
  const call='smtg_add_vst3plugin(chipdip-generated-vst3 plugin.cpp)';
  if(!cmake.includes(call))throw Error('Pinned VST3 build template changed');
  // This pinned SDK unconditionally runs an ad hoc codesign POST_BUILD step
  // for Xcode >=15, even outside the Xcode generator. Disable that step for
  // this unsigned Intel development fixture, then restore the real version.
  await fs.writeFile(cmakePath,cmake.replace(call,
   'set(CHIPDIP_REAL_XCODE_VERSION "${XCODE_VERSION}")\nset(XCODE_VERSION 14)\n'+call+
   '\nset(XCODE_VERSION "${CHIPDIP_REAL_XCODE_VERSION}")')+
   '\ninclude("${CMAKE_CURRENT_SOURCE_DIR}/auv2.cmake")\n');
  await fs.writeFile(path.join(folder,'manifest-auv2.json'),JSON.stringify({format:'auv2',schema:p.project.version,
   identity:p.identity,manufacturer:p.manufacturer,subtype:p.subtype,project:p.project,params:p.params,
   audioUnitSdkCommit:sdk,underlyingFormat:'vst3',limitations:['macOS development source only',
    'manufacturer/subtype codes require ownership checks before distribution','no installation or signing',
    'independent AU audio and DAW host acceptance pending']},null,2),{flag:'wx'});
  await fs.writeFile(path.join(folder,'README-AUv2.md'),
   `# CHIPDIP AUv2 development source\nRequires the complete pinned VST3 SDK and Apple AudioUnitSDK at ${sdk}. Configure with -DCHIPDIP_VST3_SDK=/absolute/vst3sdk -DCHIPDIP_AUDIOUNIT_SDK=/absolute/AudioUnitSDK on macOS Intel; build target chipdip-generated-auv2. This copies the generated VST3 into the local .component bundle. The pinned SDK's Xcode 15 ad hoc signing workaround is disabled for this unsigned build; do not use a signing-enabled generator. No installation or notarization occurs. The trusted CMake template verifies the original Steinberg AU wrapper and the exact corrected build-directory copy (SHA-256 385869b6e116ee5a664cec03932d803b5888aab687dcd1f2d046806a2bd3a1c0). It changes only processor-state error propagation before controller synchronization; the verified SDK checkout remains untouched. This modification is covered by the pinned Steinberg SDK MIT license; retain the original copyright and permission notice. Include both SDK license notices in distribution and verify ownership of the explicit four-character AU codes before release. The bundle is unvalidated development output.\n`,{flag:'wx'});
  return p;
 }catch(e){await fs.rm(folder,{recursive:true,force:true});throw e;}
}
module.exports={auPlan,infoPlist,exportAuv2};
if(require.main===module){
 (async()=>{const [input,identity,manufacturer,subtype,out,...extra]=process.argv.slice(2);
  if(!input||!identity||!manufacturer||!subtype||!out||extra.length)
   throw Error('Usage: node packages/export-engine/auv2.cjs project.json com.vendor.plugin Manu Subt new-directory');
  const stat=await fs.stat(input);if(!stat.isFile()||stat.size>1e6)throw Error('Invalid project file');
  await exportAuv2(JSON.parse(await fs.readFile(input,'utf8')),identity,manufacturer,subtype,out);
  console.log('AUv2 development source generated (not compiled): '+identity);
 })().catch(e=>{console.error(e.message);process.exitCode=1;});
}
