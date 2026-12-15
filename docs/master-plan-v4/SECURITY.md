# Security, privacy and authorized execution

Master Plan V4 · planning baseline · 2026-12-06

Security prerequisites are not deferred to production. No changes to main, credentials, paid services, releases or signing without authorization.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Security controls
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| SEC-001 | Local-first privacy and least privilege | 1 | P | CORE-003 | No private user data in Git/logs; consent for external transfer |
| SEC-002 | Narrow IPC, sender and payload validation, renderer isolation | 1 | P | CORE-006 | Reject malformed, oversized, unauthorized IPC and remote navigation |
| SEC-003 | Realtime audio callback and bounded native resource safety | 1 | N | DSP-SYS-004 | No blocking/allocations in callback; deadline/resource tests |
| SEC-004 | Safe file/bundle/asset import and private temporary storage | 1 | P | PROJECT-002 | Bounds, path containment, symlink and malformed-file tests; cleanup |
| SEC-005 | Data rights, provenance and explicit upload/training consent | 3 | P | KNOWLEDGE-001 | Only authorized reference data; consent log and deletion; no license bypass |
| SEC-006 | Untrusted AI code/build isolation and human approval gates | 1 | N | AI-010; CODE-002 | No secret access, arbitrary execution or network by default; hostile fixture tests |
| SEC-007 | Credential storage, redaction, rotation and paid-provider controls | 1 | P | AI-004 | Secrets never in repo or renderer; unauthorized billing actions rejected |
| SEC-008 | Supply chain: reviewed pins/digests, licenses and dependency audit | 1 | P | EXPORT-002 | Verified artifacts, license notices and scan; record exceptions |
| SEC-009 | OS-enforced third-party plugin sandbox and process-tree containment | 3 | B | HOST-004 | Per-OS FS/network/CPU/memory/process limits with hostile owned fixture; no user binaries until passed |
| SEC-010 | Recovery, audit and security regression suite | 4 | N | QA-007; PROJECT-004 | Crash recovery, access-control regressions and redacted logs |
## Current safeguards and limitations
Electron sandbox/context isolation, no Node integration, narrow validated IPC; native no-shell subprocesses with time/output bounds; metadata-only intake; trusted CLAP fixtures; fixed loopback AI endpoints; synthetic cloud prompts. Process separation and Docker internal networks are not a production native-plugin sandbox. Image/model tags remain mutable. OpenCode combined failure does not justify removing restrictions. A reported zero inference cost is not billing enforcement. Cloud runner tests do not authorize paid resources or persistent deployment. Local model service is assumed trusted; no customer service bundling/authentication yet.
