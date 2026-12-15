# CHIPDIP — streamlined build plan (daily execution brief)
**Goal:** create a real audio plugin from an idea, edit its sound and appearance, audition it, export it, and load it into a DAW. Keep the complete Master Plan V4 as permanent scope. Use this short brief to decide what to implement, not to delete requirements.

## Current baseline
v0.4.0-alpha.3, develop `9115d37`. Windows/macOS/Linux regression tests passed. Direct Ollama live inference passed. Combined OpenCode + Ollama failed. Eleven DSP prototypes, serial editor, local presets, measured profiles, WAV A/B implementation and trusted CLAP fixture tests exist. No native user-project export or verified visual layout editor yet. Desktop e2e/packaging still unverified. See DEVELOPMENT_STATUS.md for evidence.

## Next build cycle — three lanes, one integration gate
| Lane | Build now | Done when |
|---|---|---|
| A — AI | Inspect failed OpenCode job, fix local-only connection; keep direct Ollama working. Validate simple and multi-stage prompts. | Real model creates valid project, renders measured audio; no hosted key/paid fallback. If OpenCode remains blocked, mark it and use direct Ollama for creation. |
| B — Creator | Persist layout canvas; text/colors, knobs/sliders, stable parameter binding, undo/save/reopen. Connect generated draft and native audio preview. | User edits a real bound control and hears measured change; project restores; desktop smoke passes. |
| C — Export | Pin native framework; build owned gain VST3 fixture; generate native source from project; compile native UI + DSP; validator/host test. | Actual binary and source, -6 dB parity, automation/state round-trip, offline runtime. |

Work on independent lanes concurrently only when execution resources actually permit. Otherwise batch compatible changes. Merge via one integrator after required three-OS regression green. Security gates apply now. No arbitrary imported plugin execution, no paid fallback, no main/release changes.

## Six delivery batches after baseline
| Batch | Build order | Exit gate |
|---|---|---|
| 1. Working creator MVP | AI lane + layout lane + VST3 export lane, desktop e2e and unsigned dev packages | Prompt/manual project -> editable UI -> WAV preview -> actual native plugin -> validator/owned host measurement; save/reopen and offline operation. |
| 2. Practical studio beta | Multi-parameter DSP, graph/parallel, undo/history, audio/MIDI, code editor, CLAP/AU/standalone, templates | Real workflows across supported targets, with tests and no mock features. |
| 3. Intelligence and advanced DSP | Async sandboxed host, authorized presets/parameter sweeps, evidence library, original sound matching, expand all 60 modules, optional neural modeling | Security first; repeatable reference measurements and held-out objective matching, full module quality gates. |
| 4. Engineering scale | Agent roles, automation/repair, provider choice, performance and advanced UI/DSP quality (start compatible parts earlier) | Scoped real agent tasks, bounded resources, safe provider choice, reproducible native output. |
| 5. Production hardening | Actual DAW matrix, migrations/recovery, installers/updates, accessibility, security/performance, approved signing | All applicable release gates pass, documented supported platforms and limitations, explicit release approval. |
| 6. Commercial tools LAST | Branding extras, manuals/mockups, preset packaging, marketing, optional licensing, marketplace/extension ecosystem | User-approved scope, rights/security checks and only evidence-backed claims. |

Batch numbers guide daily work; full-plan phases are acceptance milestones, not a rule to delay independent tasks. Do not wait for 60 DSP modules or full reference analysis to export the first gain plugin. Do not delay sandbox prerequisites or license compliance. Optional commercial/extension work is last.

## Daily engineering loop
1. Read current develop SHA and exact CI. Pending -> don't duplicate; failure -> inspect logs and repair required gate. Independent track branch work can continue without merging.
2. Pick the largest coherent next slice with a concrete acceptance test. Check stable requirement IDs in REQUIREMENTS.md; implement code and tests, not repeated planning.
3. Commit with expected-head lease; run/check exact CI and relevant real inference/native/GUI/export tests. Report implemented vs verified, SHA/build links, blocker and next slice.
4. Once current gate passes, move straight to the next eligible work batch. No unsupported work promises, paid resources, signing, publishing or automatic resumption of paused updates.

## MVP acceptance checklist
- [ ] Real local AI generates a valid draft; manual edits also work.
- [ ] Persistent layout with a native parameter-bound control; undo/save/reopen.
- [ ] DSP processing and local audio A/B in actual desktop session.
- [ ] Portable original native C++ source and compiled VST3 plugin on declared targets.
- [ ] Native validator/trusted host proves processing, automation, state and offline operation.
- [ ] Windows/macOS development packages actually built and launched; Linux regression green.
- [ ] Known security and quality constraints documented; no unverified external hosting or release claim.

MVP is a development checkpoint, not a commercial release. Full-release acceptance remains in MASTER_PLAN.md. Do not estimate overnight completion or measure overall progress by counting roadmap rows.
