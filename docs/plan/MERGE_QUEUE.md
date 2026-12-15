# Merge queue

Ordered landing plan. Regenerate the raw data with `scripts/branch-inventory.sh`; this file is the human-readable queue. Counts are from the inventory snapshot of 2026-12-14.

## Queue

| # | Source | Target | State | Gate |
|---|---|---|---|---|
| 1 | `docs/master-plan-progress-20261214` (`a18f792`) | `develop` | +6 / 0 — ready | Docs review; no code change |
| 2 | `track/creator-windows-wave4-integration` (`c9959c3`) | `develop` | +101 / 0 — candidate | Full Windows/Linux matrix on exact SHA |
| 3 | `track/production-distribution` (`54a7f06`) | `develop` | replay onto #2 | Installer recipe + relocated install |
| 4 | `wave/25-dsp` (new) | `develop` | build from #2 | DSP golden/defect/performance gates |
| 5 | `wave/26-production` (new) | `develop` | build from #3 | DAW, performance, security matrix |
| 6 | `wave/27-creator` (new) | `develop` | build from #2 | Graph, proposal v2, templates |
| 7 | Archive pass | `archive/2026-12/*` | after #2–#6 | Tag each retired branch |

## Step 1 — land the plan

```sh
git fetch origin
git switch -c docs/plan-contribution-system origin/docs/master-plan-progress-20261214
# add the contribution system (this branch), then:
git push -u origin docs/plan-contribution-system
gh pr create --base develop --title "docs: central contribution plan" --fill
```

This branch already contains `develop` plus the Master Plan V4 set. Once merged, set `develop` as the default branch.

## Step 2 — land wave 4

Wave 4 already contains wave 2, wave 3, the consolidated integration and the studio consolidation. Landing it absorbs **54** of the 123 unmerged branches at once.

```sh
gh pr create --base develop --head track/creator-windows-wave4-integration \
  --title "wave 24: Creator Beta consolidation" --fill
```

Required evidence before merge: the full existing Windows/Linux workflow scope green on `c9959c3` (or its exact rebased head), including offline export, security, SDK, packaged inventory, standalone and local AI. Do not treat missing workflows as green.

## Step 3 — replay production distribution

`production-distribution` is **not** a descendant of wave 4; it was built from the older consolidated source `d795381`. Replay its three installer commits onto the new trunk:

```sh
git switch -c wave/24-installer origin/develop   # after step 2 merges
git cherry-pick 54a7f06 44ce3df cf8c469          # newest-first; resolve in order
npm test
```

Then build the unsigned installer from the exact new head and verify a relocated install.

## Step 4 — wave 25 (DSP)

Create `wave/25-dsp` from the post-wave-4 `develop` and integrate:

```
track/dsp-02-core-dynamics
track/dsp-04-graph-modules
track/dsp-06-distortion
track/dsp-07-modulation
track/dsp-10-convolution
track/dsp-11-pitch-engine
track/dsp-12-vocal-fx
track/dsp-13-instruments
track/dsp-14-midi-voices
```

Check for patch equivalence first: `git cherry origin/develop <branch>`. If every line is `-`, the work is already on the trunk.

## Step 5 — wave 26 (production)

```
track/production-daw-qa
track/production-performance
track/production-security-recovery
track/production-readiness-integration
```

## Step 6 — wave 27 (creator leftovers)

```
track/creator-graph-document
track/creator-graph-persistence
track/creator-proposal-v2-provider
track/creator-templates-layout-v3
track/w03-catalog-integration
track/w02-graph-editor
```

Plus any w01–w07 slice that `git cherry` proves is unique.

## Bucket summary

| Bucket | Count | Action |
|---|---|---|
| Merged into `develop` | 87 | Tag `archive/pre-consolidation`, delete after one wave |
| Inside wave 4 | 54 | Retire after step 2 |
| Production distribution | 1 | Step 3 |
| Outside every candidate | 68 | Triage below |

### The 68 outside every candidate

| Family | Count | Branches | Disposition |
|---|---|---|---|
| DSP | 9 | `dsp-02`, `dsp-04`, `dsp-06`, `dsp-07`, `dsp-10`–`dsp-14` | Wave 25 |
| Production | 4 | `production-daw-qa`, `-performance`, `-security-recovery`, `-readiness-integration` | Wave 26 |
| Wave scratch | 14 | `w01-layout-capabilities`, `w02-graph-editor`, `w03-catalog-integration`, `w03-d02-core-reconcile`, `w03-d06-oversampling-perf`, `w03-d07-modulation-repair`, `w03-d10-convolution-{budget-repair,perf}`, `w04-compact-intent`, `w04-w07-desktop-controls`, `w05-coherent-measurements`, `w06-component-presets`, `w07-graph-save-fault`, `w07-source-snapshot` | Patch-id triage; promote unique, archive rest |
| Creator | 4 | `creator-graph-document`, `creator-graph-persistence`, `creator-proposal-v2-provider`, `creator-templates-layout-v3` | Wave 27 |
| Agent | 5 | `agent-07`, `agent-08`, `agent-09`, `agent-10`, `agent-12` | Fold into wave 25/27 |
| Repair | 4 | `repair-a8-hit-target`, `repair-a10-eq`, `a8-designer-hit-repair`, `a10-graphic-eq-fixture-repair` | Cherry-pick or archive |
| Build | 4 | `bc01-toolchain`, `bc02-build-worker`, `bc07-sdk-integrity`, `bc08-packaging` | Archive (superseded) |
| Standalone | 2 | `standalone-win32`, `standalone-window` | Archive after wave 4 check |
| CLAP / macOS / VST3 | 4 | `clap-macos-editor`, `clap-macos-integration`, `macos-editor-interaction`, `vst3-hidpi` | Archive |
| Phase 1 | 2 | `phase1-evidence-8f05be2`, `phase1-windows-integration` | Archive (superseded) |
| Docs | 3 | `docs/master-plan-amended-20261213`, `docs/master-plan-progress-20261214`, `briefs-v5` | Land docs; archive briefs |
| Diagnostics | 2 | `diagnostic/bc09-00-au-discovery-scratch`, `diagnostics/connector-write-test-20261206` | Delete |
| CI / security | 2 | `ci-concurrency`, `npm-security` | Archive |
| BC09 | 2 | `bc09-02-historical-capture-scratch`, `bc09-02-historical-capture-fix-scratch` | Archive (duplicate tips) |
| Other | 8 | `au-shared-pcm-asset-scratch`, `auv2-source`, `catalog-utilities-scratch`, `match-owned-fixtures`, `mvp-creator-evidence-integration`, `mvp-intent-offline-integration`, `native-ui-shared`, `track/briefs-v5` | Case-by-case |

## Duplicate tips

Safe to collapse to one branch:

- `bc08-integration` = `bc08-negtest`
- `bc09-04-modulation-scratch` = `bc09-04-windows-linux-integration`
- `bc09-ci-cleanup` = `bc09-ci-integration`
- `ci-runner-policy-integration` = `ci-runner-policy-scratch`
- `bc09-02-historical-capture-scratch` = `bc09-02-historical-capture-fix-scratch`
- `develop` = `creator-studio-integration` = `dsp-catalog-v4-integration` = `mvp-packaged-process-identity-integration`

## Archive procedure

```sh
git tag archive/2026-12/<name> origin/track/<name>
git push origin archive/2026-12/<name>
git push origin --delete track/<name>
```

Never delete an unmerged branch without its tag. `evidence/*` and `archive/*` stay permanently.
