# Linux Network Isolation for Offline Plugin Tests

This document describes the network isolation method used for the CHIPDIP offline plugin test on Linux.

## Method: `unshare -n` (Network Namespace)

The Linux test uses `unshare -n` to create a new network namespace for the test process.

```bash
# Run the CLAP worker in an isolated network namespace
unshare -n ./chipdip-clap-worker 48000 256 -6 tone
```

### What `unshare -n` Does

1. **Creates a new network namespace** - The process gets its own isolated network stack
2. **No network interfaces** - Not even loopback (`lo`) is available
3. **No routing table** - No default routes, no local routes
4. **Complete network isolation** - Cannot make any network connections:
   - No TCP/UDP connections (outbound or inbound)
   - No DNS resolution
   - No localhost connections
   - No Unix domain sockets over network (only filesystem-based work)

### Requirements

- **Linux kernel 2.6.24+** (network namespaces support)
- **CAP_SYS_ADMIN capability** or root
- On GitHub Actions `ubuntu-latest`, this is available by default

### Verification

You can verify the isolation works:

```bash
# In isolated namespace - these will fail
unshare -n ping 8.8.8.8          # Network unreachable
unshare -n curl http://example.com  # Failed to connect
unshare -n nslookup example.com    # Connection refused

# But local filesystem operations work
unshare -n ls /tmp                # Works
unshare -n ./chipdip-clap-worker  # Works (loads local .clap file)
```

### CI Integration

The test script (`offline-plugin-test.cjs`) automatically uses `unshare -n` on Linux:

```javascript
function runWithNetworkIsolation(command, args, options = {}) {
  if (process.platform === 'win32') {
    // Windows: documented methods (firewall, restricted token, job object)
    return spawnSync(command, args, { ...options, shell: false, windowsHide: true });
  } else {
    // Linux: unshare -n
    return spawnSync('unshare', ['-n', command, ...args], { ...options, shell: false });
  }
}
```

### GitHub Actions Ubuntu Runner

No special configuration needed - `ubuntu-latest` has:
- Kernel with network namespace support
- `unshare` command available (from `util-linux` package)
- CAP_SYS_ADMIN in the container

### Comparison with Other Methods

| Method | Isolation Level | Privileges | Complexity |
|--------|----------------|------------|------------|
| `unshare -n` | Complete (no net ns) | CAP_SYS_ADMIN | Low |
| `firejail --net=none` | Complete | None (setuid) | Medium |
| `systemd-nspawn --network=none` | Complete | Root | High |
| Docker `--network=none` | Complete | Docker group | Medium |

`unshare -n` is chosen because:
- Minimal overhead (no container runtime)
- Built into standard Linux (util-linux)
- Available in GitHub Actions by default
- Fine-grained: only isolates network, not filesystem or PID

### Troubleshooting

If `unshare -n` fails with "Operation not permitted":
- The container/runtime lacks CAP_SYS_ADMIN
- On GitHub Actions, this shouldn't happen with `ubuntu-latest`
- On other CI, may need `--privileged` or specific capabilities

If the test hangs:
- Check that the CLAP worker doesn't attempt network operations
- The worker should only load local files and process audio
- No telemetry, update checks, or network callbacks in the fixture host