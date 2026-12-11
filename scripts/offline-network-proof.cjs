'use strict';
// Test-only Linux isolation attestation for owned native fixtures.
// Run INSIDE the newly created network namespace, after dropping privileges.
// Does not create a sandbox, launch a plugin, or authorize third-party code.
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const namespacePattern = /^net:\[\d+\]$/;
function requireFact(ok, reason) { if (!ok) throw new Error(reason); }
function validate({ parent, current, uid, status, links, addresses, ipv4, ipv6 }) {
  requireFact(typeof parent === 'string' && namespacePattern.test(parent), 'invalid parent network namespace');
  requireFact(typeof current === 'string' && namespacePattern.test(current) && current !== parent, 'network namespace not distinct');
  requireFact(Number.isInteger(uid) && uid > 0, 'host must be non-root');
  const field = name => new RegExp('^' + name + ':\\s*([^\\n]+)$', 'm').exec(status)?.[1].trim();
  const uids = field('Uid')?.split(/\s+/);
  requireFact(uids?.length === 4 && uids.every(v => /^\d+$/.test(v) && Number(v) === uid), 'process UID mismatch');
  for (const name of ['CapEff', 'CapPrm', 'CapAmb']) requireFact(/^0+$/.test(field(name) ?? ''), name + ' not zero');
  requireFact(field('NoNewPrivs') === '1', 'no-new-privileges missing');
  const onlyDownLoopback = list => Array.isArray(list) && list.length === 1 && list[0]?.ifname === 'lo' && Array.isArray(list[0].flags) && list[0].flags.includes('LOOPBACK') && !list[0].flags.includes('UP') && !list[0].flags.includes('LOWER_UP');
  requireFact(onlyDownLoopback(links), 'unexpected link or active loopback');
  requireFact(onlyDownLoopback(addresses) && Array.isArray(addresses[0].addr_info) && addresses[0].addr_info.length === 0, 'unexpected interface address');
  requireFact(Array.isArray(ipv4) && ipv4.length === 0, 'IPv4 routes present or invalid');
  requireFact(Array.isArray(ipv6) && ipv6.length === 0, 'IPv6 routes present or invalid');
  return { protocol: 'chipdip-offline-network-v1', parent, current, uid, capabilities: 'zero', noNewPrivileges: true, interfaces: ['lo:down'], addresses: 0, ipv4Routes: 0, ipv6Routes: 0 };
}
function inspect(parent) {
  requireFact(process.platform === 'linux', 'Linux only');
  const ip = ['/usr/sbin/ip', '/usr/bin/ip', '/sbin/ip', '/bin/ip'].find(p => fs.existsSync(p));
  requireFact(Boolean(ip), 'system ip executable missing');
  const query = (...args) => JSON.parse(execFileSync(ip, ['-j', ...args], { encoding: 'utf8', timeout: 5000, maxBuffer: 65536, env: { PATH: '/usr/bin:/bin', LC_ALL: 'C' } }));
  return validate({ parent, current: fs.readlinkSync('/proc/self/ns/net'), uid: process.getuid(), status: fs.readFileSync('/proc/self/status', 'utf8'), links: query('link', 'show'), addresses: query('address', 'show'), ipv4: query('-4', 'route', 'show', 'table', 'all'), ipv6: query('-6', 'route', 'show', 'table', 'all') });
}
module.exports = { validate, inspect };
if (require.main === module) {
  try { requireFact(process.argv.length === 3, 'expected parent network namespace argument'); console.log(JSON.stringify(inspect(process.argv[2]))); }
  catch (e) { console.error('OFFLINE_NETWORK_PROOF_FAILED: ' + e.message); process.exitCode = 1; }
}
