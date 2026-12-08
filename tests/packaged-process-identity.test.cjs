'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {descendants,sameProcess}=require('../qa/packaged-cancel.cjs');
const row=(pid,parent,created,command)=>({pid,parent,created:String(created),command});
test('Windows rejects stale parent PID edges but includes actual new descendants',()=>{
 const rows=[row(10,1,100,'app'),row(20,10,200,'job'),row(30,20,300,'cmake'),row(40,30,400,'cl'),row(50,40,50,'csrss'),row(51,50,60,'winlogon'),row(52,51,70,'dwm'),row(60,40,401,'compiler child')];
 assert.deepEqual(descendants(rows,10,'win32').map(p=>p.pid),[20,30,40,60]);
 assert.deepEqual(descendants(rows,30,'win32').map(p=>p.pid),[40,60]);
});
test('Windows survival identity detects live processes, not reused PIDs or changed commands',()=>{
 const tracked=row(40,30,400,'cl');
 assert(sameProcess(tracked,row(40,30,400,'cl changed'),'win32'));
 assert(!sameProcess(tracked,row(40,30,401,'cl'),'win32'));
 assert(!sameProcess(tracked,row(41,30,400,'cl'),'win32'));
});
test('missing creation evidence fails closed on a relevant Windows edge or identity',()=>{
 const parent=row(10,1,100,'app'),child={pid:20,parent:10,command:'compiler'};
 assert.throws(()=>descendants([parent,child],10,'win32'),/Missing Windows process creation time/);
 assert.throws(()=>sameProcess(row(20,10,101,'compiler'),child,'win32'),/Missing Windows process creation time/);
});
test('POSIX traversal and survival check retain existing behavior',()=>{
 const rows=[{pid:10,parent:1,command:'app'},{pid:20,parent:10,command:'cmake'},{pid:30,parent:20,command:'compiler'},{pid:40,parent:1,command:'other'}];
 assert.deepEqual(descendants(rows,10,'linux').map(p=>p.pid),[20,30]);
 assert(sameProcess(rows[1],{...rows[1]},'linux'));
 assert(!sameProcess(rows[1],{...rows[1],command:'other'},'linux'));
});
