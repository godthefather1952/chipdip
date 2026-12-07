'use strict';
// BC09-00 compatibility bridge. Only the eleven legacy modules are accepted.
// Do not enable v2 in desktop IPC or export until the full native path is verified.
const {validate}=require('./project.cjs');
function exact(o,keys){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));}
function migrateV1(input){
 const p=validate(input);
 return {...p,version:2,modules:p.modules.map(({id,kind,value})=>({id,kind,parameters:{value}}))};
}
function toLegacyV1(input){
 if(!input||input.version!==2||!exact(input,['version','name','toneHz','inputDb','modules',...(Object.hasOwn(input,'layout')?['layout']:[])])||!Array.isArray(input.modules)||input.modules.length>16)throw Error('Invalid legacy-compatible v2 project');
 const modules=input.modules.map(m=>{
  if(!exact(m,['id','kind','parameters'])||!exact(m.parameters,['value']))throw Error('Invalid legacy parameter map');
  return {id:m.id,kind:m.kind,value:m.parameters.value};
 });
 return validate({...input,version:1,modules});
}
function validateV2(input){return migrateV1(toLegacyV1(input));}
module.exports={migrateV1,toLegacyV1,validateV2};
