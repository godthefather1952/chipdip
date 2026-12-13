'use strict';
const {isDeepStrictEqual:eq}=require('node:util');
const {decodeDocument}=require('./graph-document.cjs');
// No mutation, no new project schema, no filesystem access. Both inputs go through
// the canonical decoder; revision hashes are checked by the recovery store first.
function compareDocuments(a,b){
 const left=decodeDocument(a),right=decodeDocument(b),p=left.project,q=right.project;
 const index=mods=>new Map(mods.map(m=>[m.id,m]));
 const x=index(p.modules),y=index(q.modules);
 const added=q.modules.filter(m=>!x.has(m.id)).map(m=>m.id);
 const removed=p.modules.filter(m=>!y.has(m.id)).map(m=>m.id);
 const changed=q.modules.filter(m=>x.has(m.id)&&!eq(x.get(m.id),m)).map(m=>m.id);
 const commonLeft=p.modules.filter(m=>y.has(m.id)).map(m=>m.id);
 const commonRight=q.modules.filter(m=>x.has(m.id)).map(m=>m.id);
 return {fields:['version','name','toneHz','inputDb'].filter(k=>!eq(p[k],q[k])),
  modules:{added,removed,changed,reordered:!eq(commonLeft,commonRight)},
  layoutChanged:!eq(p.layout??null,q.layout??null),
  topologyChanged:!eq(left.session?.graph??null,right.session?.graph??null),
  graphViewChanged:!eq(left.session?.view??null,right.session?.view??null)};
}
module.exports={compareDocuments};
