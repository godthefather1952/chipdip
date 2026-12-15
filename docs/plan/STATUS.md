# Status — verified snapshot

**Snapshot date:** 2026-12-14 (generated from repository refs)
**Source of truth:** this file records exact evidence. Update it only from live CI and build results.

## Repository

| Item | Value |
|---|---|
| Default branch | `main` (baseline only) |
| Trunk | `develop` @ `ea028141e93bc029cce458f35bc4dababdf4f3f0` |
| Remote branches | 212 |
| Merged into `develop` | 87 |
| Unmerged | 123 |
| — already inside wave 4 | 54 |
| — outside every candidate | 68 |
| Tags / releases | none |
| Branch protection | none |

## Current candidates

| Candidate | SHA | Ahead / behind `develop` | Notes |
|---|---|---|---|
| Plan docs | `a18f792` | +6 / 0 | Ready to land |
| Creator Windows wave 4 | `c9959c3` | +101 / 0 | Integration candidate; absorbs 54 branches |
| Production distribution | `54a7f06` | +5 / 0 | Not a descendant of wave 4; replay required |

## Last recorded CI evidence

From the amended progress ledger (these are recorded results, not a fresh run):

- 110/115 scoped workflows successful across nine recent checkpoints; five unsuccessful.
- Windows wave 2 `252eda07`: 19/19 scoped workflows.
- Wave 4 `c9959c3`: 19 workflows, 52 required jobs reported green in the installer source build; AUv2 deferred.
- D10 packed real FFT `c017a0e`: functional gates green; Linux convolution measured 3149.49 ns/stereo frame against a 2500 ns budget.
- Known failures: Windows process-enumeration timeout, Windows toolchain configure timeout, Linux Electron startup timeout, and the combined OpenCode + Ollama live inference path.

**Do not interpret any of the above as a release.** No signing, notarization or physical DAW acceptance is claimed.

## Open gates

1. Land the plan and wave 4 on `develop`; replay production distribution.
2. Resolve the D10 performance budget without weakening numerical, tail, allocation or defect tests.
3. Complete the plugin telemetry and live spectrum work; separate host thread from audio callback.
4. Complete Windows filesystem/network containment; external binary execution stays denied.
5. Build and verify an unsigned Windows installer from the exact accepted SHA; test relocated install and FL Studio.
6. Enable branch protection and required checks on `develop` and `main`.

## Status vocabulary

| Mark | Meaning |
|---|---|
| `V` | Verified for the stated scope |
| `I` | Implemented, more acceptance evidence required |
| `P` | Partial / prototype |
| `B` | Blocked or failed gate |
| `N` | Not implemented |
| `O` | Proposed / optional |

A passing unit test is not end-to-end acceptance. Pending CI is pending, not green.
