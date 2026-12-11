'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validate } = require('../scripts/offline-network-proof.cjs');
const fixture = () => ({ parent: 'net:[100]', current: 'net:[101]', uid: 1000, status: 'Uid:\t1000\t1000\t1000\t1000\nCapEff:\t0000000000000000\nCapPrm:\t0000000000000000\nCapAmb:\t0000000000000000\nNoNewPrivs:\t1\n', links: [{ifname:'lo',flags:['LOOPBACK']}], addresses: [{ifname:'lo',flags:['LOOPBACK'],addr_info:[]}], ipv4: [], ipv6: [] });
test('valid synthetic namespace facts produce a narrow proof record', () => { const f = fixture(); assert.deepEqual(validate(f), { protocol:'chipdip-offline-network-v1',parent:f.parent,current:f.current,uid:1000,capabilities:'zero',noNewPrivileges:true,interfaces:['lo:down'],addresses:0,ipv4Routes:0,ipv6Routes:0 }); });
for (const [name, edit, message] of [
 ['same namespace', f=>f.current=f.parent, /not distinct/],
 ['invalid parent', f=>f.parent='unknown', /invalid parent/],
 ['root', f=>f.uid=0, /non-root/],
 ['saved root UID', f=>f.status=f.status.replace('1000\t1000\t1000\t1000','1000\t1000\t0\t1000'), /UID mismatch/],
 ['effective capability', f=>f.status=f.status.replace('CapEff:\t0000000000000000','CapEff:\t0000000000000001'), /CapEff/],
 ['permitted capability', f=>f.status=f.status.replace('CapPrm:\t0000000000000000','CapPrm:\t1'), /CapPrm/],
 ['missing ambient capability fact', f=>f.status=f.status.replace(/CapAmb:[^\n]+\n/,''), /CapAmb/],
 ['no-new-privileges absent', f=>f.status=f.status.replace('NoNewPrivs:\t1','NoNewPrivs:\t0'), /no-new-privileges/],
 ['extra interface', f=>f.links.push({ifname:'eth0',flags:[]}), /unexpected link/],
 ['active loopback', f=>f.links[0].flags.push('UP'), /unexpected link/],
 ['loopback address', f=>f.addresses[0].addr_info.push({family:'inet',local:'127.0.0.1'}), /unexpected interface address/],
 ['missing address facts', f=>delete f.addresses[0].addr_info, /unexpected interface address/],
 ['IPv4 route', f=>f.ipv4.push({dst:'default'}), /IPv4 routes/],
 ['IPv6 route', f=>f.ipv6.push({dst:'default'}), /IPv6 routes/],
 ['invalid route shape', f=>f.ipv4={}, /IPv4 routes/]
]) test('reject ' + name, () => { const f=fixture();edit(f);assert.throws(()=>validate(f),message); });
