'use strict';
// Offline review contract only: no DAW execution, filesystem, release or signing access.
const matrix=Object.freeze([
 ['win32','x64','FL Studio',['VST3','CLAP']], ['win32','x64','Ableton Live',['VST3']], ['win32','x64','REAPER',['VST3','CLAP']],
 ...['x64','arm64'].flatMap(arch=>[['darwin',arch,'FL Studio',['VST3','CLAP','AUv2']],['darwin',arch,'Ableton Live',['VST3','AUv2']],['darwin',arch,'REAPER',['VST3','CLAP','AUv2']]]),
 ['linux','x64','REAPER',['VST3','CLAP']]
].flatMap(([os,arch,host,formats])=>formats.map(format=>Object.freeze({id:[os,arch,host,format].join('/'),os,arch,host,format}))));
const checks=Object.freeze(['install','scan','gui','audio','parameter-automation','state-reload','offline-bounce','offline-runtime','latency-tail','bypass','multiple-instances','rate-block-change','transport','rescan','crash-recovery','keyboard-focus','uninstall','instrument-midi','multi-output']);
const sha=/^[a-f0-9]{40}$/,digest=/^[a-f0-9]{64}$/;
function exact(o,keys){return o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));}
function bounded(s){return typeof s==='string'&&s.length>0&&s.length<=120&&!/[\x00-\x1f\x7f]/.test(s);}
function check(ok,msg){if(!ok)throw Error(msg);}
function assess(candidate,records){
 check(typeof candidate==='string'&&sha.test(candidate),'INVALID_CANDIDATE');
 check(Array.isArray(records)&&records.length<=matrix.length,'INVALID_RECORDS');
 const byId=new Map();
 for(const r of records){
  check(exact(r,['targetId','buildSha','artifactSha256','evidenceKind','hostVersion','osVersion','authorizationAttested','checks','evidenceSha256']),'INVALID_RECORD');
  check(matrix.some(m=>m.id===r.targetId)&&!byId.has(r.targetId),'UNKNOWN_OR_DUPLICATE_TARGET');
  check(r.buildSha===candidate,'STALE_BUILD');
  check(typeof r.artifactSha256==='string'&&digest.test(r.artifactSha256)&&typeof r.evidenceSha256==='string'&&digest.test(r.evidenceSha256),'INVALID_DIGEST');
  check(bounded(r.hostVersion)&&bounded(r.osVersion)&&r.authorizationAttested===true,'MISSING_ENVIRONMENT_OR_ATTESTATION');
  check(r.evidenceKind==='actual-daw-attestation','WRONG_EVIDENCE_KIND');
  check(exact(r.checks,checks)&&checks.every(k=>['pass','fail','blocked','not-applicable'].includes(r.checks[k])),'INVALID_CHECKS');
  // Never accept a skipped mandatory check. Instruments/multi-output can be N/A
  // only as a review blocker until the owner approves the applicable fixture scope.
  const unresolved=checks.filter(k=>r.checks[k]!=='pass');
  byId.set(r.targetId,{unresolved,attestationComplete:unresolved.length===0});
 }
 const targets=matrix.map(m=>({...m,status:!byId.has(m.id)?'B-missing-evidence':byId.get(m.id).attestationComplete?'P-awaiting-independent-review':'B-unresolved-checks',unresolved:byId.get(m.id)?.unresolved??[...checks]}));
 return {candidate,targets,attestationComplete:targets.filter(t=>t.status==='P-awaiting-independent-review').length,verified:0,releaseAllowed:false,reason:'INDEPENDENT_REVIEW_AND_OWNER_RELEASE_AUTHORIZATION_REQUIRED'};
}
module.exports={matrix,checks,assess};
