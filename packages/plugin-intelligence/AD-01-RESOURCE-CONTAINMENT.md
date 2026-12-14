# AD.01 — Windows owned fixture resource containment candidate

Existing Job Object helper reused as a separate test-only target. The normal compiler helper retains its original flags. The new target constrains active processes to one, process committed memory to 128 MiB, and process user CPU time to two seconds; the existing kill-on-close flag remains. CTest exercises harmless child creation, memory commit, CPU-bound behavior and successful repository-owned CLAP measurement. No installed app resource or external executable path is exposed.

This is partial evidence only, not a complete security sandbox. Filesystem isolation, network isolation, restricted token / inherited handle audit, verified identity, descendant cleanup under crash/cancellation, Linux/macOS containment and consent integration remain unresolved. All user-supplied binary execution stays denied by reference-policy.cjs. Exact Windows CI evidence is required before accepting this increment.
