# Develop acceptance: Windows and Linux first

Owner-approved policy, 2026-12-07. This supersedes the former 16-workflow / 65-job full-platform promotion rule. macOS/AUv2 verification is deferred, not waived or removed.

## Exact-SHA push gate

The acceptance branch must end in `-integration` or `-gate`. Require the latest **push** run of each listed workflow on that exact commit, with every listed job completed successfully (no Linux/Windows skips, cancellations, missing or failed jobs). Do not count successful jobs from another SHA. Manual runs are separate optional platform evidence and must not supersede push-gate runs. Scope jobs are required wherever present; ci-scope.cjs continues to run all scoped checks on integration/gate/develop. The macOS-only AUv2 job in native-formats-compilation may be skipped on push; it is not a Linux/Windows job.

| Workflow file | Required jobs | Count |
| --- | --- | ---: |
| ci.yml | actionlint; test (Windows, Linux) | 3 |
| desktop-qa.yml | designer (Windows, Linux) | 2 |
| vst3-export.yml | scope; editor-native (Windows, Linux); golden-native (Windows, Linux); vst3-native (Windows, Linux × gain, time, mixed) | 11 |
| vst3-windows-editor.yml | scope; windows-editor-host | 2 |
| clap-linux-editor.yml | scope; native-editor | 2 |
| clap-windows-editor.yml | scope; native-editor | 2 |
| toolchain.yml | scope; probe (Windows, Linux) | 3 |
| build-worker.yml | scope; worker (Windows, Linux) | 3 |
| clap-compilation.yml | scope; compile (Windows, Linux) | 3 |
| vst3-compilation.yml | scope; vst3-native (Windows, Linux) | 3 |
| native-formats-compilation.yml | scope; standalone (Windows, Linux) | 3 |
| sdk-integrity.yml | verifier (Windows, Linux) | 2 |
| packaged-resources.yml | package-inventory (Windows, Linux) | 2 |
| standalone-export.yml | standalone (Windows, Linux) | 2 |
| npm-security.yml | audit | 1 |
| vendor-miniaudio.yml | verify | 1 |
| clap-gui-queue.yml | queue | 1 |
| ai-live.yml | ollama; opencode | 2 |
| **Total** | **18 workflows** | **48** |

The former acceptance suite contributes 13 workflows / 41 required jobs. The other five workflows already run on develop (some previously path-filtered), and are now explicit pre-promotion requirements. Historical/special-purpose workflows that do not run on develop remain outside this gate.

## macOS follow-up

Use workflow_dispatch on the exact promoted revision's preserved track branch (or develop while it points to that SHA). Mixed-platform workflows retain their original full matrices on dispatch; AUv2 export and the two macOS editor workflows are dispatch-only. The integrated AUv2 job is dispatch-only. No macOS test body, target, architecture, or packaging check is removed. Manual mixed-platform concurrency is separate from push checks. Record exact-SHA evidence for later macOS certification; do not present a Linux/Windows-only batch as macOS-certified.

Pushes to main also use the Windows/Linux-first matrix. Before any future release, manually dispatch the retained macOS/AUv2 verification workflows on the exact proposed release SHA and require successful Intel/ARM, macOS editor, native export and packaged-resource evidence. This deferral applies only to develop acceptance, not release certification.

| Batch | macOS status | Promotion SHA |
| --- | --- | --- |
| BC09-02 | macOS/AUv2 verification deferred | 87d430dc7ffc2a12eb04409391281ed4b031f503 |
| BC09-03 | macOS/AUv2 verification deferred | 4a68ac38a8910108b2aae5f4fd14227c34bc8f03 (combined) |
| BC09-04 | macOS/AUv2 verification deferred | 4a68ac38a8910108b2aae5f4fd14227c34bc8f03 (combined) |

Update the ledger with the actual promoted SHA and later macOS evidence. Do not change a frozen gate commit merely to update its acceptance record; carry the record in the next integration checkpoint or a separately gated follow-up. Develop promotions are fast-forward only. No main, release, signing or force-push changes.
