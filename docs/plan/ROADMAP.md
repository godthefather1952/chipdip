# Roadmap — waves, phases and gates

Waves are execution order. Phases are acceptance milestones. A wave does not change the permanent scope in [`../master-plan-v4/REQUIREMENTS.md`](../master-plan-v4/REQUIREMENTS.md); it is simply the next coherent batch of work.

## Current wave

### Wave 24 — Creator Beta consolidation

**Goal:** land the accepted Creator/Studio, DSP, security and telemetry work on one exact source, then produce an unsigned Windows development installer.

| Candidate | Exact SHA | State |
|---|---|---|
| Master plan + plan docs | `a18f792` | ready to land (0 behind `develop`) |
| Creator Windows wave 4 | `c9959c3` | integration candidate; absorbs 54 branches |
| Production distribution | `54a7f06` | replay onto wave 4 |
| D10 real FFT | `c017a0e` | inside wave 4 |
| Studio consolidation | `5bd7eed` | inside wave 4 |
| AD Linux isolation | `018fa56` | inside wave 4 |
| AL standalone RMS | `1d14d92` | inside wave 4 |

**Exit gate:** full existing Windows/Linux workflow scope green on the exact integrated SHA; unsigned installer built from that SHA; relocated install and native audio verified. No signing, publish, macOS installer or `develop`/`main` promotion without the applicable original gates.

## Next waves

### Wave 25 — DSP catalog

Integrate the domain DSP branches that sit outside wave 4:

- `track/dsp-02-core-dynamics`
- `track/dsp-04-graph-modules`
- `track/dsp-06-distortion`
- `track/dsp-07-modulation`
- `track/dsp-10-convolution`
- `track/dsp-11-pitch-engine`
- `track/dsp-12-vocal-fx`
- `track/dsp-13-instruments`
- `track/dsp-14-midi-voices`

**Exit gate:** each module has independent golden and defect tests, the 60-ID catalog mapping is reconciled, and registration/performance gates pass. D10 keeps the 2500/10000 ns budgets.

### Wave 26 — Production hardening

Integrate production QA and security work:

- `track/production-daw-qa`
- `track/production-performance`
- `track/production-security-recovery`
- `track/production-readiness-integration`

**Exit gate:** DAW evidence intake, performance traces, malformed-state recovery and the security matrix pass on declared platforms. Distribution remains unsigned development output until signing is explicitly approved.

### Wave 27 — Creator leftovers

Graph document/persistence, proposal v2 provider, template search and layout v3, plus the remaining w01–w07 slices that are not already in wave 4.

## Phases

| Phase | Scope | Status |
|---|---|---|
| 1 — Windows MVP | Desktop shell, project schema, native render, local AI, export | Working development draft; exit gate open |
| 2 — Creator Beta | Graph/recovery, layout editing, templates, measurement, exports | Foundations implemented; consolidation active |
| 3 — Intelligence + advanced DSP | Safe hosting, profiling, sound matching, full catalog | Partial; active |
| 4 — Production | DAW matrix, performance, security, installers, signing | Foundations, not release-ready |
| 5 — Commercial/extension | Branding, manuals, licensing, marketplace | Deferred; do not expand scope |

Detailed requirement status: [`../master-plan-v4/REQUIREMENTS.md`](../master-plan-v4/REQUIREMENTS.md) and the machine-readable [`requirements.csv`](requirements.csv).

## How a wave is accepted

1. The wave candidate is built from the current `develop` and contains only reviewed commits.
2. The full required CI matrix is green on the exact SHA.
3. Any real defects are fixed; tests are never waived.
4. `STATUS.md` records the SHAs, CI runs, scope and known limits.
5. The wave is tagged, merged to `develop`, and its source branches are archived.

No wave is "done" because CI is pending. Pending is pending.
