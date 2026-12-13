'use strict';
const {proposalContractV2}=require('../../packages/ai-engine/proposal-v2.cjs');
const {translateProposal,applyTransaction,projectRevision}=require('../../packages/ai-engine/translator.cjs');

// The main process retains the validated transaction. The renderer gets only a
// preview and an opaque content revision, never an editable transaction to apply.
function createReview(){
 let pending=null;
 function preview(raw,current){
  pending=null;
  const tx=translateProposal(raw,{base:current,baseRevision:projectRevision(current)});
  pending=tx;
  return {revision:tx.revision,changes:tx.changes};
 }
 function apply(current,revision){
  const tx=pending;pending=null;
  if(!tx||tx.revision!==revision)throw Error('Review this proposal again.');
  return applyTransaction(current,tx);
 }
 return {preview,apply,example:()=>proposalContractV2().example};
}
module.exports={createReview};
