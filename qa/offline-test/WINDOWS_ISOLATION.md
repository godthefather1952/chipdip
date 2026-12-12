# Windows Network Isolation for Offline Plugin Tests

This document describes the methods to achieve network isolation for the CHIPDIP offline plugin test on Windows, equivalent to Linux's `unshare -n`.

## Methods

### Method 1: Restricted Token with CreateProcess (Recommended for CI)

Create a restricted token that removes the NETWORK capability, then launch the test process with that token.

```cpp
// Pseudo-code for the isolation helper
#include <windows.h>
#include <securitybaseapi.h>
#include <processthreadsapi.h>

BOOL LaunchWithNetworkIsolation(LPCWSTR exePath, LPCWSTR args) {
    HANDLE hToken;
    if (!OpenProcessToken(GetCurrentProcess(), TOKEN_DUPLICATE | TOKEN_QUERY | TOKEN_ASSIGN_PRIMARY, &hToken)) {
        return FALSE;
    }

    // Create restricted token without NETWORK capability
    SID_IDENTIFIER_AUTHORITY sia = SECURITY_NT_AUTHORITY;
    PSID pNetworkSid = NULL;
    AllocateAndInitializeSid(&sia, 1, SECURITY_NETWORK_RID, 0, 0, 0, 0, 0, 0, 0, &pNetworkSid);

    SID_AND_ATTRIBUTES sa = { pNetworkSid, SE_GROUP_USE_FOR_DENY_ONLY };
    TOKEN_GROUPS tg = { 1, { sa } };

    HANDLE hRestrictedToken;
    if (!CreateRestrictedToken(hToken, DISABLE_MAX_PRIVILEGE, 1, &tg, 0, NULL, 0, NULL, &hRestrictedToken)) {
        FreeSid(pNetworkSid);
        CloseHandle(hToken);
        return FALSE;
    }

    // Launch process with restricted token
    STARTUPINFOW si = { sizeof(si) };
    PROCESS_INFORMATION pi;
    WCHAR cmdLine[MAX_PATH * 2];
    swprintf(cmdLine, L"\"%s\" %s", exePath, args);

    BOOL result = CreateProcessAsUserW(
        hRestrictedToken,
        NULL,
        cmdLine,
        NULL, NULL, FALSE,
        CREATE_UNICODE_ENVIRONMENT,
        NULL, NULL, &si, &pi
    );

    FreeSid(pNetworkSid);
    CloseHandle(hToken);
    CloseHandle(hRestrictedToken);
    if (result) {
        CloseHandle(pi.hProcess);
        CloseHandle(pi.hThread);
    }
    return result;
}
```

**Requirements:**
- Process must have `SE_ASSIGNPRIMARYTOKEN` privilege (typically requires admin or specific policy)
- On GitHub Actions Windows runners, this privilege is available

### Method 2: Windows Firewall Outbound Block Rule (Simplest for CI)

Create a temporary firewall rule that blocks outbound connections for the test executable.

```powershell
# PowerShell script to create and clean up firewall rule
$ruleName = "CHIPDIP-Offline-Test-Block-$([Guid]::NewGuid())"
$testExe = "C:\path\to\chipdip-clap-worker.exe"

# Create outbound block rule
New-NetFirewallRule -DisplayName $ruleName `
    -Direction Outbound `
    -Program $testExe `
    -Action Block `
    -Enabled True `
    -Profile Any

try {
    # Run the test
    & $testExe 48000 256 -6 tone
} finally {
    # Clean up rule
    Remove-NetFirewallRule -DisplayName $ruleName
}
```

**Advantages:**
- No special privileges required
- Works on all Windows versions with firewall enabled
- Easy to implement in CI scripts

**Considerations:**
- Requires Windows Firewall service running
- Rule cleanup must be in finally block
- May not block if firewall is disabled

### Method 3: Job Object with Network Rate Control (Windows 8+)

Use a Job Object to restrict network access for the test process and its children.

```cpp
#include <windows.h>
#include <jobapi2.h>

