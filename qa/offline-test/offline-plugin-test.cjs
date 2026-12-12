'use strict';
// QA-only: compile real exported artifacts before isolation, then exercise the
// exact exported paths with independent, repository-owned verification hosts.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { compileClap } = require('../../packages/build-engine/clap.cjs');
const { compileVst3 } = require('../../packages/build-engine/vst3.cjs');
const { exportVst3 } = require('../../packages/export-engine/vst3.cjs');
const { acquireSdk, SHA } = require('../../packages/build-engine/vst3-sdk.cjs');
const root = path.resolve(__dirname, '../..');
const windows = process.platform === 'win32';

function run(command, args, options = {}) {
  console.log('RUN', command, ...args);
  const r = spawnSync(command, args, { cwd: root, stdio: 'inherit',
    timeout: 900000, windowsHide: true, ...options });
  if (r.error) throw r.error;
  assert.equal(r.status, 0, 'Failed: ' + command + ' ' + args.join(' '));
}
async function findExe(dir, name) {
  const matches = [];
  async function visit(d) {
    for (const e of await fs.readdir(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory() && !e.isSymbolicLink()) await visit(p);
      else if (e.isFile() && e.name === name + (windows ? '.exe' : '')) matches.push(p);
    }
  }
  await visit(dir);
  assert.equal(matches.length, 1, 'Expected exactly one executable: ' + name);
  return matches[0];
}
function cmake(source, build, args = []) {
  run('cmake', ['-S', source, '-B', build, '-DCMAKE_BUILD_TYPE=Release', ...args]);
}
function build(buildDir, target) {
  run('cmake', ['--build', buildDir, '--config', 'Release', '--target', target, '--parallel', '2']);
}
function cmakePath(p) { return p.replaceAll('\\', '/'); }
async function copyVerifier(source, target, header, macro, artifact) {
  const original = await fs.readFile(source, 'utf8');
  const include = '#include "' + header + '"';
  assert.ok(original.includes(include), 'Expected trusted host include');
  // Bind only the path in a private test copy; all original assertions remain.
  const value = cmakePath(artifact);
  assert.ok(!value.includes(')offline"'), 'Unexpected path');
  await fs.writeFile(target, original.replace(include,
    '#define ' + macro + ' R"offline(' + value + ')offline"'));
}
function ps(script, env = {}) {
  run('pwsh', ['-NoProfile', '-NonInteractive', '-Command', script],
    { env: { ...process.env, ...env } });
}
function linuxIsolated(command, args) {
  // New network namespace, no external interfaces, drop back to invoking user.
  const before = spawnSync('readlink', ['/proc/self/ns/net'], { encoding: 'utf8' });
  assert.equal(before.status, 0);
  run('sudo', ['-n', 'unshare', '--net', '--', 'setpriv',
    '--reuid=' + process.getuid(), '--regid=' + process.getgid(), '--init-groups',
    'bash', '-euc',
    'test "$(readlink /proc/self/ns/net)" != "$1"; shift; test "$(ip -o link show | wc -l)" -eq 1; ip -o link show lo >/dev/null; test -z "$(ip route show)"; test -z "$(ip -6 route show)"; echo "Verified isolated network namespace: $(readlink /proc/self/ns/net)"; exec "$@"',
    'offline', before.stdout.trim(), command, ...args]);
}
// Windows Firewall application filters match the long, absolute image path of the
// process. os.tmpdir() on hosted runners is an 8.3 short path (C:\Users\RUNNER~1\...),
// which New-NetFirewallRule rejects ("The parameter is incorrect") and which would
// never match the running image anyway. Canonicalize every program path first.
function firewallProgramPath(p) {
  if (typeof p !== 'string' || !p) throw new Error('Firewall program path missing: ' + JSON.stringify(p));
  const unquoted = p.trim().replace(/^"(.*)"$/, '$1');
  if (unquoted !== p || /["%<>|*?\r\n]/.test(p)) throw new Error('Firewall program path has quotes, env vars or invalid characters: ' + JSON.stringify(p));
  if (!path.isAbsolute(p)) throw new Error('Firewall program path is not absolute: ' + p);
  let full;
  try { full = require('node:fs').realpathSync.native(path.resolve(p)); }
  catch (e) { throw new Error('Firewall program path does not exist: ' + p + ' (' + e.message + ')'); }
  const st = require('node:fs').statSync(full);
  if (!st.isFile()) throw new Error('Firewall program path is not a file: ' + full);
  if (windows) {
    full = full.replace(/^\\\\\?\\/, '');
    if (!/^[A-Za-z]:\\/.test(full)) throw new Error('Firewall program path must be a drive-letter path: ' + full);
    if (full.split('\\').some(seg => /~\d/.test(seg))) throw new Error('Firewall program path still contains an 8.3 short name: ' + full);
    if (!/\.exe$/i.test(full)) throw new Error('Firewall program path is not an .exe: ' + full);
    if (full.length >= 260) throw new Error('Firewall program path exceeds MAX_PATH: ' + full);
  }
  return full;
}
function windowsIsolated(executables, commands, probe) {
  const group = 'CHIPDIP-A3-' + require('node:crypto').randomUUID();
  const programs = [...executables, probe].map(firewallProgramPath);
  const env = { CHIPDIP_RULE_GROUP: group, CHIPDIP_RULE_PATHS: JSON.stringify(programs) };
  const remove = "$ErrorActionPreference='Stop'; Get-NetFirewallRule -Group $env:CHIPDIP_RULE_GROUP -ErrorAction SilentlyContinue | Remove-NetFirewallRule";
  const install = [
    "$ErrorActionPreference='Stop'",
    "if (@(Get-NetFirewallProfile -PolicyStore ActiveStore | Where-Object { $_.Enabled -ne 'True' }).Count) { throw 'Firewall profile disabled' }",
    "$paths = ConvertFrom-Json $env:CHIPDIP_RULE_PATHS",
    "if (@($paths).Count -lt 2) { throw 'No firewall program paths supplied' }",
    "foreach ($p in $paths) {",
    "if (-not [System.IO.Path]::IsPathRooted($p) -or [System.IO.Path]::GetFullPath($p) -ne $p -or $p -match '~[0-9]' -or -not (Test-Path -LiteralPath $p -PathType Leaf)) { throw ('Invalid firewall program path (must be absolute, normalized, long-form and existing): ' + $p) }",
    "foreach ($d in @('Inbound','Outbound')) {",
    "$n = [guid]::NewGuid().ToString(); try { New-NetFirewallRule -Name $n -DisplayName $n -Group $env:CHIPDIP_RULE_GROUP -Direction $d -Program $p -Action Block -Profile Any -Enabled True | Out-Null } catch { throw ('New-NetFirewallRule failed for ' + $d + ' ' + $p + ': ' + $_.Exception.Message) }",
    "$r = Get-NetFirewallRule -PolicyStore ActiveStore -Name $n; if ($r.Action -ne 'Block' -or $r.Enabled -ne 'True' -or $r.Direction -ne $d) { throw 'Inactive block rule' }",
    "$filter = $r | Get-NetFirewallApplicationFilter; if ($filter.Program -ne $p) { throw 'Firewall program mismatch' }",
    "Write-Host ('Verified active ' + $d + ' block: ' + $p) } }"
  ].join('; ').replaceAll('{;', '{').replaceAll('; }', ' }');
  const probeCode = "const s=require('node:net').connect({host:process.argv[1],port:443});s.setTimeout(5000);s.on('connect',()=>{s.destroy();process.exit(0)});s.on('error',()=>process.exit(2));s.on('timeout',()=>{s.destroy();process.exit(2)})";
  // Resolve before isolation; use the same numeric endpoint for both probes.
  const host = spawnSync(process.execPath, ['-e', "require('node:dns').lookup('github.com',{family:4},(e,a)=>{if(e)throw e;console.log(a)})"], { encoding: 'utf8', timeout: 10000 });
  assert.equal(host.status, 0, 'Network preflight DNS');
  const ip = host.stdout.trim();
  assert.ok(require('node:net').isIPv4(ip));
  run(probe, ['-e', probeCode, ip], { timeout: 10000 });
  try {
    ps(install, env);
    const denied = spawnSync(probe, ['-e', probeCode, ip], { timeout: 10000, windowsHide: true });
    assert.ifError(denied.error);
    assert.equal(denied.status, 2, 'Outbound connection must be blocked');
    console.log('Verified outbound denial using identical executable and destination');
    for (const [command, args] of commands) run(command, args);
  } finally { ps(remove, env); }
  run(probe, ['-e', probeCode, ip], { timeout: 10000 });
}
async function runOfflineTest() {
  assert.ok(windows || process.platform === 'linux', 'A3 requires Windows or Linux');
  // Long-form canonical temp root so every built host path is usable by the firewall.
  const out = await fs.realpath(await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()), 'chipdip-offline-')));
  try {
    const project = JSON.parse(await fs.readFile(path.join(root, 'native/export/project.json'), 'utf8'));
    const identity = 'com.chipdip.export.gainchain';
    const clap = await compileClap(project, identity, path.join(out, 'clap'), { onProgress: console.log });
    assert.equal(clap.ok, true, JSON.stringify(clap));
    const vst3 = await compileVst3(project, identity, path.join(out, 'vst3'), { onProgress: console.log });
    assert.equal(vst3.ok, true, JSON.stringify(vst3));
    console.log('Exact exported artifacts:', clap.artifact, vst3.artifact);
    assert.ok((await fs.stat(clap.artifact)).isFile());
    assert.ok((await fs.stat(vst3.artifact)).isDirectory());
    const nativeBuild = path.join(root, 'build/native');
    const worker = await findExe(path.join(nativeBuild, 'host-tests'), 'chipdip-clap-worker');
    const clapSrc = path.join(out, 'clap-host-src');
    const clapBuild = path.join(out, 'clap-host-build');
    await fs.mkdir(clapSrc);
    await copyVerifier(path.join(root, 'native/export/verify.cpp'), path.join(clapSrc, 'verify.cpp'),
      'export_path.hpp', 'CHIPDIP_EXPORT_PATH', clap.artifact);
    const headers = cmakePath(path.join(nativeBuild, '_deps/chipdip_clap-src/include'));
    await fs.access(path.join(headers, 'clap/clap.h'));
    await fs.writeFile(path.join(clapSrc, 'CMakeLists.txt'), [
      'cmake_minimum_required(VERSION 3.20)', 'project(offline_clap LANGUAGES CXX)',
      'set(CMAKE_CXX_STANDARD 20)', 'add_executable(offline-clap verify.cpp)',
      'target_include_directories(offline-clap PRIVATE "' + headers + '")',
      'target_link_libraries(offline-clap PRIVATE ${CMAKE_DL_LIBS})',
      'if(WIN32)', 'target_compile_definitions(offline-clap PRIVATE NOMINMAX)', 'endif()'
    ].join('\n'));
    cmake(clapSrc, clapBuild); build(clapBuild, 'offline-clap');
    const clapHost = await findExe(clapBuild, 'offline-clap');

    const vstSrc = path.join(out, 'vst-host-src'), vstBuild = path.join(out, 'vst-host-build');
    await exportVst3(project, identity, vstSrc);
    await copyVerifier(path.join(root, 'native/export/vst3/verify_gain.cpp'), path.join(vstSrc, 'verify_gain.cpp'),
      'vst3_verify_path.hpp', 'CHIPDIP_VST3_VERIFY_PATH', vst3.artifact);
    const sdk = await acquireSdk();
    cmake(vstSrc, vstBuild, ['-DCHIPDIP_VST3_SDK=' + sdk, '-DCHIPDIP_VST3_REVISION=' + SHA,
      '-DCHIPDIP_VST3_FIXTURE_QA=ON', '-DCHIPDIP_QA_FIXTURE=gain']);
    build(vstBuild, 'chipdip-vst3-audio-verify');
    const vstHost = await findExe(vstBuild, 'chipdip-vst3-audio-verify');
    const validator = await findExe(vstBuild, 'validator');
    const commands = [
      [process.execPath, [path.join(root, 'native/host-tests/verify.cjs'), worker]],
      [clapHost, []], [validator, [vst3.artifact]], [vstHost, []]
    ];
    if (windows) {
      // The measurement driver and both actual plugin hosts are distinct executables.
      const probe = path.join(out, 'offline-network-probe.exe');
      await fs.copyFile(process.execPath, probe);
      commands[0][0] = probe;
      windowsIsolated([worker, clapHost, validator, vstHost], commands, probe);
    } else {
      for (const [command, args] of commands) linuxIsolated(command, args);
    }
    console.log('A3 PASS: exported CLAP and VST3 audio, automation, state and independent fixture checks under enforced isolation.');
    return { success: true };
  } finally { await fs.rm(out, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
}
if (require.main === module) runOfflineTest().catch(e => { console.error(e); process.exitCode = 1; });
module.exports = { runOfflineTest };
