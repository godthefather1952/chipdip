'use strict';
// Data-only authorization foundation. No loader, filesystem, IPC, or worker access.
// User attestation is not proof of ownership, a verified hash, or sandbox approval.
const HEX=/^[a-f0-9]{64}$/;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const DAY=86400000,MAX_RETENTION=365*DAY;
function check(ok,code){if(!ok)throw new Error(code);}
function exact(o,keys){return o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));}
function timestamp(s){check(typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(s),'INVALID_TIMESTAMP');const n=Date.parse(s);check(Number.isFinite(n)&&new Date(n).toISOString()===s,'INVALID_TIMESTAMP');return n;}
function subject(s){
 check(exact(s,['sha256','digestKind','format','platform']),'INVALID_SUBJECT');
 check(typeof s.sha256==='string'&&HEX.test(s.sha256),'INVALID_DIGEST');
 check(['file-sha256','bundle-manifest-sha256'].includes(s.digestKind),'INVALID_DIGEST_KIND');
 check(['CLAP','VST3','AUv2'].includes(s.format)&&['linux','win32','darwin'].includes(s.platform)&&(s.format!=='AUv2'||s.platform==='darwin'),'INVALID_FORMAT_PLATFORM');
 return Object.freeze({...s});
}
function validateConsent(r){
 check(exact(r,['version','id','subject','provenance','scope','consentedAt','retainUntil','revokedAt','rights']),'INVALID_CONSENT');
 check(r.version===1&&typeof r.id==='string'&&UUID.test(r.id),'INVALID_CONSENT_ID');
 check(r.provenance==='user-attested'&&r.scope==='local-black-box-measurement','INVALID_SCOPE');
 const s=subject(r.subject),start=timestamp(r.consentedAt),end=timestamp(r.retainUntil);
 check(end>start&&end-start<=MAX_RETENTION,'INVALID_RETENTION');
 if(r.revokedAt!==null){const revoked=timestamp(r.revokedAt);check(revoked>=start,'INVALID_REVOCATION');}
 const keys=['localMeasurement','privateStorage','opaqueStateCapture','redistribution','upload','training','irDerivation'];
 check(exact(r.rights,keys)&&r.rights.localMeasurement===true&&r.rights.privateStorage===true&&keys.slice(2).every(k=>r.rights[k]===false),'INVALID_RIGHTS');
 return Object.freeze({...r,subject:s,rights:Object.freeze({...r.rights})});
}
function assessConsent(record,requestedSubject,now){
 try{
  const r=validateConsent(record),s=subject(requestedSubject),t=timestamp(now);
  if(Object.keys(s).some(k=>s[k]!==r.subject[k]))return Object.freeze({recordEligible:false,executionAllowed:false,reason:'SUBJECT_MISMATCH'});
  if(r.revokedAt!==null)return Object.freeze({recordEligible:false,executionAllowed:false,reason:'REVOKED'});
  if(t<timestamp(r.consentedAt)||t>=timestamp(r.retainUntil))return Object.freeze({recordEligible:false,executionAllowed:false,reason:'OUTSIDE_RETENTION'});
  return Object.freeze({recordEligible:true,executionAllowed:false,reason:'HOST_005_SEC_009_BLOCKED'});
 }catch{return Object.freeze({recordEligible:false,executionAllowed:false,reason:'INVALID_CONSENT_OR_SUBJECT'});}
}
// Deliberately accepts no approval object, platform override or execution path.
// Only a future reviewed code change after actual per-OS evidence may replace this gate.
function requireExternalExecution(){throw new Error('HOST_005_SEC_009_BLOCKED');}
module.exports={validateConsent,assessConsent,requireExternalExecution};