BOOL LaunchInNetworkIsolatedJob(LPCWSTR exePath, LPCWSTR args) {
    HANDLE hJob = CreateJobObjectW(NULL, L"CHIPDIP-Offline-Test-Job");
    if (!hJob) return FALSE;

    // Configure job to limit network rate to 0 (effectively blocking)
    JOBOBJECT_NETWORK_RATE_CONTROL_INFORMATION netInfo = {};
    netInfo.MaxNetworkRate = 0;  // Zero rate = no network
    netInfo.ControlFlags = JOB_OBJECT_NETWORK_RATE_CONTROL_ENABLE |
                           JOB_OBJECT_NETWORK_RATE_CONTROL_MAX_RATE;

    if (!SetInformationJobObject(hJob, JobObjectNetworkRateControlInformation, &netInfo, sizeof(netInfo))) {
        CloseHandle(hJob);
        return FALSE;
    }

    // Launch process suspended, assign to job, then resume
    STARTUPINFOW si = { sizeof(si) };
    PROCESS_INFORMATION pi;
    WCHAR cmdLine[MAX_PATH * 2];
    swprintf(cmdLine, L"\"%s\" %s", exePath, args);

    if (!CreateProcessW(NULL, cmdLine, NULL, NULL, FALSE,
                        CREATE_SUSPENDED, NULL, NULL, &si, &pi)) {
        CloseHandle(hJob);
        return FALSE;
    }

    if (!AssignProcessToJobObject(hJob, pi.hProcess)) {
        TerminateProcess(pi.hProcess, 1);
        CloseHandle(pi.hProcess);
        CloseHandle(pi.hThread);
        CloseHandle(hJob);
        return FALSE;
    }

    ResumeThread(pi.hThread);
    CloseHandle(pi.hProcess);
    CloseHandle(pi.hThread);
    CloseHandle(hJob);
    return TRUE;
}
```

**Requirements:**
- Windows 8 / Server 2012 or later
- Job object support

## CI Integration

For GitHub Actions Windows runners, the recommended approach is **Method 2 (Firewall Rule)** because:
1. No admin privileges needed beyond what the runner provides
2. Simple PowerShell implementation
3. Reliable cleanup with try/finally
4. Works with the existing CI infrastructure

Example workflow integration:

```yaml
- name: Run offline plugin test (Windows)
  if: runner.os == 'Windows'
  shell: pwsh
  run: |
    $worker = "$env:RUNNER_TEMP/worker-clap/chipdip-clap-worker.exe"
    $ruleName = "CHIPDIP-Offline-Test-Block-$([Guid]::NewGuid())"
    New-NetFirewallRule -DisplayName $ruleName -Direction Outbound -Program $worker -Action Block
    try {
      node qa/offline-test/verify-offline.cjs
    } finally {
      Remove-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue
    }
```

## Linux Equivalent (for reference)

```bash
# Linux network namespace isolation
unshare -n ./chipdip-clap-worker 48000 256 -6 tone

# This creates a new network namespace with:
# - No network interfaces (not even loopback)
# - No routing table
# - Complete network isolation
# - Requires root or CAP_SYS_ADMIN (available in GitHub Actions Ubuntu)
```

## Test Verification

The offline plugin test verifies:
1. ✓ Audio output matches golden reference (bit-exact gain)
2. ✓ Automation/parameters work correctly
3. ✓ State save/load round-trip (via CLAP state extension)
4. ✓ Multiple sample rates (44.1k, 48k, 96k)
5. ✓ Multiple block sizes (64-1024)
6. ✓ Silence mode produces silence
7. ✓ Invalid requests rejected
8. ✓ Results deterministic across runs

The test uses the existing trusted CLAP worker (`native/host-tests/clap_worker.cpp`) which:
- Loads only repository-fixed fixture paths
- Never loads user paths or external plugins
- Validates all host callbacks
- Performs bit-exact audio comparison
- Tests parameter automation, state save/load, and profile measurement