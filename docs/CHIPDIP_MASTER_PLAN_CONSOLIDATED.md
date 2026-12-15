# CHIPDIP — Consolidated Amended Master Plan

**Edition:** V4 consolidated + December 13, 2026 engineering amendments (AD–AO).  
**Repository:** https://github.com/godthefather1952/chipdip  
**Status:** Engineering directive and historical source archive, not a release approval.  
**Evidence cutoff:** December 13 local / December 14 UTC, 2026, latest inspected CI results in this conversation.

## How to use this document

This is a single-file compilation of the complete twenty-document committed V4 planning package, all 49 Markdown documents at the Windows wave-2 checkpoint (including repository engineering and QA records), two later contract versions, and the exact bodies of issues #8–#23. The opening amendment is the current working instruction. Historical requirements and source text are retained, not silently deleted or falsely checked off. Older status counts, branch ownership instructions, deadlines, plans and checkbox states are historical; use the current amendment and live exact-SHA evidence first. Relative references in archived text are preserved and may refer to their original source directories. This document does not itself change the running application.

## Part I — Current controlling amendment

### 1. Mission and product definition

Build one integrated desktop application in which a musician can generate, design, test and export an independently functioning native audio plugin without writing code. Three product stages remain: Windows working MVP; complete creator workflows and validated native export; advanced intelligence, measurement, reconstruction, and professional visual editing. Keep the entire V4 requirement set, 60 permanent DSP IDs, and the eventual cross-platform roadmap. The immediate platform priority is Windows; Linux remains an automated test target and macOS/AUv2 is explicitly deferred for Windows-only acceptance, not declared passed.

The two newly prioritized differentiators are the Intelligence Lab (authorized black-box reference analysis and independent DSP approximation) and the Visual Design Studio (Canva/Figma-style interaction and original, editable native plugin interfaces). The integrated workflow is: user supplies an authorized reference or describes a goal → capture measured behavior or analyze an authorized screenshot → generate a validated original DSP recipe and editable layout → review and edit → compare native audio against reference → export VST3/CLAP/standalone (AUv2 on a later verified macOS gate). No exact source recovery, license bypass, unauthorized redistribution, hidden external uploads or claims of exact reconstruction.

### 2. Repository and execution discipline

- Flexible ownership is now explicitly allowed. Reassign work to the next available engineering capacity; preserve established schemas, stable IDs, shared file contracts and a single integrator.
- Prefer isolated branches for independently testable increments; avoid writing to branches already under validation. Base each increment on the exact relevant verified checkpoint, inspect ancestry, and document conflicts rather than duplicating an existing implementation.
- No paid resources, signing, release publication or main changes without authorization. Keep develop promotion subject to the applicable accepted integration contract and expected-head fast-forward. A Windows-focused checkpoint with deferred macOS jobs is not full cross-platform acceptance.
- Preserve zero real-time allocation/locking/I/O, bounded memory, deterministic state/automation, source integrity, SDK pinning, native tests and old-project compatibility. Do not weaken existing golden or performance acceptance merely to turn CI green.
- Reuse live CI. Retry only demonstrated transient failures or affected jobs; inspect failures and fix actual defects. Distinguish issue creation, code committed, CI running, feature verified, integrated, packaged and physical DAW accepted. No agent or background execution claim without actual execution.
- Maintain issues #8 (Windows consolidation), #9 (Creator), #10 (Intelligence), and #11 (new wave) as acceptance ledgers. Each child issue records exact SHA, branch, run links, applicable job results, skipped/failed tests, limitations, and next action.

### 3. Current integration checkpoint and evidence

| Checkpoint | Exact abbreviated SHA | Observed workflow result / limitation |
|---|---|---|
| develop | ea028141 | Not advanced during this conversation |
| Creator + A8 | 26142aa | 19/19 workflows successful |
| 59-kind catalog | 5e6a1c9 | 19/19 workflows successful; not 60/60 |
| Windows consolidated creator | d795381 | 19/19 workflows successful |
| Windows wave 2 | 252eda07 | 19/19 scoped workflows successful; 84 commits ahead of develop, zero behind at audit; AUv2 job skipped by Windows policy |
| Graph recovery | f8ee4a2 | 12/12 scoped workflows successful |
| A7 graph runtime reconciliation | 5dea47c | 12/12 scoped workflows successful |
| Offline exports A3 | d520db7 | 13/13 scoped workflows successful |
| Template search | 31281d7 | 12/12 scoped workflows successful |
| Graph-save fault recovery | a6405ff | 12/12 scoped workflows successful |
| W01 layout capabilities | 73c57fa1 | 12/12 scoped workflows successful |
| W01 selection/accessibility | 24caf966 | 12/12 scoped workflows successful |
| Canva-style editor | ada6b74e | 12/12 scoped workflows successful |
| W04 compact AI intent | 66b53230 | 12/12 scoped workflows successful; feature-specific live acceptance still required |
| W05 coherent measurement | 40fe0366 | 12/12 scoped workflows successful |
| W06 component presets | 7cc23a3a | 12/12 scoped workflows successful |
| W07 source snapshots | 3d605d37 | 12/12 scoped workflows successful |
| Reference policy | d86d4efd | 12/12; data contract only, external execution disabled |
| Owned impulse profile | 1e352080 | 12/12; synthetic capture analysis, not external acquisition |
| Owned lowpass fit | d9d098db | 12/12; bounded mono one-pole fit, not complex plugin reconstruction |
| D10 convolution optimization repair | 47f9699 | 12/12 successful after optimization; still isolated, needs integrated evidence |
| W05 latency/loop QA repair | 4a6346b | 10/12 successful; remaining desktop and Windows build-cancel failures |
| AH.01 comparison metrics | 0423642 | 11/12 successful; two OS jobs fail one exact floating-point assertion |

Evidence: Windows wave-2 [desktop QA](https://github.com/godthefather1952/chipdip/actions/runs/49179443338), [AI live smoke](https://github.com/godthefather1952/chipdip/actions/runs/49179443389), [offline export](https://github.com/godthefather1952/chipdip/actions/runs/49179443363), [regression](https://github.com/godthefather1952/chipdip/actions/runs/49179443375). Dedicated offline export passed both Windows and Linux. Ordinary regression skips the separately executed offline test; Windows-specific symlink privilege and signal containment tests require applicable evidence. The previously produced installer is not evidence of the newest candidate; a new installer and physical Windows/FL Studio test remain outstanding.

### 4. Current defects and immediate execution order

1. AH.01: Windows and Linux CI fail the exact assertion expected 1, actual 1.0000000000000002. The analytical result differs by floating-point rounding. Repair the assertion with a narrowly justified machine-precision comparison while retaining the exact zero and deliberately incorrect fit tests. Run relevant test and inspect CI. [Failed run](https://github.com/godthefather1952/chipdip/actions/runs/49192587558).
2. W05: zero-latency status was reconciled but invalid loop-region checkbox intentionally returns to unchecked, so Playwright check() fails before the desired rejection assertion; use an interaction that permits rejection, then assert state/status and verify valid loop transport. Independently investigate Windows real-CMake cancellation with live descendant; do not waive process containment. [Desktop failure](https://github.com/godthefather1952/chipdip/actions/runs/49190860176), [regression failure](https://github.com/godthefather1952/chipdip/actions/runs/49190860169).
3. D10: prior Linux performance measurement 2816.38 ns/stereo frame exceeded 2500 ns budget at 192 kHz, 8192 taps. Finite complex multiplication optimization at 47f9699 passed 12 scoped workflows; preserve budget, long impulse/tail, mutation, allocation and numerical tests when consolidating.
4. Consolidate independently green creator, graph, catalog, local AI, components, offline and source snapshot work into one candidate. Establish feature-specific tests on exact integrated source; preserve W01–W07 original acceptance.
5. Advance the AD–AO wave in parallel with stability work; do not block fixture-only intelligence on external hosting or editor prototype work on native asset support.
6. Build the dedicated unsigned Windows installer from an accepted candidate, retain hashes/manifest and artifact, test relocated installation, audio and native export, then run physical FL Studio compatibility. Do not declare skipped platform jobs, installer or human DAW tests green.

### 5. New wave AD–AO — full engineering allocation

Parent: [#11](https://github.com/godthefather1952/chipdip/issues/11). All 12 child issues have been created. Detailed task bodies are archived in Part IV. AH is the first implemented increment; all other new task issues remain open engineering assignments, not already-running agents. Existing code can satisfy portions of tasks only after evidence is linked.

| Batch | Issue | Track | Priority | Current readiness |
|---|---:|---|---|---|
| AD | #12 | Secure hosting | P0 | Trusted-fixture containment work ready; user binary execution blocked |
| AE | #13 | Parameter discovery / sweeps | P0 | Owned fixture metadata and deterministic sweep planner ready |
| AF | #14 | Advanced audio profiling | P0 | Analytic impulse, dynamics, distortion and modulation fixtures ready |
| AG | #15 | AI multi-stage DSP reconstruction | P1 | Local bounded recipe/optimization prototype ready; full measured inputs depend on AF/AH |
| AH | #16 | Reference matching / scoring | P0 | AH.01 committed, CI failing floating-point test; spectral and held-out evaluation work pending |
| AI | #17 | Expanded canonical layout schema | P0 | Schema, migration, stable element IDs and native capability contract ready |
| AJ | #18 | PNG/SVG assets and typography | P1 | Isolated safe asset prototype ready; integrated layout depends on AI |
| AK | #19 | Advanced controls | P1 | Geometry and gesture prototype ready; new persisted elements depend on AI |
| AL | #20 | Live displays | P1 | Offline measurement-backed components ready; RT telemetry requires native validation |
| AM | #21 | AI screenshot-to-interface | P1 | Authorized synthetic annotation prototype ready; local vision capability and layout dependency |
| AN | #22 | Persistent groups/styles/components | P1 | Editor prototype ready; persistent schema depends on AI |
| AO | #23 | Native visual parity and DAW verification | P0 | Baseline supported controls ready; expanded parity depends on new native capabilities |

#### Intelligence acceptance and safety

AD must provide enforceable Windows/Linux containment evidence from hostile repository-owned fixtures before arbitrary authorized external binaries are allowed: filesystem/network denial, process-tree containment, memory/CPU limits, watchdog, crash recovery and fail-closed authorization. A process boundary is not a sandbox. AE uses documented parameter APIs, stable IDs, bounds, reset/warm-up/repeat, cancellation and bounded sweeps. AF uses independent analytic references across sample rates/block sizes, measures frequency, phase, delay, stereo, dynamics, harmonics and modulation, distinguishes observation from inference, and rejects invalid samples. AG produces original editable chains from the approved registry, optionally assisted by local models and bounded deterministic fitting. AH uses independent held-out input, latency alignment, baseline comparison, signal, spectral and transient metrics, explicit uncertainty, and native export validation. No private audio, assets or plugin binaries are uploaded without consent. No proprietary source recovery, access control bypass, or unauthorized redistribution.

#### Visual editor acceptance and parity

Current canonical v1–3 layouts support validated bound knobs/sliders, integer geometry, resizing in v3, persistent v3 hidden/locked flags, global theme colors, layers, selection, smart guides, snap, zoom and editor history. Current themes: Modern, Vintage, Midnight, Minimal, Amber. Component presets: standard knob, large knob, standard slider, tall fader. The native layout planner can append missing parameters and expand native canvas; it is not an exact screenshot. Do not claim richer controls are implemented just because the desktop preview can render them.

AI establishes stable element IDs separate from parameter IDs, versioned migration, bounded persistent styles/groups and capability negotiation. AJ establishes project-local asset hashes, licensing, limits, safe SVG subset or rasterization, fonts/fallback, no external resource loads, save/reopen and native packaging. AK implements real parameter semantics, accessible gesture mapping and native widgets. AL requires calibrated offline measurement or genuine bounded allocation-free live telemetry, not fake live data. AM produces original validated editable layouts from user-authorized input, local processing by default, unknown bindings explicitly unresolved, review and rollback. AN requires bounded group hierarchy, no cycles, style tokens, reusable components and instance overrides; preserve undo and stable automation IDs. AO establishes screenshot/geometry/gesture comparison and parity of supported elements on Windows VST3/CLAP/standalone, verifies actual automation and audio, explicitly warns/rejects unsupported elements rather than silently omitting them. Full native DAW and macOS claims require separate evidence.

### 6. Remaining product stages and definitions of done

**Phase 1:** A working Windows installer; local prompt → validated project → native render → native export → offline load and processing; recoverable project state and a physical FL Studio test. Record exact versions, hashes, host and operating system. No new build artifact until actual packaging succeeds.

**Phase 2:** Complete the Creator Beta, graph and layout persistence/recovery, audio import and transport, native export, template library, Code Studio, editing and measurement features. Consolidate independently verified modules and UI changes. Preserve all original 107 Phase 2 requirement rows; use the original requirement IDs and actual integrated evidence, not broad branch counts.

**Phase 3:** Advanced DSP catalog, analysis and hosting, reference measurement and matching, AI reconstruction and advanced visual design, production hardening and documented extension paths. Preserve all original 77 Phase 3 requirement rows and optional exclusions. A 59-kind candidate is one short of the 60-ID target; resolve missing scope and validate each module. AD–AO add detail and priority, not a waiver of any original security, export or quality gate.

### 7. Continuous execution checklist

- [ ] Audit exact branch heads and avoid duplicate work.
- [ ] Repair AH.01 floating point test and W05 loop/UI acceptance; separately investigate real compiler cancellation.
- [ ] Reconcile verified D10 performance fix, 59-kind catalog, graph and creator branches.
- [ ] Start owned-fixture AD/AE/AF/AH work and AI/AO layout/export baseline independently.
- [ ] Stage AG/AJ/AK/AL/AM/AN prototypes against explicit contracts and do not advertise unsupported production features.
- [ ] Link exact evidence to #12–#23 and cross-reference #8–#11.
- [ ] Complete consolidated Windows creator acceptance, generate new installer and perform physical DAW testing.
- [ ] Run applicable full cross-platform acceptance before develop/release promotion under original contract.

### 8. Source index and precedence

Part II preserves all 20 V4 planning documents at 03ecf86eccf4490524ab7e9d8bd182dd22c40a85. Part III preserves the 49 Markdown documents at 252eda07, including BC09 and QA records. Part IV preserves current issue bodies and two later source contracts. Original historical statuses remain untouched within those sections; current amendments and verified exact-SHA results govern execution. Do not interpret archived unchecked requirements as silently completed, or archived green snapshots as proof of today's integrated product.

# Part II — Complete original V4 planning package


---

## Original V4 source: 00_README.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/00_README.md`. Historical text preserved; read current amendments first.

# CHIPDIP — Planning package V4
**Baseline: December 6, 2026.** Product scope preserved; implementation sequence simplified. This is a downloadable planning proposal, not a change to the GitHub repository.

## Start here
1. Read [MASTER_PLAN.md](MASTER_PLAN.md) for the full vision, boundaries and tracks.
2. Read [SIMPLIFIED_EXECUTION_PLAN.md](SIMPLIFIED_EXECUTION_PLAN.md) for what to build next. Use this as the daily engineering brief.
3. Consult [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) for the verified baseline and known failures.
4. Use [REQUIREMENTS.md](REQUIREMENTS.md) as the indexed source of permanent requirement IDs, and the linked domain specifications for acceptance criteria.
5. Follow [ENGINEERING_RULES.md](ENGINEERING_RULES.md), [SECURITY.md](SECURITY.md) and [TEST_PLAN.md](TEST_PLAN.md) before changing code.

## Document ownership
- Product: MASTER_PLAN, REQUIREMENTS, SIMPLIFIED_EXECUTION_PLAN.
- Mutable evidence: DEVELOPMENT_STATUS; update with exact commit, CI run, scope and date, not unsupported percentages.
- Design: ARCHITECTURE, PROJECT_SYSTEM, AI_AGENTS, DSP_LIBRARY, UI_DESIGNER, CODE_STUDIO, AUDIO_PLAYGROUND, INTELLIGENCE_LAB, TEMPLATES, EXPORT_PIPELINE.
- Release gates: SECURITY, TEST_PLAN, ENGINEERING_RULES.
- End-of-development additions: COMMERCIAL_AND_EXTENSIBILITY.

The existing repo's AGENTS.md, ARCHITECTURE.md, MASTER_PLAN.md and SECURITY.md remain authoritative until this proposal is reviewed and merged. Reconcile rather than blindly overwrite. No user secrets, private audio or proprietary plugin assets belong in Git. Commercial tools are intentionally last, not dropped. Proposed capabilities beyond the previously approved product are identified as optional or late-phase. No work is authorized in the background by this package.



---

## Original V4 source: MASTER_PLAN.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/MASTER_PLAN.md`. Historical text preserved; read current amendments first.

# CHIPDIP Master Plan V4 — full product vision
**Purpose:** Canva + Lovable + audio engineering laboratory for creating original, professional native audio plugins. Musicians can build without writing code; engineers retain complete access to their source and DSP. The product is not just a chatbot or a preset generator.

## Product principles
- One unified, portable project model connects visual design, DSP, source, parameters, testing and export. Users own their original generated projects; exported plugins work offline without CHIPDIP or AI services.
- Local-first by default. Reference analysis uses authorized, documented interfaces and black-box measurements, with facts distinguished from inference. No proprietary source extraction, licensing bypass or unauthorized redistribution.
- AI proposes changes, validates, tests and repairs inside bounded capabilities. Human review for destructive changes, external actions, paid inference and publishing. Never execute AI output as trusted code.
- Development and tests happen in ChatGPT-connected GitHub cloud workflows; no personal-computer setup is required for development. Customer desktop inference, real DAW testing and production hosting are separate deployment questions.
- Preserve requirements permanently. A deferred feature is not deleted; an MVP is a subset, not a substitute for the final product.

## Ten workspaces
| Workspace | Scope | Specification |
|---|---|---|
| AI Studio | Natural-language generation, editing, design, repair, model selection, agent coordination | AI_AGENTS.md |
| UI Designer | Native plugin layouts, controls, assets, styles, layers, binding, animation | UI_DESIGNER.md |
| DSP Builder | 60 named modules, graph, modulation, original algorithms | DSP_LIBRARY.md |
| Code Studio | Source editor, diagnostics, scoped AI edits, reproducible build inputs | CODE_STUDIO.md |
| Audio Playground | WAV, live audio/MIDI, virtual instrument, monitoring, A/B, rendering | AUDIO_PLAYGROUND.md |
| Plugin Intelligence | Authorized intake, runtime hosting and repeatable behavioral analysis | INTELLIGENCE_LAB.md |
| Preset Intelligence | Accessible presets, fingerprints, relationships, comparisons | INTELLIGENCE_LAB.md |
| Sound Matching | Original DSP fitting, comparison, optional neural modeling | INTELLIGENCE_LAB.md |
| Intelligence Library | Persistent local provenance-aware profiles and knowledge retrieval | INTELLIGENCE_LAB.md |
| Build & Export | Portable source, native builds, validators, installers, updates | EXPORT_PIPELINE.md |

## Parallel delivery tracks
| Track | Primary ownership | Independent milestones |
|---|---|---|
| Native audio | native/ and native/host-tests | DSP, realtime safety, authorized host adapters, resource isolation |
| Creation | apps/desktop and project-engine | layout/graph, state/history, audio workflow |
| AI | ai-engine | direct Ollama, OpenCode via Ollama, generation/repair, restricted agents |
| Intelligence | preset-engine, plugin-intelligence, future matching/knowledge packages | profiles, retrieval, sweeps, fitting |
| Build | export tooling, CI | source generator, native plugin build, validator, installers |

Work on independent tracks in parallel when actual resources permit. One integrator controls the develop gate. Integrate coherent vertical slices rather than thousands of isolated commits or status updates. No main changes, releases, signing, credentials or paid services without authorization. Commercial features do not block creation, intelligence or production reliability.

## Phase gates
| Phase | Outcome | Required proof |
|---|---|---|
| 1 — MVP | Describe, edit, preview, design, export one original plugin | Live provider; validated project; native DSP parity; editable parameter-bound layout; compiled VST3 with validator and host smoke; project recovery; Win/mac development packages |
| 2 — Creator beta | Practical complete creation workflows | Multivalue parameters, graph, audio/MIDI, history, Code Studio, template set growing, native CLAP/AU/standalone lanes, more modules and stronger UX |
| 3 — Intelligence / advanced audio | Authorized reference study and original sound matching | Sandboxed host gates first; measured parameter/preset profiles; provenance; retrieval; held-out matching benchmarks; advanced DSP and 60-module acceptance |
| 4 — Production | Dependable independent native plugins and application | Cross-platform/DAW QA, security, performance, migration/recovery, accessibility, installers and update validation; no release without signoff |
| 5 — Commercial and extensions | Sellable-product tooling and optional ecosystem | Explicit user approval for marketplace, license systems and public sharing; product tools after core production development |

Phases specify acceptance milestones, not strict serial work. Native export should begin immediately, independent of unfinished OpenCode and reference hosting. Security gates cannot be moved to the end. Final release may be staged by platform/format only with explicit scope disclosure and approval.

## Non-negotiable full-release acceptance
Prompt-to-plugin and manual creation; real native audio and MIDI; editable native GUI; stable automation and project/preset state; repeatable authorized reference analysis; capture, retrieve and apply original recipes; measured sound matching with uncertainty; full library acceptance; reproducible builds; actual FL Studio, Ableton Live and REAPER checks on supported platform/format combinations; no AI dependency in exported plugin; security and crash recovery; installer/update integrity. No claim of perfect cloning or universal DAW compatibility. Optional neural modeling and commercial/marketplace expansions require distinct signoffs.

## Source of truth
[REQUIREMENTS.md](REQUIREMENTS.md) indexes every permanent ID. Domain specifications define evidence and prerequisites. [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) records actual evidence. [SIMPLIFIED_EXECUTION_PLAN.md](SIMPLIFIED_EXECUTION_PLAN.md) defines the current streamlined build order. Treat architecture choices as planned until implemented; replace only through a documented decision. The prior challenge-research report is not reproduced verbatim here because its full source text was not available in this conversation; retain it separately and map any additional documented findings to requirement IDs before closing scope.



---

## Original V4 source: SIMPLIFIED_EXECUTION_PLAN.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/SIMPLIFIED_EXECUTION_PLAN.md`. Historical text preserved; read current amendments first.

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



---

## Original V4 source: ARCHITECTURE.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/ARCHITECTURE.md`. Historical text preserved; read current amendments first.

# Architecture V4 — current and target
## Current verified baseline
Electron main/preload/renderer with narrow IPC, plain HTML/JS and JSON stores; native C++ Stage shared by test tone and WAV processing; serial schema v1; static inventory and trusted fixture-only CLAP worker; provider-neutral proposal validation; direct Ollama generation; OpenCode official server REST adapter (combined live failure). See DEVELOPMENT_STATUS. Do not replace working mechanisms solely for framework fashion.

## Target component boundaries
```text
Desktop shell (10 workspaces)
  -> project transaction engine / layout / typed DSP graph
  -> validated IPC boundary
     -> native preview + realtime engine (C++ shared DSP)
     -> local project/preset/knowledge storage
     -> AI provider adapter -> Ollama / OpenCode / user-approved providers
     -> isolated build worker -> generated native source -> format binaries
     -> isolated reference worker -> authorized plugins -> measured profiles
Exports: native DSP + native UI + stable state/automation; no AI/desktop runtime dependency
```

- Keep project schema and source generator provider-neutral. Stable IDs bind graph nodes, multi-parameter values, UI elements and automation. Main process validates and creates immutable revision jobs; renderer cannot choose arbitrary binaries or network endpoints.
- Planned stack: Electron; React/TypeScript/Tailwind, Konva for design, React Flow for graph, Monaco for code; SQLite local metadata/knowledge; C++20, CMake/Ninja and iPlug2 native export; OpenCode official SDK/API with Ollama; GitHub Actions for cloud builds and tests; electron-updater or equivalent after signed release approval. These are candidate architecture choices, not installed dependencies or proof of support. Adopt only when justified by a tested vertical slice; preserve schema and migrate from HTML/JS/JSON safely.
- Separate audio/UI threads. Preallocate buffers and compiled graph outside callback, use bounded lock-free/event mechanisms where appropriate, throttle visualization; no file/network operations or allocations in audio callback. State reset at probe boundaries.
- Export uses validated immutable project and reviewed original code; generate stable source, framework wrapper, native UI, manifest and licenses. Do not compile raw untrusted model output outside isolated approved build. Framework/format licensing and pinned versions must be reviewed. Prefer first native gain fixture, then grow exported module coverage.
- Reference host worker is distinct from AI and desktop, with OS-enforced restrictions, per-request time/resource/process budgets, explicit format adapter and recovery. Current process separation/test supervisor is insufficient for untrusted binaries.
- Knowledge records store provenance/rights, measured and inferred fields separately, protocol/version/conditions. Search/retrieval enriches drafts but does not retrain models or expose private files automatically.

## AI development topology
GitHub runner downloads pinned Ollama image/model and runs direct control test. Combined test places official OpenCode server and Ollama on an internal network, with read-only config and ephemeral loopback password. Exact model `ollama/qwen2.5-coder:3b`; no hosted credentials or paid fallback. Latest combined test failed; diagnose exact configuration/server/network/model error. Keep direct Ollama available. Future provider selection and production deployment must be explicitly designed; GitHub Actions is not a permanent hosted API.

## Decision register
| Decision | Status | Rationale |
|---|---|---|
| Parallel tracks, single integration lease | Approved existing direction | Independent work without breaking gate |
| Direct Ollama + OpenCode over Ollama | Approved direction, combined unverified | Avoid promotional inference dependency |
| Native shared C++ DSP | Implemented subset | Preview/export parity |
| iPlug2 and planned UI stack | Candidate | Native exports and professional design; verify dependencies |
| MVP first VST3 vertical slice | Proposed sequence | Highest-value missing workflow |
| Commercial tools last | Approved in current request | Do not delay core creation |
| Optional ML/marketplace/extensions | Deferred decision | Requires rights, quality, security and user approval |



---

## Original V4 source: ENGINEERING_RULES.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/ENGINEERING_RULES.md`. Historical text preserved; read current amendments first.

# Engineering execution rules — proposed AGENTS.md companion
Preserve and reconcile existing repository AGENTS.md and SECURITY.md; this plan is not permission to override them.

1. At session start read MASTER_PLAN, SIMPLIFIED_EXECUTION_PLAN, relevant domain spec, SECURITY and DEVELOPMENT_STATUS; check exact develop SHA and CI for that SHA. Treat pending as pending, not failure. Inspect failed logs and repair required gates before dependent integration.
2. Select a coherent, testable vertical slice or substantial batch of compatible changes. Prioritize actual source, UI, native processing or verified workflows; no repeated documentation-only progress. Independent work may use `track/*` branches from verified head without merging until integration gate passes.
3. Maintain single integrator; use normal commits, expected-head SHA lease, no force overwrite. Do not modify main, publish, sign, deploy paid resources or handle secrets without explicit approval. Never claim background agents are working unless actually started.
4. Implement tests and documentation with code. Validate input, safe failure, resource caps and state restore. Record precise requirement IDs and acceptance evidence. Run available tests before advancing; check actual new CI status. No invented results, downloads or percentages.
5. Keep AI providers interchangeable and zero hosted model fees by default; no paid fallback. Only synthetic CI prompts; private user data requires consent. Do not bypass provider limits or protections. Do not execute arbitrary imported plugin binaries before sandbox acceptance. User machine setup not required for development; don't confuse ephemeral cloud runners with production hosting.
6. Never confuse static metadata with plugin behavior, mocks with live inference, prototype stages with complete DSP, compiled plugin with DAW compatibility, or routine CI with packaging. Preserve failed gates even when independent tracks advance.
7. Stop at actual capability/authorization blockers; report them, not promises. Preserve scope via stable IDs; mark deferments, not deletions. Update status evidence with exact SHA/build links, date, pass/fail, next deliverable and known limits. Do not automatically resume paused progress automations.

## Definition of done
An ID is accepted only when implementation is present, dependencies met, acceptance tests have evidence, security boundaries respected, and scope/limitations documented. Status P/I is valid progress, not completion. Production release needs applicable test gates and user approval. Commercial tooling remains Phase 5.



---

## Original V4 source: DEVELOPMENT_STATUS.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/DEVELOPMENT_STATUS.md`. Historical text preserved; read current amendments first.

# Development status — verified snapshot 2026-12-06
Repository: [godthefather1952/chipdip](https://github.com/godthefather1952/chipdip) · branch `develop` · version `0.4.0-alpha.3`.
Current checked head: [`9115d37a4f0931c3664af493d956ac1ba9c6e11a`](https://github.com/godthefather1952/chipdip/commit/9115d37a4f0931c3664af493d956ac1ba9c6e11a), Connect OpenCode to Ollama on isolated CI inference network.

## Exact-commit gates
| Gate | Actual status | Evidence |
|---|---|---|
| Windows regression | Passed | [CI run 47613328914](https://github.com/godthefather1952/chipdip/actions/runs/47613328914), job 145967769013 |
| macOS regression | Passed | Same run, job 145967769247 |
| Linux regression | Passed | Same run, job 145967769252 |
| Direct Ollama real inference | Passed | [AI run 47613328893](https://github.com/godthefather1952/chipdip/actions/runs/47613328893), job 145967769125 |
| OpenCode via Ollama | Failed | Same run, job 145967768915; failed step: Start OpenCode with local-only provider and test real inference |
| Combined AI workflow | Failed | One provider job failed; direct Ollama success does not turn workflow green |
| Desktop interactive smoke / current installer packages | Not verified | Routine CI is not packaging or GUI launch |
| Native user-project export / real DAWs | Not implemented/verified | No generated plugin artifact |

Earlier hosted Big Pickle failure was HTTP 503 during generation in run 47610554145. Do not assume that is the cause of the newer combined failure; inspect its logs separately. This planning turn checked jobs, not the latest failed job logs, and did not repair or modify code.

## Implementation scope
- Desktop shell, save/open validated v1 projects, drag-reorder serial modules, local project preset snapshots, measured intelligence records and metadata-only plugin intake: implemented with regression coverage. Real desktop workflow not separately verified.
- Eleven basic native stages: gain, low-pass, high-pass, saturation, compressor, peak clipper, gate, feedback delay, tremolo, chorus, comb ambience. Ten map to the 60 named module targets as prototypes; comb ambience is extra. No full 60-library completion claim. Fixed controls, independent stereo channel processing, no professional limiter/reverb claim.
- Test tone/native measurements: RMS, peak, coherent frequency/phase, partial H2–H8 ratio, level sweep. Time-varying/echo stages labeled fixed-window. Existing measurements do not cover full IMD, dynamic timing, stereo or reference catalog.
- PCM16 WAV preview: mono/stereo at 44.1/48/96 kHz, up to 30 seconds/12 MiB, dry/wet UI and native processing, malformed-file tests. Interactive playback and synchronized/loudness-matched A/B not verified.
- AI: direct Ollama live synthetic gain prompt, validated project, native render, measured -6 dB; desktop connection exists for a trusted local Ollama server but no bundled service/desktop e2e test. Bounded correction supported, not universal auto-repair. OpenCode local-only configuration committed; live failed. No need for hosted key for intended local path.
- Plugin intelligence: VST3 declared module metadata (bounded), CLAP/AU extension-only inventory. Trusted repository-built CLAP fixture loaded by test worker with real parameter/measurement tests. Sync test-only supervisor; no OS sandbox or arbitrary user plugin execution. Preset enumeration and matching pending.
- Visual layout editor, graph beyond serial, realtime audio/MIDI, Code Studio, agent orchestration, production export, advanced intelligence, production distribution and commercial tools pending.

## Immediate blockers and actions
1. Inspect latest OpenCode failed job logs, reproduce and fix bounded configuration/network/API issue; rerun actual inference. Keep direct Ollama as working development control. No paid fallback.
2. Start export track with pinned framework and owned gain fixture; generate real VST3 from project, validate and measure. Parallel creation track builds persisted native layout and parameter binding. Do not wait for all modules or OpenCode.
3. Add desktop e2e and packaging checkpoints; separate native test success from actual DAW acceptance. Need authorized DAW environment eventually.
4. Keep external hosting blocked until async supervision, resource/process containment and OS sandbox gates verified.

No files in the repository were changed by creating this package. Update this status only from live evidence; phases are planning priorities and not completion percentages.



---

## Original V4 source: PROJECT_SYSTEM.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/PROJECT_SYSTEM.md`. Historical text preserved; read current amendments first.

# Core application and project system

Master Plan V4 · planning baseline · 2026-12-06

One source of truth for all workspaces; secure local-first project lifecycle. Existing schema v1 is serial, single-value only; extend through explicit migrations.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Core
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| CORE-001 | Desktop shell on Windows and macOS; Linux CI/support where applicable | 1 | P | QA-001 | Launch packaged builds on supported OS; responsive shell and real workspace navigation |
| CORE-002 | Ten integrated workspace entry points and shared selection/context | 2 | P | PROJECT-001 | All ten routes operate on same project, no dead or mislabeled functionality |
| CORE-003 | Local-first storage, bounded IO and offline editing | 1 | P | SEC-001 | Open/edit/save without network; file bounds and permissions verified |
| CORE-004 | Accessible controls, keyboard navigation, focus and scalable UI | 4 | N | UI-001 | Keyboard workflows, screen-reader labels and zoom tested |
| CORE-005 | Settings, provider health, diagnostic and job center | 2 | N | AI-004 | Display version, failures, cancel/retry and service state without secrets |
| CORE-006 | Typed IPC and background native jobs | 1 | P | SEC-002 | Reject unauthorized sender/invalid inputs; UI stays responsive |
## Project lifecycle
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| PROJECT-001 | Versioned project schema with stable module/control/parameter IDs | 1 | P | CORE-003 | Round-trip legacy v1; validated graph/layout/assets/automation records in next version |
| PROJECT-002 | Open, save, duplicate and portable project bundles | 1 | P | PROJECT-001 | Saved file round-trip; bounded bundle import; no path traversal |
| PROJECT-003 | Undo/redo including AI draft application and graph/layout edits | 1 | N | PROJECT-001 | Undo/redo composite edits restores exact state |
| PROJECT-004 | Autosave, version history, snapshots and crash recovery | 1 | N | PROJECT-001 | Forced crash recovers last consistent autosave; originals remain intact |
| PROJECT-005 | Project branching, compare/restore and change log | 2 | N | PROJECT-003 | Compare revisions, restore without losing history |
| PROJECT-006 | Asset management with hashes, provenance and safe import | 2 | N | SEC-004 | Missing assets detected; reject unsafe files; licensed assets travel in bundle |
| PROJECT-007 | Recent projects, search and reusable component library | 2 | N | PROJECT-002 | Find/open projects and reusable components without exposing private paths |
| PROJECT-008 | Explicit migrations, backup and corruption recovery | 1 | N | PROJECT-001 | Migrate old fixtures; failure retains original; no silent data loss |
| PROJECT-009 | Shared parameter metadata, units, ranges, defaults, smoothing and automation IDs | 1 | P | PROJECT-001 | Native/render/GUI/export share IDs and ranges; invalid bindings rejected |
| PROJECT-010 | Project manifest, dependencies and reproducible source revisions | 2 | N | CODE-006 | Lock dependency versions; rebuild same project from manifest |
## Schema evolution
Keep v1 reader. Introduce next version only with migration tests: project UUID, schema version, typed DSP graph, multi-parameter map, control bindings, layout, assets and provenance, build target, automation/state IDs, undoable transactions. Preserve old v1 chain as serial graph. Keep private paths and credentials outside portable project. Use immutable snapshots for generation/build jobs and detect stale async results before applying.



---

## Original V4 source: DSP_LIBRARY.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/DSP_LIBRARY.md`. Historical text preserved; read current amendments first.

# DSP library — all 60 named targets and graph engine

Master Plan V4 · planning baseline · 2026-12-06

Current engine contains eleven simple stages, not eleven production-grade modules: gain, low-pass, high-pass, saturation, compressor, peak clipper, gate, feedback delay, tremolo, chorus, comb ambience. Ten map to named target modules as prototypes (peak clipper maps to hard clipping). Comb ambience is an extra prototype, not plate/room/hall reverb. Full-grade target completion must be based on tests, not counting prototypes as finished.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Permanent 60-module catalog
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| DSP-001 | Compressor (Dynamics) | 1 | P | DSP-SYS-001; PROJECT-009 | Threshold/ratio/knee/attack/release; static slope and step timing; shared module gate below |
| DSP-002 | Limiter (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Ceiling and true-peak/lookahead behavior; no unexpected clipping; shared module gate below |
| DSP-003 | Gate (Dynamics) | 1 | P | DSP-SYS-001; PROJECT-009 | Threshold, hysteresis, hold, attack/release; quiet/open tests; shared module gate below |
| DSP-004 | Expander (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Below-threshold slope and envelope timing; shared module gate below |
| DSP-005 | De-esser (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Band-selective gain reduction on sibilant fixtures; shared module gate below |
| DSP-006 | Multiband compressor (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Crossover recombination and independent band envelopes; shared module gate below |
| DSP-007 | Transient shaper (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Attack/sustain changes on transient fixtures; shared module gate below |
| DSP-008 | Upward compressor (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Low-level lift and upper-region unity; shared module gate below |
| DSP-009 | Ducker (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Sidechain onset/release and attenuation; shared module gate below |
| DSP-010 | Parametric EQ (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | Frequency/Q/gain response against analytic target; shared module gate below |
| DSP-011 | Graphic EQ (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | Band gains and recombination response; shared module gate below |
| DSP-012 | Low-pass (Equalization and filters) | 1 | P | DSP-SYS-001; PROJECT-009 | Cutoff/slope, DC and stopband response; shared module gate below |
| DSP-013 | High-pass (Equalization and filters) | 1 | P | DSP-SYS-001; PROJECT-009 | Cutoff/slope, DC rejection and passband; shared module gate below |
| DSP-014 | Band-pass (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | Center frequency and bandwidth response; shared module gate below |
| DSP-015 | Notch filter (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | Notch depth and Q; shared module gate below |
| DSP-016 | Low shelf (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | Shelf gain and transition; shared module gate below |
| DSP-017 | High shelf (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | Shelf gain and transition; shared module gate below |
| DSP-018 | Saturation (Distortion) | 1 | P | DSP-SYS-001; PROJECT-009 | Drive curve, THD and level behavior; shared module gate below |
| DSP-019 | Soft clipping (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | Smooth transfer and bounded output; shared module gate below |
| DSP-020 | Hard clipping (Distortion) | 1 | P | DSP-SYS-001; PROJECT-009 | Peak ceiling and transfer symmetry; shared module gate below |
| DSP-021 | Overdrive (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | Drive/tone/mix transfer and aliasing budget; shared module gate below |
| DSP-022 | Waveshaper (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | Bounded custom curve and interpolation; shared module gate below |
| DSP-023 | Bitcrusher (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | Quantization levels and sample hold; shared module gate below |
| DSP-024 | Tube modeling (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | Documented original asymmetric curve and harmonics; shared module gate below |
| DSP-025 | Chorus (Modulation) | 1 | P | DSP-SYS-001; PROJECT-009 | Delay modulation rate/depth/mix, continuity; shared module gate below |
| DSP-026 | Flanger (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | Short delay/feedback sweep; stability; shared module gate below |
| DSP-027 | Phaser (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | All-pass notch motion and phase response; shared module gate below |
| DSP-028 | Tremolo (Modulation) | 1 | P | DSP-SYS-001; PROJECT-009 | Depth/rate and amplitude envelope; shared module gate below |
| DSP-029 | Vibrato (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | Pitch deviation/rate without dry path; shared module gate below |
| DSP-030 | Ring modulation (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | Expected sum/difference spectral components; shared module gate below |
| DSP-031 | Rotary speaker (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | Modulated stereo amplitude and pitch; shared module gate below |
| DSP-032 | Delay (Delay and reverb) | 1 | P | DSP-SYS-001; PROJECT-009 | Impulse timing/feedback/mix and bounded tail; shared module gate below |
| DSP-033 | Ping-pong delay (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | Alternating channel echoes and feedback stability; shared module gate below |
| DSP-034 | Plate reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | Decay, diffusion, stereo tail and stability; shared module gate below |
| DSP-035 | Room reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | Early reflections, decay and room controls; shared module gate below |
| DSP-036 | Hall reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | Long decay and diffusion targets; shared module gate below |
| DSP-037 | Convolution reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | Authorized IR output versus reference convolution; shared module gate below |
| DSP-038 | Pitch correction (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | Known pitch trajectories, scale, retune and latency; shared module gate below |
| DSP-039 | Pitch shifting (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | Semitone shift accuracy and artifact tests; shared module gate below |
| DSP-040 | Harmonizer (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | Independent voice intervals and mix; shared module gate below |
| DSP-041 | Formant shifting (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | Spectral envelope shift with controlled pitch; shared module gate below |
| DSP-042 | Vocal doubler (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | Delay/detune/width and mono compatibility; shared module gate below |
| DSP-043 | Gain (Utilities) | 1 | P | DSP-SYS-001; PROJECT-009 | Exact dB gain and smoothing; shared module gate below |
| DSP-044 | Pan (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Declared pan law and endpoint routing; shared module gate below |
| DSP-045 | Stereo width (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Mid/side scaling and mono compatibility; shared module gate below |
| DSP-046 | Mono conversion (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Documented downmix and channel routing; shared module gate below |
| DSP-047 | Polarity inversion (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Exact sign inversion; shared module gate below |
| DSP-048 | Mixer (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Gain-weighted sum, channel count and headroom; shared module gate below |
| DSP-049 | Splitter (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Bit-equivalent fanout or specified routing; shared module gate below |
| DSP-050 | Crossover (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Band splitting and recombination; shared module gate below |
| DSP-051 | Mid-side processing (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Encode/decode round-trip and independent controls; shared module gate below |
| DSP-052 | DC blocker (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | DC attenuation and passband accuracy; shared module gate below |
| DSP-053 | Oscillator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | Frequency, waveform, phase and aliasing; shared module gate below |
| DSP-054 | Sampler (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | Authorized sample playback, pitch, loop and envelopes; shared module gate below |
| DSP-055 | Envelope generator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | ADSR time and shape; shared module gate below |
| DSP-056 | LFO (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | Rate, depth, waveform and sync; shared module gate below |
| DSP-057 | Noise generator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | Seeded repeatability and spectral statistics; shared module gate below |
| DSP-058 | Wavetable oscillator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | Interpolation, pitch and aliasing; shared module gate below |
| DSP-059 | MIDI processor (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | Timestamped events, channel and mapping behavior; shared module gate below |
| DSP-060 | Voice manager (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | Polyphony, note allocation and voice stealing; shared module gate below |
## DSP system requirements
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| DSP-SYS-001 | Shared native processing implementation used in preview and export | 1 | P | PROJECT-009 | Same fixtures yield equivalent output in preview and generated plugin |
| DSP-SYS-002 | Multi-parameter modules with units, stable IDs and state | 1 | N | PROJECT-009 | All relevant module controls exposed with validated ranges |
| DSP-SYS-003 | Sample-rate/buffer-size safe processing with reset and finite checks | 1 | P | QA-002 | Test supported rates and blocks, deterministic state reset, silence and extreme values |
| DSP-SYS-004 | No allocation/locks/network/file IO in audio callbacks | 1 | N | SEC-003 | Instrument callback allocations, verify no blocking path |
| DSP-SYS-005 | Smoothing and sample-accurate parameter automation | 2 | N | PROJECT-009 | Bounded discontinuities, sample-offset automation fixture |
| DSP-SYS-006 | Wet/dry and bypass, gain staging and compensation | 2 | N | DSP-SYS-001 | Bypass parity, mix endpoints, latency alignment and gain tests |
| DSP-SYS-007 | Stereo-linked dynamics, multichannel processing and routing | 2 | N | GRAPH-001 | Stereo link preserves image; independent modes explicitly tested |
| DSP-SYS-008 | Oversampling and anti-aliasing | 3 | N | DSP-SYS-003 | Benchmark alias energy and latency across modes |
| DSP-SYS-009 | Modulation matrix, macros, envelopes and audio-rate modulation | 2 | N | GRAPH-001 | Stable mappings, bounded values and sample-rate timing |
| DSP-SYS-010 | Original custom mathematical expressions and C++ modules | 2 | N | CODE-002; SEC-006 | Validate expressions, compile in sandbox, test safe runtime |
| DSP-SYS-011 | SIMD and performance tuning with numerical parity | 4 | N | QA-005 | Scalar/vector comparison and repeatable CPU benchmark |
## Visual DSP routing
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| GRAPH-001 | Typed node graph: input, processing, output; serial edit and validation | 1 | P | PROJECT-001 | Existing chain migrates; invalid ports/cycles rejected |
| GRAPH-002 | Parallel split/merge, nested groups and reordering | 2 | N | GRAPH-001 | Branched gain fixture sums expected signal |
| GRAPH-003 | Sidechains and multiband routing | 2 | N | GRAPH-002 | External control signal drives intended branch only |
| GRAPH-004 | Mid-side and channel-aware routing | 2 | N | GRAPH-002 | Encode/decode and channel parity verified |
| GRAPH-005 | Explicit feedback nodes with delay and stability guards | 3 | N | GRAPH-002; DSP-SYS-003 | Reject zero-delay unsafe cycles; bounded test loops |
| GRAPH-006 | Modulation/MIDI graph and real-time signal monitoring | 2 | N | DSP-SYS-009; AUDIO-004 | Correct timestamp/event routing and meter updates |
| GRAPH-007 | Graph compiler: deterministic order, buffers, latency, export parity | 1 | N | GRAPH-001; DSP-SYS-001 | Compiled serial graph matches existing renderer; branch/latency acceptance as added |
## Shared module gate
Every named module requires a documented original algorithm, precise parameter schema (units/defaults/ranges), finite output, silence behavior, reset, state serialization, automation compatibility, supported sample rates and blocks, latency/tail declaration, quality fixture, and performance budget. Use test rates 44.1/48/96 kHz as baseline, add 88.2/192 and host-supported rates as targets; define acceptance per algorithm. Current prototypes have fixed ratios, times or wet mix as applicable. Do not label a hard clipper as lookahead limiter or single comb as full reverb. Quality thresholds are proposed engineering acceptance criteria to refine with evidence, not measurements already achieved.



---

## Original V4 source: UI_DESIGNER.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/UI_DESIGNER.md`. Historical text preserved; read current amendments first.

# Canva-style native interface designer

Master Plan V4 · planning baseline · 2026-12-06

A no-code visual design tool that produces native plugin UI, not merely a web screenshot or mockup.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Visual design
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| UI-001 | Versioned layout model, fixed canvas and editable positioning | 1 | N | PROJECT-001 | Create, move, resize, save and reload layout with exact geometry |
| UI-002 | Knobs and sliders bound to real parameter IDs | 1 | N | PROJECT-009; UI-001 | Move knob and verify DSP change and automation state |
| UI-003 | Buttons, toggles, switches, dropdowns and menus | 2 | N | UI-002 | Each control changes bound state and renders correct value |
| UI-004 | Canvas zoom, grids, guides, snapping and alignment/distribution | 2 | N | UI-001 | Snap, align and zoom without changing saved coordinates |
| UI-005 | Layer ordering, grouping, locking, duplication and copy/paste | 2 | N | UI-001; PROJECT-003 | Layer operations persist and undo correctly |
| UI-006 | Shapes, SVG/PNG, textures, image sequences and safe asset import | 2 | N | PROJECT-006; SEC-004 | Render supported assets; reject unsafe resource paths |
| UI-007 | Colors, gradients, shadows, glass/metal styling and typography | 2 | N | UI-001 | Design renders consistently; licensed font handling |
| UI-008 | Custom knob arcs, filmstrips, sensitivity and numeric display | 2 | N | UI-002 | Control ranges match DSP; keyboard/input accessibility |
| UI-009 | Animation/keyframes/transitions/hover states | 2 | N | UI-001; PERF-001 | Animation rate bounded; no audio callback work |
| UI-010 | Spectrum, waveform, meter, EQ curve and custom visualizers | 2 | N | AUDIO-006 | Visual data reflects measured signal; UI updates throttled |
| UI-011 | Reusable templates, components, themes and alternate skins | 2 | N | UI-001; TEMPLATE-001 | Apply new skin without changing DSP values |
| UI-012 | Multiple artboards, scaling and responsive layout | 2 | N | UI-001 | Layout at supported sizes and DPI; no clipped controls |
| UI-013 | AI-generated editable interface from description or authorized image | 2 | N | AI-007; UI-001 | Produces valid editable layout; all bindings reviewed |
| UI-014 | Native rendering/export independent of Electron/AI | 1 | N | EXPORT-001; UI-002 | Compiled plugin displays real controls in host; no CHIPDIP runtime dependency |
| UI-015 | Live preview, validation, undo/redo and accessibility | 1 | N | PROJECT-003; UI-002 | Preview matches layout; invalid/missing parameter bindings prevented |
## MVP constraint
Start with one canvas, select/move/resize, text, background colors, knobs and sliders, numeric value display, stable parameter binding and persisted layout. Reuse the same model for native rendering. Advanced design tools remain in scope but must not block the first working export. No font binaries included in the planning package.



---

## Original V4 source: AUDIO_PLAYGROUND.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/AUDIO_PLAYGROUND.md`. Historical text preserved; read current amendments first.

# Audio Playground

Master Plan V4 · planning baseline · 2026-12-06

Dedicated plugin test bench, not a replacement DAW. Offline PCM16 mono/stereo preview exists; realtime paths are separate acceptance gates.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Audio and MIDI
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| AUDIO-001 | Native test tone, offline WAV import, dry/wet playback | 1 | P | DSP-SYS-001 | Desktop run imports valid PCM16, renders and compares; tests cover malformed WAV |
| AUDIO-002 | Audio file format expansion, loop regions and transport | 2 | N | AUDIO-001 | Decode supported formats safely; loop boundaries repeat exactly |
| AUDIO-003 | Microphone/interface selection and realtime low-latency audio | 2 | N | DSP-SYS-004; SEC-003 | Permission prompt, underrun tests, stable device switching |
| AUDIO-004 | MIDI input, controller mapping and virtual piano | 2 | N | GRAPH-006 | Note on/off, timing and mapping tests; no stuck notes |
| AUDIO-005 | Recording, multitrack audition and plugin chaining | 2 | N | AUDIO-003; GRAPH-002 | Record with consent; mix/routing fixture and playback |
| AUDIO-006 | Waveform, spectrum, oscilloscope, spectrogram and vectorscope | 2 | N | AUDIO-001 | Known signal shows expected peak, time and stereo relationship |
| AUDIO-007 | Peak/RMS/LUFS, clipping and CPU monitoring | 2 | P | QA-005 | Known fixtures verify meters; report pre/post clipping distinctly |
| AUDIO-008 | Latency measurement, compensation and loudness-matched A/B | 2 | N | AUDIO-001; GRAPH-007 | Aligned impulse; matched level within declared tolerance |
| AUDIO-009 | Authorized reference plugin comparison | 3 | N | HOST-005; AUDIO-008 | Same source and settings processed under sandbox; measured comparison |
| AUDIO-010 | Processed audio export, format controls and tail handling | 2 | N | AUDIO-001 | Export chosen format with correct frames, channel count and level |
| AUDIO-011 | Audio-device recovery, realtime controls and resource limits | 4 | N | AUDIO-003; SEC-003 | Device disconnect/reconnect without hang; bounded resources |
Current constraints: PCM16, mono/stereo, 44.1/48/96 kHz, 30 seconds, 12 MiB, per-channel native processing, fixed preview clipping behavior. File access is user-selected. No real-time processing, phase-aligned A/B, microphones or live MIDI are verified yet. WAV tests are green; interactive desktop playback is not independently smoke-tested.



---

## Original V4 source: AI_AGENTS.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/AI_AGENTS.md`. Historical text preserved; read current amendments first.

# AI Studio and twelve specialist roles

Master Plan V4 · planning baseline · 2026-12-06

Current verified path: direct Ollama with Qwen2.5 Coder 3B in ephemeral GitHub runners. Official OpenCode 2.4.5 server REST adapter now targets Ollama but combined live test fails. Big Pickle retired from default development path after HTTP 503. No hosted model fees by default; compute limits are separate.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## AI system
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| AI-001 | Provider-neutral engine with typed generate/repair contract | 1 | P | PROJECT-001 | Validated proposals; failure and no cross-provider fallback tests |
| AI-002 | Direct local Ollama adapter and bounded generation | 1 | V | SEC-002 | Actual synthetic prompt produced -6 dB gain verified by native renderer; scope limited to smoke |
| AI-003 | OpenCode orchestration via local Ollama only | 1 | B | AI-002 | Official server generates validated chain and native measured gain; combined live CI green |
| AI-004 | Provider selection, health, model availability and explicit cost consent | 2 | N | AI-001 | Select supported model; unavailable provider fails safely; paid use requires explicit approval |
| AI-005 | Natural-language prompt-to-project and manual approval | 1 | P | AI-002; PROJECT-001 | Real desktop prompt creates draft; apply creates reversible transaction |
| AI-006 | Conversational editing with project context and targeted change plans | 2 | N | AI-005; PROJECT-003 | Change one control/module without modifying unrelated fields |
| AI-007 | Generate and compare design/processing variations | 2 | N | AI-005; UI-001 | Produce distinct validated drafts, select one, no overwrite |
| AI-008 | Bounded validation repair, diagnostics and compilation repair | 1 | P | AI-001; CODE-004 | At most configured retries; valid draft/compile repair; no raw untrusted response forwarded |
| AI-009 | Image-to-interface and reference-audio-to-original-DSP generation | 3 | N | UI-001; MATCH-001; SEC-005 | Authorized reference produces original validated layout/recipe; no unconsented transfer |
| AI-010 | AI-generated algorithms, components and source edits | 2 | N | CODE-002; SEC-006 | Diff reviewed; compile/test in isolated environment; no arbitrary execution |
| AI-011 | Retrieval from private engineering knowledge with provenance | 3 | N | KNOWLEDGE-001 | Relevant cited measurements retrieved with permission boundaries |
| AI-012 | Task-aware model choice and explicit resource budgets | 2 | N | AI-004 | Select compatible capabilities; time/token limits; no unexpected spend |
| AI-013 | AI critique, automated tests and documentation | 2 | N | QA-001; CODE-007 | Evidence-backed feedback and runnable tests; subjective claims labeled |
| AI-014 | Agent orchestration: DAG, shared snapshot, bounded tools, conflicts, retry/cancel | 2 | N | AI-001; SEC-006 | Two independent tasks complete; conflicting changes reviewed; tool abuse denied |
| AI-015 | Audit trail, checkpoint/rollback and failure recovery | 2 | N | PROJECT-003; PROJECT-004 | Recover prior revision and record approved tool actions |
| AI-016 | Service packaging and production deployment decision | 4 | N | AI-004; SEC-007 | Document local/BYOK/hosted options; consent and operational limits verified |
## Specialist agents
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| AGENT-001 | Architect | 2 | N | AI-014; SEC-006 | Versioned architecture plan and dependency graph reviewed |
| AGENT-002 | DSP Engineer | 2 | N | AI-014; SEC-006 | Original DSP module and measurable test fixtures |
| AGENT-003 | UI Designer | 2 | N | AI-014; SEC-006 | Editable validated layout with working parameter bindings |
| AGENT-004 | Programmer | 2 | N | AI-014; SEC-006 | Scoped source diff compiled in isolated build |
| AGENT-005 | Debugger | 2 | N | AI-014; SEC-006 | Reproduce error, bounded fix and regression test |
| AGENT-006 | Optimizer | 2 | N | AI-014; SEC-006 | Before/after CPU/memory benchmark without DSP regression |
| AGENT-007 | QA Engineer | 2 | N | AI-014; SEC-006 | Runnable test matrix and evidence report |
| AGENT-008 | Release Engineer | 2 | N | AI-014; SEC-006 | Validated unsigned artifact; publishing/signing gated |
| AGENT-009 | Plugin Analyst | 3 | N | AI-014; SEC-006 | Authorized measured profile with provenance and uncertainty |
| AGENT-010 | Preset Specialist | 3 | N | AI-014; SEC-006 | Accessible preset snapshots and documented comparison |
| AGENT-011 | DSP Modeling Engineer | 3 | N | AI-014; SEC-006 | Original fitted model plus held-out error metrics |
| AGENT-012 | Knowledge Curator | 3 | N | AI-014; SEC-006 | Deduplicated retrievable records with source and permissions |
## Agent contract and orchestration
Each task has an ID, authorized project revision, allowed inputs/tools, schema of output, resource budget, success criteria and required reviewer. Tasks communicate through artifacts/diffs, not unconstrained shell access. A planner decomposes tasks into independent branches, a validator rejects incompatible changes, a single integration step applies approved patches. Disagreement resolution compares tests and requirements; do not invent a consensus. Agents cannot access repository secrets, user audio or filesystem beyond granted capability. Separate model inference from build/execution. Tools default deny; production agent claims require actual running multi-agent tests. Until OpenCode passes, continue direct Ollama and independent implementation; never fall back to paid Zen automatically.

## CI test design
Use synthetic reference gain and a multi-stage case with explicit required ranges; verify real audio output, not just JSON. Keep direct Ollama as control. Pin/verify image and model digests before production. OpenCode configuration, model discovery and private-network reachability remain test gates. A GitHub runner is ephemeral; not permanent customer AI hosting. Do not require the user's own machine for development; local customer use is a separate installation decision.



---

## Original V4 source: INTELLIGENCE_LAB.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/INTELLIGENCE_LAB.md`. Historical text preserved; read current amendments first.

# Plugin Intelligence, Preset Intelligence, Sound Matching and Knowledge

Master Plan V4 · planning baseline · 2026-12-06

Authorized black-box measurement, not proprietary source recovery. Do not load arbitrary user binaries until OS-level isolation, resource containment and explicit authorization are proven. Observation, declared metadata, measured evidence and inferred behavior are separate.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Reference hosting
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| HOST-001 | Drag/drop and choose VST3, CLAP and AU inventory | 3 | P | SEC-004 | Static inspection only; bounded metadata and provenance; no binary execution |
| HOST-002 | Trusted fixture CLAP host lifecycle, parameters, ports and measurements | 3 | V | QA-002 | Repository-built gain fixture passed on all three OS; not arbitrary CLAP compatibility |
| HOST-003 | Trusted VST3 and AU reference adapters and fixture tests | 3 | N | HOST-002; EXPORT-002 | Official ABI lifecycle with owned fixtures and known gain/parameter state |
| HOST-004 | Asynchronous worker supervisor and process-tree/resource isolation | 3 | P | SEC-009 | Crash, timeout, memory/CPU/IO limits, child-tree termination and recovery |
| HOST-005 | Authorized third-party execution under enforced OS sandbox | 3 | B | HOST-003; HOST-004; SEC-009 | Per-OS filesystem/network restrictions and hostile fixture tests; explicit consent; no imported code before gate |
| HOST-006 | Runtime parameter discovery, ranges/defaults, automatable flags and ports | 3 | P | HOST-005 | Enumerate documented host APIs; validate on trusted and authorized fixtures |
| HOST-007 | State snapshots, accessible presets and parameter restore | 3 | N | HOST-005; PRESET-002 | Round-trip accessible state and verify measured result; do not bypass licenses |
| HOST-008 | Runtime host lifecycle, repeated sessions and realtime/offline modes | 3 | N | HOST-005; AUDIO-003 | Lifecycle, sample-rate/block changes, crashes, resets and state isolation |
## Behavioral measurement
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| ANALYSIS-001 | Repeatable protocol and provenance with measured vs inferred labels | 1 | P | DSP-SYS-001 | Record rate, block, level, stimulus, revision, reset, protocol and raw output evidence |
| ANALYSIS-002 | Frequency magnitude, phase, impulse response and group delay | 3 | P | ANALYSIS-001; HOST-005 | Known linear fixture compared to analytic response; coherent tones and IR |
| ANALYSIS-003 | Harmonics, THD, saturation transfer and IMD | 3 | P | ANALYSIS-001 | Known nonlinear and two-tone fixtures; partial harmonic ratio not full THD+N |
| ANALYSIS-004 | Dynamics threshold, ratio, knee, attack/release and hysteresis | 3 | N | ANALYSIS-001; HOST-005 | Controlled level step and sweep; fit against known compressor |
| ANALYSIS-005 | Transients, delay, modulation, latency and tail behavior | 3 | N | ANALYSIS-001 | Impulse/step/time-varying test; distinguish steady and fixed-window results |
| ANALYSIS-006 | Stereo, crosstalk, phase, mid-side and correlation | 3 | N | ANALYSIS-001; HOST-005 | Known stereo matrix and channel fixture |
| ANALYSIS-007 | Parameter sweeps and multi-parameter interaction | 3 | N | HOST-006; ANALYSIS-001 | Bounded sweep plans, isolated resets and reproducible results |
| ANALYSIS-008 | CPU, memory and performance profiling | 3 | N | HOST-004; QA-005 | Repeat benchmark across block/rate; measured overhead separated |
| ANALYSIS-009 | Comparison reports, plots and export with uncertainty | 3 | N | ANALYSIS-001; MATCH-001 | Evidence-linked report with units, protocol and limitations |
## Preset intelligence
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| PRESET-001 | Own project snapshot save/load/delete and versioned storage | 1 | V | PROJECT-001 | Persistence, concurrency, validation and snapshot tests passed |
| PRESET-002 | Enumerate accessible factory/user presets using authorized interfaces | 3 | N | HOST-005 | List only accessible presets; report unsupported ones; no extraction bypass |
| PRESET-003 | Capture parameter/state snapshots with provenance and schema | 3 | N | HOST-007 | Reapply supported settings and compare measured result |
| PRESET-004 | Compare presets, identify relationships and sonic fingerprints | 3 | N | PRESET-003; ANALYSIS-007 | Known profiles cluster/compare repeatably; uncertainty labeled |
| PRESET-005 | Natural-language search, recommendation and original variations | 3 | N | KNOWLEDGE-001; PRESET-004 | Retrieve relevant records and generate valid own preset variations |
| PRESET-006 | Translate measured characteristics into original reusable recipes | 3 | N | MATCH-001; PRESET-004 | Original chain passes held-out matching benchmark |
## Original sound matching
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| MATCH-001 | Aligned reference/candidate signal comparison and objective error metric | 3 | N | ANALYSIS-001; AUDIO-008 | Same authorized input; held-out fixture error, alignment and baseline logged |
| MATCH-002 | Numerical fitting of parameters and frequency-response matching | 3 | N | MATCH-001; GRAPH-001 | Known filter fixture fit within declared tolerance and budget |
| MATCH-003 | Harmonic, dynamic, transient and stereo objectives | 3 | N | MATCH-001; ANALYSIS-004 | Per-domain metrics and held-out material, not just one training tone |
| MATCH-004 | Bounded genetic/Bayesian optimization and search | 3 | O | MATCH-002 | Compare against simpler optimizer; record seeds, budgets and improvement |
| MATCH-005 | Authorized IR/convolution modeling | 3 | N | MATCH-001; DSP-037 | Authorized IR and held-out convolution parity; license/provenance retained |
| MATCH-006 | Listen, compare, iterate, save original model and uncertainty report | 3 | N | MATCH-001; KNOWLEDGE-001 | Blind or level-matched A/B and explicit error/limitations; no exact-clone guarantee |
## Neural modeling
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| ML-001 | Optional consented dataset capture and train/validation/test separation | 3 | O | SEC-005; MATCH-001 | Document rights and held-out dataset; no training private data by default |
| ML-002 | Optional original model training and inference integration | 3 | O | ML-001 | Reproducible model, held-out metrics, bounded realtime inference |
| ML-003 | Neural model portability, latency and fallback | 4 | O | ML-002; EXPORT-001 | Offline supported target, CPU/latency limits and clear unsupported platforms |
## Persistent intelligence library
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| KNOWLEDGE-001 | Local searchable provenance-aware profiles and recipe records | 3 | P | ANALYSIS-001; PROJECT-001 | Existing measured records migrate; record protocol/source/version and permissions |
| KNOWLEDGE-002 | Store algorithms, settings relationships, design components and engineering history | 3 | N | KNOWLEDGE-001 | Deduplicate/version records; track failures and successful repairs |
| KNOWLEDGE-003 | Semantic retrieval and deterministic metadata filters | 3 | N | KNOWLEDGE-001; SEC-005 | Relevant records returned with evidence and access filtering; no secret transfer |
| KNOWLEDGE-004 | AI retrieval and application of original recipes | 3 | N | AI-011; KNOWLEDGE-003 | Draft references authorized evidence; user approves application |
| KNOWLEDGE-005 | Knowledge export/import, retention, deletion and integrity | 4 | N | KNOWLEDGE-001; SEC-007 | Bounded import; rights metadata and private data deletion verified |
## Measurement record minimum
Record ID, source class (declared/observed/measured/inferred), format/vendor/version where authorized, plugin identity hash if permitted, preset state/parameter IDs, stimulus, sample rate, block size, reset/settling, level, measurement windows, algorithm/protocol version, channel, raw and derived measurements, units, uncertainty and limitations, timestamp, rights/consent, project revision. Keep private assets and measurements outside Git. Library retrieval is not model retraining. An estimate of an internal algorithm is a hypothesis, never a claim of source-code knowledge. Optional neural modeling and optimizer approaches are research work, not promised accuracy.



---

## Original V4 source: CODE_STUDIO.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/CODE_STUDIO.md`. Historical text preserved; read current amendments first.

# Code Studio

Master Plan V4 · planning baseline · 2026-12-06

Support engineers as well as musicians. Generated source is owned/portable subject to dependency and asset licenses. Never equate AI-generated code with trusted code.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Programming environment
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| CODE-001 | Project source tree, editor with syntax highlighting and search | 2 | N | PROJECT-010 | Open/edit allowed source files; reject outside-project paths |
| CODE-002 | Original C++ generation and scoped AI diff editing | 1 | N | AI-010; SEC-006 | Show diff; approve changes; compile isolated source |
| CODE-003 | Autocomplete, symbols, diagnostics and navigation | 2 | N | CODE-001 | Jump to definition and surface compiler diagnostics |
| CODE-004 | Error console and bounded automatic repair | 1 | N | AI-008; EXPORT-002 | Show sanitized build error; approved repair and regression test |
| CODE-005 | Visual debugging and parameter/processing state inspection | 2 | N | GRAPH-001 | Inspect bounded state without real-time interruption |
| CODE-006 | Git/version compare and controlled dependency/SDK management | 2 | N | PROJECT-010; SEC-008 | Pinned dependencies, source diffs and license manifest |
| CODE-007 | Portable source export and generated technical docs | 1 | N | EXPORT-001 | Independent build from exported source and instructions |
| CODE-008 | Custom DSP modules, extension interfaces and test harness | 3 | N | DSP-SYS-010; SEC-006 | Compile known module safely; reject unapproved execution |



---

## Original V4 source: EXPORT_PIPELINE.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/EXPORT_PIPELINE.md`. Historical text preserved; read current amendments first.

# Native plugin compilation, validation and distribution

Master Plan V4 · planning baseline · 2026-12-06

Top immediate blocker for usable creator MVP. Planned framework iPlug2; verify its pinned revision, SDK licenses and build contracts before selecting concrete implementation. Do not claim format support from static inventory or fixture hosting.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Native export
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| EXPORT-001 | Portable source generator from validated project, original DSP and native UI layout | 1 | N | PROJECT-009; GRAPH-007; UI-014 | Export deterministic C++ source; independent offline build instructions |
| EXPORT-002 | Pinned native framework/SDK build pipeline with isolated builds | 1 | N | SEC-006; SEC-008 | Compile minimal generated plugin with reproducible manifest; license notices |
| EXPORT-003 | VST3 effect export on Windows/macOS | 1 | N | EXPORT-001; EXPORT-002 | Native binary loads in validator and trusted host; measured gain parity |
| EXPORT-004 | CLAP effect/instrument export | 2 | N | EXPORT-002 | Build original CLAP, lifecycle/port/parameter/state validation |
| EXPORT-005 | AUv2 export on macOS | 2 | N | EXPORT-002 | Native AU validation and compatible host load |
| EXPORT-006 | Standalone executable export | 2 | N | EXPORT-002; AUDIO-003 | Launch offline with audio device recovery |
| EXPORT-007 | Native plugin GUI, stable identity/vendor and parameter bindings | 1 | N | UI-014; PROJECT-009 | Host displays UI, parameters automate and restore after reopen |
| EXPORT-008 | State serialization, automation and latency/tail reporting | 1 | N | DSP-SYS-005; PROJECT-009 | Host state round-trip, automation event tests, impulse latency |
| EXPORT-009 | Debug/release build options, artifacts, logs and build history | 2 | N | EXPORT-002; CODE-004 | Rebuild by revision; hashes and manifests; bounded errors |
| EXPORT-010 | Offline plugin runtime without CHIPDIP or external inference | 1 | N | EXPORT-003 | Install/load/process with network blocked and app/AI absent |
| EXPORT-011 | Instrument/MIDI and multi-output export | 3 | N | AUDIO-004; GRAPH-006 | Native host renders note sequence and output routing |
## Distribution
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| DIST-001 | Windows x64 installer and macOS Intel/Apple Silicon development packages | 1 | P | QA-001; EXPORT-003 | Actual package jobs and launch smoke; unsigned clearly labeled |
| DIST-002 | Linux packages and supported plugin formats where applicable | 4 | N | EXPORT-002 | Document supported targets; install/launch smoke |
| DIST-003 | Reproducible dependency/license manifests and artifact hashes | 4 | N | SEC-008; EXPORT-009 | Pin verified inputs; checksums, notices and SBOM |
| DIST-004 | Code signing/notarization with explicitly authorized credentials | 4 | N | SEC-007 | Signed artifact verifies; credentials never logged or committed |
| DIST-005 | Auto-update, rollback and migration across supported OS | 4 | N | PROJECT-008; DIST-004 | Signed update from old to new, interrupted update recovery |
| DIST-006 | DAW compatibility matrix and support documentation | 4 | N | QA-008 | Actual FL Studio, Ableton and REAPER tests per supported OS/format; no universal claim |
| DIST-007 | Release notes, approval and distribution workflow | 4 | N | QA-009; DIST-003 | Release signoff, installer integrity and documented known limitations |
## First vertical slice (must not wait for 60 modules)
1. Choose pinned framework and build a minimal owned gain plugin fixture with stable parameter IDs.
2. Generate source from a validated serial project using the same native DSP; no untrusted prompt code in first export.
3. Build VST3 for Windows/macOS (Linux test lane where supported); run available validators and trusted host processing.
4. Prove gain measurement, state restore, automation and native GUI binding. Save source/build manifest/hash.
5. Package desktop checkpoint and launch test. Actual DAW checks require authorized DAW installations; if unavailable, record as blocked instead of substituting validators.

No arbitrary third-party loading to validate an owned generated fixture. Source generation should preserve SDK license notices. Signed production packages and publishing require explicit authorization; commercial marketing/installer customization belongs to Phase 5.



---

## Original V4 source: TEMPLATES.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/TEMPLATES.md`. Historical text preserved; read current amendments first.

# Plugin creation templates

Master Plan V4 · planning baseline · 2026-12-06

Twenty-five initial target templates, populated only when required DSP, native controls and export capabilities are validated. Templates are not commercial marketing tools; they accelerate creation.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Template system
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| TEMPLATE-001 | Versioned template manifest, original layout, parameter defaults and presets | 2 | N | PROJECT-001; UI-001 | Create a project from template; independent copies and state restore |
| TEMPLATE-002 | Template validation, preview, documentation and user variants | 2 | N | TEMPLATE-001; QA-001 | All shipped templates build, process correct signal and include rights metadata |
| TEMPLATE-003 | Template catalog and search by category | 2 | N | TEMPLATE-001 | Search/select, show supported features and no fake unavailable templates |
## Target catalog
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| TPL-001 | Vocal compressor | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-002 | Vocal pitch correction | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-003 | De-esser | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-004 | Vocal doubler | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-005 | Channel strip | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-006 | Parametric EQ | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-007 | Graphic EQ | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-008 | Mastering limiter | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-009 | Multiband compressor | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-010 | Noise gate | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-011 | Tape saturation | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-012 | Tube saturation | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-013 | Distortion | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-014 | Bitcrusher | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-015 | Stereo widener | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-016 | Transient shaper | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-017 | Chorus | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-018 | Flanger | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-019 | Phaser | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-020 | Delay | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-021 | Plate reverb | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-022 | Convolution reverb | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-023 | Sampler | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-024 | Synthesizer | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-025 | MIDI utility | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |



---

## Original V4 source: SECURITY.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/SECURITY.md`. Historical text preserved; read current amendments first.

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



---

## Original V4 source: TEST_PLAN.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/TEST_PLAN.md`. Historical text preserved; read current amendments first.

# Quality gates, performance and acceptance evidence

Master Plan V4 · planning baseline · 2026-12-06

Tests must measure actual outputs. Unit/mock tests, native fixture integration, real inference, desktop interaction, packaging and DAW testing are distinct levels of evidence.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## QA gates
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| QA-001 | Three-OS native compilation and regression CI on exact head | 1 | V | CORE-006 | Windows/macOS/Linux green for exact integration commit |
| QA-002 | DSP accuracy, silence, numerical stability, reset and rates/blocks | 1 | P | DSP-SYS-003 | Analytic/reference fixtures, extreme values, all module gates |
| QA-003 | Automation, parameter smoothing and state persistence | 1 | N | DSP-SYS-005; PROJECT-009 | Timestamped automation and host state restore tests |
| QA-004 | Real AI inference, invalid-draft repair and desktop workflow | 1 | P | AI-002; AI-003 | Live inference per provider, prompt→apply→preview; invalid/timeout recovery |
| QA-005 | CPU, memory, latency and long-run benchmarks | 4 | N | PERF-001 | Document hardware/rate/block, median/tail, no memory growth |
| QA-006 | Project migration, undo/redo, recovery and file/asset fuzz cases | 1 | P | PROJECT-004; PROJECT-008 | Roundtrip, corrupt data, interrupted save, stale results |
| QA-007 | Security and permission regression, hostile owned fixtures | 1 | P | SEC-002; SEC-009 | No unauthorized access, network, subprocess or secret disclosure |
| QA-008 | Real DAW compatibility and native plugin validation | 4 | N | EXPORT-003; DIST-006 | FL Studio, Ableton Live, REAPER matrix, actual installed plugin processing |
| QA-009 | Release acceptance and signed artifact/update checks | 4 | N | DIST-004; DIST-005 | All applicable gates green and explicit approval |
| QA-010 | Desktop interaction and installer acceptance tests | 1 | N | DIST-001 | Launch package, create/save/reopen, prompt, WAV, layout and export workflow |
| QA-011 | Reference analysis and matching held-out benchmarks | 3 | N | MATCH-001; HOST-005 | Measure expected response; report uncertainty and limits |
| QA-012 | Accessibility, responsive layout and cross-platform UX | 4 | N | CORE-004 | Keyboard, focus, DPI, readable controls and recovery dialogs |
## Performance
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| PERF-001 | Realtime deadlines, bounded buffers and allocation tracking | 2 | N | DSP-SYS-004 | Run callback instrumentation under load; no allocations/locks |
| PERF-002 | DSP CPU/SIMD profiling and optimization parity | 4 | N | DSP-SYS-011 | Before/after benchmark with numerical tolerance |
| PERF-003 | Memory, startup, project scale and UI responsiveness | 4 | N | PROJECT-001 | Budget per test device; no leaks; large projects stay responsive |
| PERF-004 | AI/worker timeouts, bounded concurrency, cancellation and recovery | 1 | P | SEC-006; AI-001 | Bounded time/output; stale result cannot overwrite project |
## Evidence checklist for each commit
Record exact SHA, changed IDs, test commands, results by OS, known limitations and links. Regression green is required before integrating next dependent change. If a required job is queued/running, do not duplicate it. Independent track branches may advance without merging. On failure inspect logs, reproduce, repair and retest; distinguish provider failure from core regression. Never mark a skipped test green. Source export, native binary, validator, trusted fixture, actual DAW and signed installer each require separate evidence. Suggested numeric thresholds in domain files are initial acceptance targets to validate/refine, not results.

## DAW matrix
Windows: FL Studio, Ableton Live, REAPER (VST3; CLAP where host supports). macOS: FL Studio, Ableton Live, REAPER (VST3 and AU where supported; CLAP where supported). Test actual supported combinations, host/version, OS/architecture, sample rate/block, load, GUI, automation, state restore, offline bounce, silence/crash. Verify current host format support when executing tests. If licensed DAWs or environment unavailable, record blocked and arrange authorized testing; never imply GitHub native CI equals DAW acceptance.



---

## Original V4 source: COMMERCIAL_AND_EXTENSIBILITY.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/COMMERCIAL_AND_EXTENSIBILITY.md`. Historical text preserved; read current amendments first.

# Phase 5 — commercial tools and optional ecosystem

Master Plan V4 · planning baseline · 2026-12-06

User explicitly placed commercial tools at end of development. These are proposed additions, not a gate for core MVP or proof of current implementation. Public sharing, payment, licensing, marketplace and signing require explicit approval and separate policies.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Commercial tooling
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| COMMERCIAL-001 | Plugin branding and product identity tools | 5 | O | DIST-007; QA-009 | Original brand assets and validated plugin identity |
| COMMERCIAL-002 | Installer customization | 5 | O | DIST-007; QA-009 | Customized approved package installs/uninstalls correctly |
| COMMERCIAL-003 | Product screenshots and box mockups | 5 | O | DIST-007; QA-009 | Export accurate product visuals; no misleading capability claims |
| COMMERCIAL-004 | User manual generation | 5 | O | DIST-007; QA-009 | Manual matches supported features and parameters |
| COMMERCIAL-005 | Preset bank packaging | 5 | O | DIST-007; QA-009 | Authorized presets packaged with version/rights metadata |
| COMMERCIAL-006 | Version and changelog generation | 5 | O | DIST-007; QA-009 | Changes trace to verified releases |
| COMMERCIAL-007 | Optional licensing integration | 5 | O | DIST-007; QA-009 | Consent, privacy and offline policy tested; no bypass |
| COMMERCIAL-008 | Product demonstration audio | 5 | O | DIST-007; QA-009 | Authorized clips and accurate processing disclosure |
| COMMERCIAL-009 | Marketing description generation | 5 | O | DIST-007; QA-009 | Feature claims verified against release |
| COMMERCIAL-010 | Optional distribution/business integrations | 5 | O | DIST-007; QA-009 | Explicit approval, security and payment validation |
## Extensibility
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| SDK-001 | Custom DSP module SDK | 5 | O | QA-009; SEC-006 | Document API, example module and compatibility tests |
| SDK-002 | Custom UI component SDK | 5 | O | QA-009; SEC-006 | Example bound native component and layout validation |
| SDK-003 | Custom AI agent definitions | 5 | O | QA-009; SEC-006 | Bounded capability manifest and permission tests |
| SDK-004 | Additional provider adapter SDK | 5 | O | QA-009; SEC-006 | Contract tests, cost consent and failure behavior |
| SDK-005 | Importable DSP libraries and UI templates | 5 | O | QA-009; SEC-006 | License, version, schema and isolated import checks |
| SDK-006 | Community preset sharing | 5 | O | QA-009; SEC-006 | Opt-in rights, privacy and moderation controls |
| SDK-007 | Extension management and compatibility | 5 | O | QA-009; SEC-006 | Install/disable/update/rollback with permission review |
| SDK-008 | Documented internal extension APIs | 5 | O | QA-009; SEC-006 | Versioned interfaces and migration policy |
| SDK-009 | Optional marketplace infrastructure | 5 | O | QA-009; SEC-006 | Separate approval and legal/security/business design |
## Sequencing boundary
Do not delay portable source, build reproducibility, base branding parameters, native identity, standard installers, licensing compliance, or security until Phase 5. Those are core export/production requirements. Commercial-facing extras are deferred; extensibility may influence core interface design but full ecosystem implementation is optional and last.



---

## Original V4 source: PROVENANCE.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/PROVENANCE.md`. Historical text preserved; read current amendments first.

# Master Plan V4 — provenance and placement (integrator note)

Source: `CHIPDIP_Master_Plan_V4.zip` (owner-supplied, 2026-12-07/08), 19 markdown files, committed verbatim on `track/briefs-v5`. `DSP_LIBRARY.md` in the zip is byte-identical to the copy already at the repo root — that is the validation that this is the same document set the briefs were built from.

## Where each file lives
Committed at repo root because nothing in the repo conflicted (`NEW`):
`SIMPLIFIED_EXECUTION_PLAN.md`, `ENGINEERING_RULES.md`, `DEVELOPMENT_STATUS.md`, `DSP_LIBRARY.md`.

Committed only under `docs/master-plan-v4/` (`NEW`, no root counterpart):
`00_README.md`, `AI_AGENTS.md`, `AUDIO_PLAYGROUND.md`, `CODE_STUDIO.md`, `COMMERCIAL_AND_EXTENSIBILITY.md`, `EXPORT_PIPELINE.md`, `INTELLIGENCE_LAB.md`, `PROJECT_SYSTEM.md`, `REQUIREMENTS.md`, `TEMPLATES.md`, `TEST_PLAN.md`, `UI_DESIGNER.md`.

Committed under `docs/master-plan-v4/` **only**, because the repo already ships different live versions at the root — **promoting these needs an owner decision**:

| File | V4 (zip) | Repo root (live) | Note |
|---|---|---|---|
| `MASTER_PLAN.md` | 51 lines | 72 lines ("master plan v3") | V4 is the planning baseline; the repo copy is the v3 track/integration plan with the alpha-4 baseline history |
| `ARCHITECTURE.md` | 37 lines | 47 lines | repo copy describes the implemented tree |
| `SECURITY.md` | 23 lines | 43 lines | repo copy is the binding security spec per MASTER_PLAN |

## Known staleness
`SIMPLIFIED_EXECUTION_PLAN.md` names baseline `develop 9115d37`; the accepted develop at the time these briefs were written is `ea02814`. Treat its **MVP acceptance checklist** and batch order as current, and DEVELOPMENT_STATUS.md / CI as the authority for SHA.
Per `ENGINEERING_RULES.md`: single integrator, normal commits with expected-head lease, no force overwrite, never claim background agents are working unless actually started.



---

## Original V4 source: REQUIREMENTS.md

Source: `03ecf86eccf4490524ab7e9d8bd182dd22c40a85` / `docs/master-plan-v4/REQUIREMENTS.md`. Historical text preserved; read current amendments first.

# Permanent requirements index V4

**284 individually identified requirements** including 60 DSP targets, 12 specialist roles and 25 initial templates. Status is the verified planning baseline, not a release claim. Domain documents contain full acceptance evidence, dependency context and status definitions.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

Dependencies denote capabilities/interfaces to coordinate, not necessarily a strict DAG; resolve circular design relationships through joint vertical slices and preserve security gates. The simplified plan is the daily order.

| ID | Requirement | Phase | Status | Depends on | Specification |
|---|---|---:|---|---|---|
| CORE-001 | Desktop shell on Windows and macOS; Linux CI/support where applicable | 1 | P | QA-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| CORE-002 | Ten integrated workspace entry points and shared selection/context | 2 | P | PROJECT-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| CORE-003 | Local-first storage, bounded IO and offline editing | 1 | P | SEC-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| CORE-004 | Accessible controls, keyboard navigation, focus and scalable UI | 4 | N | UI-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| CORE-005 | Settings, provider health, diagnostic and job center | 2 | N | AI-004 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| CORE-006 | Typed IPC and background native jobs | 1 | P | SEC-002 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-001 | Versioned project schema with stable module/control/parameter IDs | 1 | P | CORE-003 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-002 | Open, save, duplicate and portable project bundles | 1 | P | PROJECT-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-003 | Undo/redo including AI draft application and graph/layout edits | 1 | N | PROJECT-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-004 | Autosave, version history, snapshots and crash recovery | 1 | N | PROJECT-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-005 | Project branching, compare/restore and change log | 2 | N | PROJECT-003 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-006 | Asset management with hashes, provenance and safe import | 2 | N | SEC-004 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-007 | Recent projects, search and reusable component library | 2 | N | PROJECT-002 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-008 | Explicit migrations, backup and corruption recovery | 1 | N | PROJECT-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-009 | Shared parameter metadata, units, ranges, defaults, smoothing and automation IDs | 1 | P | PROJECT-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-010 | Project manifest, dependencies and reproducible source revisions | 2 | N | CODE-006 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| AI-001 | Provider-neutral engine with typed generate/repair contract | 1 | P | PROJECT-001 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-002 | Direct local Ollama adapter and bounded generation | 1 | V | SEC-002 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-003 | OpenCode orchestration via local Ollama only | 1 | B | AI-002 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-004 | Provider selection, health, model availability and explicit cost consent | 2 | N | AI-001 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-005 | Natural-language prompt-to-project and manual approval | 1 | P | AI-002; PROJECT-001 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-006 | Conversational editing with project context and targeted change plans | 2 | N | AI-005; PROJECT-003 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-007 | Generate and compare design/processing variations | 2 | N | AI-005; UI-001 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-008 | Bounded validation repair, diagnostics and compilation repair | 1 | P | AI-001; CODE-004 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-009 | Image-to-interface and reference-audio-to-original-DSP generation | 3 | N | UI-001; MATCH-001; SEC-005 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-010 | AI-generated algorithms, components and source edits | 2 | N | CODE-002; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-011 | Retrieval from private engineering knowledge with provenance | 3 | N | KNOWLEDGE-001 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-012 | Task-aware model choice and explicit resource budgets | 2 | N | AI-004 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-013 | AI critique, automated tests and documentation | 2 | N | QA-001; CODE-007 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-014 | Agent orchestration: DAG, shared snapshot, bounded tools, conflicts, retry/cancel | 2 | N | AI-001; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-015 | Audit trail, checkpoint/rollback and failure recovery | 2 | N | PROJECT-003; PROJECT-004 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-016 | Service packaging and production deployment decision | 4 | N | AI-004; SEC-007 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-001 | Architect | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-002 | DSP Engineer | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-003 | UI Designer | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-004 | Programmer | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-005 | Debugger | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-006 | Optimizer | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-007 | QA Engineer | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-008 | Release Engineer | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-009 | Plugin Analyst | 3 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-010 | Preset Specialist | 3 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-011 | DSP Modeling Engineer | 3 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-012 | Knowledge Curator | 3 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| DSP-001 | Compressor (Dynamics) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-002 | Limiter (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-003 | Gate (Dynamics) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-004 | Expander (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-005 | De-esser (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-006 | Multiband compressor (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-007 | Transient shaper (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-008 | Upward compressor (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-009 | Ducker (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-010 | Parametric EQ (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-011 | Graphic EQ (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-012 | Low-pass (Equalization and filters) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-013 | High-pass (Equalization and filters) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-014 | Band-pass (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-015 | Notch filter (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-016 | Low shelf (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-017 | High shelf (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-018 | Saturation (Distortion) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-019 | Soft clipping (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-020 | Hard clipping (Distortion) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-021 | Overdrive (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-022 | Waveshaper (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-023 | Bitcrusher (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-024 | Tube modeling (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-025 | Chorus (Modulation) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-026 | Flanger (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-027 | Phaser (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-028 | Tremolo (Modulation) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-029 | Vibrato (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-030 | Ring modulation (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-031 | Rotary speaker (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-032 | Delay (Delay and reverb) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-033 | Ping-pong delay (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-034 | Plate reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-035 | Room reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-036 | Hall reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-037 | Convolution reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-038 | Pitch correction (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-039 | Pitch shifting (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-040 | Harmonizer (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-041 | Formant shifting (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-042 | Vocal doubler (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-043 | Gain (Utilities) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-044 | Pan (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-045 | Stereo width (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-046 | Mono conversion (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-047 | Polarity inversion (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-048 | Mixer (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-049 | Splitter (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-050 | Crossover (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-051 | Mid-side processing (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-052 | DC blocker (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-053 | Oscillator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-054 | Sampler (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-055 | Envelope generator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-056 | LFO (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-057 | Noise generator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-058 | Wavetable oscillator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-059 | MIDI processor (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-060 | Voice manager (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-001 | Shared native processing implementation used in preview and export | 1 | P | PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-002 | Multi-parameter modules with units, stable IDs and state | 1 | N | PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-003 | Sample-rate/buffer-size safe processing with reset and finite checks | 1 | P | QA-002 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-004 | No allocation/locks/network/file IO in audio callbacks | 1 | N | SEC-003 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-005 | Smoothing and sample-accurate parameter automation | 2 | N | PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-006 | Wet/dry and bypass, gain staging and compensation | 2 | N | DSP-SYS-001 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-007 | Stereo-linked dynamics, multichannel processing and routing | 2 | N | GRAPH-001 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-008 | Oversampling and anti-aliasing | 3 | N | DSP-SYS-003 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-009 | Modulation matrix, macros, envelopes and audio-rate modulation | 2 | N | GRAPH-001 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-010 | Original custom mathematical expressions and C++ modules | 2 | N | CODE-002; SEC-006 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-011 | SIMD and performance tuning with numerical parity | 4 | N | QA-005 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| GRAPH-001 | Typed node graph: input, processing, output; serial edit and validation | 1 | P | PROJECT-001 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| GRAPH-002 | Parallel split/merge, nested groups and reordering | 2 | N | GRAPH-001 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| GRAPH-003 | Sidechains and multiband routing | 2 | N | GRAPH-002 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| GRAPH-004 | Mid-side and channel-aware routing | 2 | N | GRAPH-002 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| GRAPH-005 | Explicit feedback nodes with delay and stability guards | 3 | N | GRAPH-002; DSP-SYS-003 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| GRAPH-006 | Modulation/MIDI graph and real-time signal monitoring | 2 | N | DSP-SYS-009; AUDIO-004 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| GRAPH-007 | Graph compiler: deterministic order, buffers, latency, export parity | 1 | N | GRAPH-001; DSP-SYS-001 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| UI-001 | Versioned layout model, fixed canvas and editable positioning | 1 | N | PROJECT-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-002 | Knobs and sliders bound to real parameter IDs | 1 | N | PROJECT-009; UI-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-003 | Buttons, toggles, switches, dropdowns and menus | 2 | N | UI-002 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-004 | Canvas zoom, grids, guides, snapping and alignment/distribution | 2 | N | UI-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-005 | Layer ordering, grouping, locking, duplication and copy/paste | 2 | N | UI-001; PROJECT-003 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-006 | Shapes, SVG/PNG, textures, image sequences and safe asset import | 2 | N | PROJECT-006; SEC-004 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-007 | Colors, gradients, shadows, glass/metal styling and typography | 2 | N | UI-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-008 | Custom knob arcs, filmstrips, sensitivity and numeric display | 2 | N | UI-002 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-009 | Animation/keyframes/transitions/hover states | 2 | N | UI-001; PERF-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-010 | Spectrum, waveform, meter, EQ curve and custom visualizers | 2 | N | AUDIO-006 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-011 | Reusable templates, components, themes and alternate skins | 2 | N | UI-001; TEMPLATE-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-012 | Multiple artboards, scaling and responsive layout | 2 | N | UI-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-013 | AI-generated editable interface from description or authorized image | 2 | N | AI-007; UI-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-014 | Native rendering/export independent of Electron/AI | 1 | N | EXPORT-001; UI-002 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-015 | Live preview, validation, undo/redo and accessibility | 1 | N | PROJECT-003; UI-002 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| CODE-001 | Project source tree, editor with syntax highlighting and search | 2 | N | PROJECT-010 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| CODE-002 | Original C++ generation and scoped AI diff editing | 1 | N | AI-010; SEC-006 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| CODE-003 | Autocomplete, symbols, diagnostics and navigation | 2 | N | CODE-001 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| CODE-004 | Error console and bounded automatic repair | 1 | N | AI-008; EXPORT-002 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| CODE-005 | Visual debugging and parameter/processing state inspection | 2 | N | GRAPH-001 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| CODE-006 | Git/version compare and controlled dependency/SDK management | 2 | N | PROJECT-010; SEC-008 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| CODE-007 | Portable source export and generated technical docs | 1 | N | EXPORT-001 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| CODE-008 | Custom DSP modules, extension interfaces and test harness | 3 | N | DSP-SYS-010; SEC-006 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| AUDIO-001 | Native test tone, offline WAV import, dry/wet playback | 1 | P | DSP-SYS-001 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-002 | Audio file format expansion, loop regions and transport | 2 | N | AUDIO-001 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-003 | Microphone/interface selection and realtime low-latency audio | 2 | N | DSP-SYS-004; SEC-003 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-004 | MIDI input, controller mapping and virtual piano | 2 | N | GRAPH-006 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-005 | Recording, multitrack audition and plugin chaining | 2 | N | AUDIO-003; GRAPH-002 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-006 | Waveform, spectrum, oscilloscope, spectrogram and vectorscope | 2 | N | AUDIO-001 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-007 | Peak/RMS/LUFS, clipping and CPU monitoring | 2 | P | QA-005 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-008 | Latency measurement, compensation and loudness-matched A/B | 2 | N | AUDIO-001; GRAPH-007 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-009 | Authorized reference plugin comparison | 3 | N | HOST-005; AUDIO-008 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-010 | Processed audio export, format controls and tail handling | 2 | N | AUDIO-001 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-011 | Audio-device recovery, realtime controls and resource limits | 4 | N | AUDIO-003; SEC-003 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| HOST-001 | Drag/drop and choose VST3, CLAP and AU inventory | 3 | P | SEC-004 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| HOST-002 | Trusted fixture CLAP host lifecycle, parameters, ports and measurements | 3 | V | QA-002 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| HOST-003 | Trusted VST3 and AU reference adapters and fixture tests | 3 | N | HOST-002; EXPORT-002 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| HOST-004 | Asynchronous worker supervisor and process-tree/resource isolation | 3 | P | SEC-009 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| HOST-005 | Authorized third-party execution under enforced OS sandbox | 3 | B | HOST-003; HOST-004; SEC-009 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| HOST-006 | Runtime parameter discovery, ranges/defaults, automatable flags and ports | 3 | P | HOST-005 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| HOST-007 | State snapshots, accessible presets and parameter restore | 3 | N | HOST-005; PRESET-002 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| HOST-008 | Runtime host lifecycle, repeated sessions and realtime/offline modes | 3 | N | HOST-005; AUDIO-003 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-001 | Repeatable protocol and provenance with measured vs inferred labels | 1 | P | DSP-SYS-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-002 | Frequency magnitude, phase, impulse response and group delay | 3 | P | ANALYSIS-001; HOST-005 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-003 | Harmonics, THD, saturation transfer and IMD | 3 | P | ANALYSIS-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-004 | Dynamics threshold, ratio, knee, attack/release and hysteresis | 3 | N | ANALYSIS-001; HOST-005 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-005 | Transients, delay, modulation, latency and tail behavior | 3 | N | ANALYSIS-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-006 | Stereo, crosstalk, phase, mid-side and correlation | 3 | N | ANALYSIS-001; HOST-005 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-007 | Parameter sweeps and multi-parameter interaction | 3 | N | HOST-006; ANALYSIS-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-008 | CPU, memory and performance profiling | 3 | N | HOST-004; QA-005 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-009 | Comparison reports, plots and export with uncertainty | 3 | N | ANALYSIS-001; MATCH-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| PRESET-001 | Own project snapshot save/load/delete and versioned storage | 1 | V | PROJECT-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| PRESET-002 | Enumerate accessible factory/user presets using authorized interfaces | 3 | N | HOST-005 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| PRESET-003 | Capture parameter/state snapshots with provenance and schema | 3 | N | HOST-007 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| PRESET-004 | Compare presets, identify relationships and sonic fingerprints | 3 | N | PRESET-003; ANALYSIS-007 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| PRESET-005 | Natural-language search, recommendation and original variations | 3 | N | KNOWLEDGE-001; PRESET-004 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| PRESET-006 | Translate measured characteristics into original reusable recipes | 3 | N | MATCH-001; PRESET-004 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| MATCH-001 | Aligned reference/candidate signal comparison and objective error metric | 3 | N | ANALYSIS-001; AUDIO-008 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| MATCH-002 | Numerical fitting of parameters and frequency-response matching | 3 | N | MATCH-001; GRAPH-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| MATCH-003 | Harmonic, dynamic, transient and stereo objectives | 3 | N | MATCH-001; ANALYSIS-004 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| MATCH-004 | Bounded genetic/Bayesian optimization and search | 3 | O | MATCH-002 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| MATCH-005 | Authorized IR/convolution modeling | 3 | N | MATCH-001; DSP-037 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| MATCH-006 | Listen, compare, iterate, save original model and uncertainty report | 3 | N | MATCH-001; KNOWLEDGE-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ML-001 | Optional consented dataset capture and train/validation/test separation | 3 | O | SEC-005; MATCH-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ML-002 | Optional original model training and inference integration | 3 | O | ML-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ML-003 | Neural model portability, latency and fallback | 4 | O | ML-002; EXPORT-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| KNOWLEDGE-001 | Local searchable provenance-aware profiles and recipe records | 3 | P | ANALYSIS-001; PROJECT-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| KNOWLEDGE-002 | Store algorithms, settings relationships, design components and engineering history | 3 | N | KNOWLEDGE-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| KNOWLEDGE-003 | Semantic retrieval and deterministic metadata filters | 3 | N | KNOWLEDGE-001; SEC-005 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| KNOWLEDGE-004 | AI retrieval and application of original recipes | 3 | N | AI-011; KNOWLEDGE-003 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| KNOWLEDGE-005 | Knowledge export/import, retention, deletion and integrity | 4 | N | KNOWLEDGE-001; SEC-007 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| TEMPLATE-001 | Versioned template manifest, original layout, parameter defaults and presets | 2 | N | PROJECT-001; UI-001 | [TEMPLATES.md](TEMPLATES.md) |
| TEMPLATE-002 | Template validation, preview, documentation and user variants | 2 | N | TEMPLATE-001; QA-001 | [TEMPLATES.md](TEMPLATES.md) |
| TEMPLATE-003 | Template catalog and search by category | 2 | N | TEMPLATE-001 | [TEMPLATES.md](TEMPLATES.md) |
| TPL-001 | Vocal compressor | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-002 | Vocal pitch correction | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-003 | De-esser | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-004 | Vocal doubler | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-005 | Channel strip | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-006 | Parametric EQ | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-007 | Graphic EQ | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-008 | Mastering limiter | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-009 | Multiband compressor | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-010 | Noise gate | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-011 | Tape saturation | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-012 | Tube saturation | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-013 | Distortion | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-014 | Bitcrusher | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-015 | Stereo widener | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-016 | Transient shaper | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-017 | Chorus | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-018 | Flanger | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-019 | Phaser | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-020 | Delay | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-021 | Plate reverb | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-022 | Convolution reverb | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-023 | Sampler | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-024 | Synthesizer | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-025 | MIDI utility | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| EXPORT-001 | Portable source generator from validated project, original DSP and native UI layout | 1 | N | PROJECT-009; GRAPH-007; UI-014 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-002 | Pinned native framework/SDK build pipeline with isolated builds | 1 | N | SEC-006; SEC-008 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-003 | VST3 effect export on Windows/macOS | 1 | N | EXPORT-001; EXPORT-002 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-004 | CLAP effect/instrument export | 2 | N | EXPORT-002 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-005 | AUv2 export on macOS | 2 | N | EXPORT-002 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-006 | Standalone executable export | 2 | N | EXPORT-002; AUDIO-003 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-007 | Native plugin GUI, stable identity/vendor and parameter bindings | 1 | N | UI-014; PROJECT-009 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-008 | State serialization, automation and latency/tail reporting | 1 | N | DSP-SYS-005; PROJECT-009 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-009 | Debug/release build options, artifacts, logs and build history | 2 | N | EXPORT-002; CODE-004 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-010 | Offline plugin runtime without CHIPDIP or external inference | 1 | N | EXPORT-003 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-011 | Instrument/MIDI and multi-output export | 3 | N | AUDIO-004; GRAPH-006 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| DIST-001 | Windows x64 installer and macOS Intel/Apple Silicon development packages | 1 | P | QA-001; EXPORT-003 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| DIST-002 | Linux packages and supported plugin formats where applicable | 4 | N | EXPORT-002 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| DIST-003 | Reproducible dependency/license manifests and artifact hashes | 4 | N | SEC-008; EXPORT-009 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| DIST-004 | Code signing/notarization with explicitly authorized credentials | 4 | N | SEC-007 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| DIST-005 | Auto-update, rollback and migration across supported OS | 4 | N | PROJECT-008; DIST-004 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| DIST-006 | DAW compatibility matrix and support documentation | 4 | N | QA-008 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| DIST-007 | Release notes, approval and distribution workflow | 4 | N | QA-009; DIST-003 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| SEC-001 | Local-first privacy and least privilege | 1 | P | CORE-003 | [SECURITY.md](SECURITY.md) |
| SEC-002 | Narrow IPC, sender and payload validation, renderer isolation | 1 | P | CORE-006 | [SECURITY.md](SECURITY.md) |
| SEC-003 | Realtime audio callback and bounded native resource safety | 1 | N | DSP-SYS-004 | [SECURITY.md](SECURITY.md) |
| SEC-004 | Safe file/bundle/asset import and private temporary storage | 1 | P | PROJECT-002 | [SECURITY.md](SECURITY.md) |
| SEC-005 | Data rights, provenance and explicit upload/training consent | 3 | P | KNOWLEDGE-001 | [SECURITY.md](SECURITY.md) |
| SEC-006 | Untrusted AI code/build isolation and human approval gates | 1 | N | AI-010; CODE-002 | [SECURITY.md](SECURITY.md) |
| SEC-007 | Credential storage, redaction, rotation and paid-provider controls | 1 | P | AI-004 | [SECURITY.md](SECURITY.md) |
| SEC-008 | Supply chain: reviewed pins/digests, licenses and dependency audit | 1 | P | EXPORT-002 | [SECURITY.md](SECURITY.md) |
| SEC-009 | OS-enforced third-party plugin sandbox and process-tree containment | 3 | B | HOST-004 | [SECURITY.md](SECURITY.md) |
| SEC-010 | Recovery, audit and security regression suite | 4 | N | QA-007; PROJECT-004 | [SECURITY.md](SECURITY.md) |
| QA-001 | Three-OS native compilation and regression CI on exact head | 1 | V | CORE-006 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-002 | DSP accuracy, silence, numerical stability, reset and rates/blocks | 1 | P | DSP-SYS-003 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-003 | Automation, parameter smoothing and state persistence | 1 | N | DSP-SYS-005; PROJECT-009 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-004 | Real AI inference, invalid-draft repair and desktop workflow | 1 | P | AI-002; AI-003 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-005 | CPU, memory, latency and long-run benchmarks | 4 | N | PERF-001 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-006 | Project migration, undo/redo, recovery and file/asset fuzz cases | 1 | P | PROJECT-004; PROJECT-008 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-007 | Security and permission regression, hostile owned fixtures | 1 | P | SEC-002; SEC-009 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-008 | Real DAW compatibility and native plugin validation | 4 | N | EXPORT-003; DIST-006 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-009 | Release acceptance and signed artifact/update checks | 4 | N | DIST-004; DIST-005 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-010 | Desktop interaction and installer acceptance tests | 1 | N | DIST-001 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-011 | Reference analysis and matching held-out benchmarks | 3 | N | MATCH-001; HOST-005 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-012 | Accessibility, responsive layout and cross-platform UX | 4 | N | CORE-004 | [TEST_PLAN.md](TEST_PLAN.md) |
| PERF-001 | Realtime deadlines, bounded buffers and allocation tracking | 2 | N | DSP-SYS-004 | [TEST_PLAN.md](TEST_PLAN.md) |
| PERF-002 | DSP CPU/SIMD profiling and optimization parity | 4 | N | DSP-SYS-011 | [TEST_PLAN.md](TEST_PLAN.md) |
| PERF-003 | Memory, startup, project scale and UI responsiveness | 4 | N | PROJECT-001 | [TEST_PLAN.md](TEST_PLAN.md) |
| PERF-004 | AI/worker timeouts, bounded concurrency, cancellation and recovery | 1 | P | SEC-006; AI-001 | [TEST_PLAN.md](TEST_PLAN.md) |
| COMMERCIAL-001 | Plugin branding and product identity tools | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-002 | Installer customization | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-003 | Product screenshots and box mockups | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-004 | User manual generation | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-005 | Preset bank packaging | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-006 | Version and changelog generation | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-007 | Optional licensing integration | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-008 | Product demonstration audio | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-009 | Marketing description generation | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-010 | Optional distribution/business integrations | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-001 | Custom DSP module SDK | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-002 | Custom UI component SDK | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-003 | Custom AI agent definitions | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-004 | Additional provider adapter SDK | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-005 | Importable DSP libraries and UI templates | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-006 | Community preset sharing | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-007 | Extension management and compatibility | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-008 | Documented internal extension APIs | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-009 | Optional marketplace infrastructure | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |



# Part III — Complete Windows wave-2 Markdown engineering archive


---

## Engineering checkpoint source: AGENTS.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# Engineering rules
- Ship working vertical slices; clearly label unsupported capabilities.
- Maintain versioned unified project schema and shared native DSP implementation.
- No allocation, file/network access or blocking locks in real-time audio callbacks.
- Test independent DSP modules, sample rates, block sizes, silence, finite values and state restoration.
- OpenCode is the planned primary AI orchestrator. Restrict tools to authorized workspace; separate credentials and untrusted builds. Never send private audio or analysis without user consent.
- Never expose private data, API keys or signing certificates in Git.
- Reference analysis uses documented host APIs and input/output measurements; mark inferences explicitly.
- Exported plugins must not require CHIPDIP or an online AI service for normal operation.
- No release until tests and actual DAW compatibility checks pass.

## Parallel integration (v3)
Read MASTER_PLAN.md and SECURITY.md before choosing work. Do not block independent creation, AI, intelligence or build tooling on incomplete external-plugin sandboxing. Use disjoint ownership and track branches for concurrent writers; inspect current develop head and CI before integration, use an expected-head lease, and preserve all existing tests. Green CI should lead to substantive code, not repeated status reports. Separate routine test CI from manual installer acceptance. Document actual execution capability and do not claim parallel agents exist unless they have been started.



---

## Engineering checkpoint source: ARCHITECTURE.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# Architecture
Electron renderer has no Node integration; preload exposes narrow IPC methods. Main process validates project data, controls native subprocesses, file dialogs and private library. Native C++ DSP is isolated from renderer. Current offline renderer generates a stereo sine, applies an ordered chain and returns a WAV plus measured RMS/peak. It is a deliberate first vertical slice, not real-time hosting.
Version 1 project format: name, toneHz, inputDb, ordered modules with stable ids and parameter values. Shared validation at IPC boundary. Later migrations must be explicit.
Planned: React/TypeScript, Konva, React Flow, Monaco, SQLite, OpenCode SDK, iPlug2, VST3/CLAP/AU host adapters. The first shell uses dependency-light HTML/JS and JSON persistence to establish the native round trip; later UI/database migration must preserve project schema.
Third-party plugin workers must not share the renderer or AI process; process isolation is not a security sandbox. Restrict filesystem/network, validate all IPC, enforce resource budgets. Do not execute untrusted binaries without appropriate OS sandboxing.

Measurement protocol builtin-steady-tone-v1: independent reset for every probe; 48 kHz, 12000 settling samples and 12000 measured samples, coherent integer-cycle tones. Response is fundamental gain at the selected input amplitude, not a claim of linear transfer for nonlinear processors. Partial THD uses harmonics 2–8 at 1 kHz; level response reports output RMS for specified input peak. The existing library preserves protocol metadata and actual numeric measurements.

Plugin Intelligence 0.3.0-alpha.1: local selected-file/bundle intake; read-only bounded VST3 moduleinfo.json parsing, explicit declared/unavailable/unreadable provenance, separate private JSON registry. CLAP and AU entries are extension-only. No plugin code is loaded. Main process owns file access and exposes sanitized metadata through narrow IPC. Next milestone: isolated format-specific worker plus trusted fixtures, then OS sandbox and authorized external execution. Do not equate declared metadata with runtime verification.

Alpha 2: the native host test harness uses a dynamically loaded repository-built CLAP gain fixture through the official CLAP factory, parameter/audio-port extensions and process lifecycle. It runs one bounded offline request per child process, with a fixed build-time fixture path, no user file inputs, finite parameter validation, bounded stereo buffers and a JSON measurement result. The independent CTest Node supervisor checks results with child timeout and output cap. Test targets are outside the app's native/bin resource directory. This is a trusted fixture integration checkpoint, not an app-facing host or sandbox; subsequent work must separate reusable host code, implement crash/timeout supervision and OS sandboxing, then integrate authorized plugins and measured profiles. VST3 and AU runtime adapters remain separate milestones.

Alpha 3 extracts a shared coherent probe accumulator and measurement serializer used by the built-in DSP chain and the trusted CLAP test worker. At 48 kHz, the worker resets fixture state between bounded probes, processes real blocks through the CLAP ABI and accumulates returned samples. The profile JSON records a distinct hosted protocol; spectral/level results are left-channel only, with a separate stereo RMS regression. Steady time is monotonic across probes. The fixture profile is not a general third-party transfer function, preset record or proof of arbitrary CLAP compatibility.

Alpha 4: `native/host-tests/supervisor.cjs` is a synchronous test-only process boundary for the fixed CLAP fixture worker. The CTest verification invokes it for successful tone/silence/profile requests; negative native argument tests remain separate. The supervisor enforces exact request and result schemas, protocol and provenance labels, expected rates/blocks/parameters, finite bounded values and fixed measurement array shapes. It uses an absolute build-provided executable, no shell, minimal inherited environment, time and output limits and typed failures. A new request uses a fresh process. The separate Node tests use repository-controlled child scripts to exercise failure paths; no synthetic measurement is presented as actual audio analysis. Do not wire synchronous test code into the desktop event loop; production needs async supervision, process-tree containment and OS sandboxing.

V3 parallel integration: project schema v1 remains stable across tracks. `packages/preset-engine` persists validated local project snapshots separately from measured intelligence records. `packages/ai-engine/proposal.cjs` validates an exact versioned data-only JSON envelope and compiles it to the existing project schema; it is not a model client or code executor. Both features use narrow main-process IPC. The serial DSP UI supports drag reorder without changing the native chain representation. Full graph and native layout renderer are still future work. The CI test matrix is independent of manual packaging, and native security constraints remain unchanged.

Alpha 2 dual AI integration: `engine.cjs` exposes a provider-neutral generateProject operation and validates the exact project envelope. `transport.cjs` limits HTTP to numeric loopback, disallows redirects, bounds response bytes and request duration, and uses typed errors. Ollama uses structured JSON schema generation with a fixed local model. OpenCode uses the documented official V2 server REST API (rather than bundling the SDK), fixed Big Pickle session model, deny-all permission rules and transient generation with session cleanup. Live smoke uses separate ephemeral Linux containers with no repository mounts or provider keys; no user-facing IPC is added. Provider-specific policy and live inference success must be independently verified before adding desktop generation.

Alpha 3: all eleven built-in stages share the native Stage class and validated v1 single-value module contract. Stateful delay/modulation buffers are bounded and allocated outside sample processing; probes reset state and label fixed-window time-varying results. chipdip-wav-process parses bounded PCM16 RIFF chunks, processes per-channel chains and writes canonical PCM16 output. Main owns selected input access, temporary snapshots and subprocess lifetime, returns bounded audio bytes for dry/wet playback, and does not store source audio. AI Studio uses the Ollama adapter through a single bounded main-process IPC and explicit draft application; no model-originated code or arbitrary URLs are executed. Optional single validation retry does not forward rejected raw output. OpenCode diagnostics distinguish create/generate/cleanup and HTTP status while suppressing raw response bodies.

OpenCode local checkpoint supersedes the hosted Big Pickle development path: config/opencode-local.json configures built-in Ollama discovery at the container's private HTTP endpoint. The V2 session adapter fixes the same provider/model and retains deny-all session permissions, bounded calls, zero reported model cost and cleanup. CI disconnects the Ollama container from the default external bridge after model acquisition; OpenCode runs only on the internal inference network. The host accesses OpenCode through loopback and a per-job random server password, not an API credential. Direct Ollama and OpenCode-over-Ollama are independently tested.

Local readiness repair supersedes the published-port/container-DNS topology: OpenCode shares Ollama's isolated network namespace and connects to 127.0.0.1:11434/v1. The smoke client enters only that namespace via nsenter, drops to the runner UID/GID, clears environment, and uses the existing host-built native renderer. No host-port publishing or source mount into the model service. Config uses the documented system-level path. Preflight checks the exact installed model and process readiness; failure diagnostics capture container state and bounded synthetic-job logs.

OpenCode response repair: only a whole single JSON Markdown fence is normalized at the provider boundary. Exact proposal validation and DSP bounds remain unchanged. The provider-neutral engine supports an explicit compact prompt profile, one bounded validation retry with a fixed error category, and a metadata-only attempt observer. Synthetic CI distinguishes response receipt, schema validation, intent verification and rendering; no raw model output is logged. The original generic Error was not sufficient to confirm which validation condition failed.

Alpha 4 creation: project schema v1 accepts an optional layout object with independent version 1, bounded canvas dimensions, hex palette and up to 16 unique module-ID bindings. Old project files remain valid unchanged. UI uses DOM-created SVG with bounded coordinates and textContent, not generated markup. Controls are bound to the existing module value rather than copied parameters. Layout-only undo/redo is bounded and resets on removal of a bound module. The native renderer continues consuming only validated module data. The AI proposal envelope intentionally excludes layout, so no model-supplied UI markup is accepted. Native GUI compilation remains a separate export milestone.

Designer editing tools (UI-004, part of UI-005) are editor-only and live in `apps/desktop/designer-tools.js`, a pure DOM-free script loaded before the renderer and unit-tested in Node. Grid (2–64 px, toggleable, Alt bypasses), smart guides (other controls' edges/centres and canvas edges/centre), marquee/shift multi-select, align, distribute, arrow nudge, duplicate and in-memory copy/paste only produce ordinary integer coordinates inside the canvas; the saved layout schema and native export are unchanged. Grid preferences are kept in renderer `localStorage`, never in the project. Because the model permits exactly one control per parameter binding and every control must be bound, a duplicate or paste keeps its source binding only when that parameter is unbound, otherwise it takes the next unbound parameter (same module first) and the user is told; with none free it is refused. Each operation is one layout undo step. No IPC was added.

Virtual QA Lab is an independent CI-only Playwright driver, not an application capability. Xvfb provides a real virtual display. The test process can use Electron main-process evaluation to replace only OS chooser return values for a temporary project file; the real app's validated IPC, disk persistence, SVG rendering, pointer interactions and native audio renderer are exercised. Relaunch uses an isolated temporary XDG profile. QA dependencies are not added to the shipped package.

Native export checkpoint: strict project validation followed by a gain-only allowlist and explicit plugin identity. Generated constants escape all text as UTF-8 octal C++ literals; parameter IDs derive from stable module IDs and collision checks. A fixed CLAP adapter uses shared chipdip::linear gain conversion and lock-free atomics, sample-time events and a bounded little-endian state stream. Source tree has independent CMake and pinned SDK; no application/AI/Node runtime is required by the compiled plugin. The build-generated repository fixture is tested at a fixed path, never a user-provided binary. Native GUI, general DSP chain, iPlug2/VST3/AU and independent DAW validation remain separate checkpoints.

VST3 initial adapter: reuse validated CLAP export planning and shared chipdip::linear conversion. Derive separate deterministic 128-bit processor/controller class IDs from explicit identity, restrict parameter IDs to the VST3 31-bit range and reject collisions with bypass. Processor/controller are separate headless SDK components, normalized parameters use sample-offset interpolation, bounded portable state and atomic values. SDK is pinned 3.8.0 with recursive gitlinks; Linux-only isolated format workflow builds source and runs the official validator. This is deliberately a narrow direct-SDK adapter; iPlug2/native UI and other platforms remain planned. No arbitrary user binary execution.

VST3 audio QA is a separate executable using SDK hosting APIs and a compile-time fixed bundle path, enabled only by the fixture QA CMake option. It measures the generated gain chain against independently computed expected values, exercises host automation and state, and does not link the generated processor implementation. The normal export does not contain the test-only host.

The expanded VST3 adapter uses per-channel shared Stage instances allocated at activation, normalized host parameter interpolation and physical range conversion. Gain-only retains its existing stateless path. Stateful stages support 8–192 kHz; low/high-pass effective cutoff is capped below Nyquist, and recursive/time stages report conservative infinite tails. Bypass selects dry output while wet state continues processing. The CI-only independent host checks mixed and time-domain chains against reference equations not linked to the production Stage implementation. Ordinary generated sources do not include these host tests.

VST3 native QA matrix now covers three trusted generated fixtures on Linux, Windows and macOS. The independent executable uses the SDK's platform-specific module loader with a fixed bundle path; the Objective-C++ macOS loader uses ARC and Cocoa. The plugin bundle uses SDK packaging, not a custom loader or application installation. Cross-platform verification pending.

Native editor integration: validated layout-bearing VST3 exports include a VSTGUI UIDescription bundled with the plugin and use final 31-bit parameter IDs as control tags. The SDK's VST3Editor connects knob/slider edits to the EditController's host gesture callbacks. The fixed CI fixture compiles the real editor on all three platforms; the independent SDK host checks controller creation, parsed resource dimensions, parameter count and platform view support. The Linux X11 test host implements IRunLoop and XEmbed, attaches a real window, checks painting and verifies the slider's normalized edit and balanced gesture callbacks. Windows/macOS attachment, native CLAP GUI, AUv2 and DAW interaction remain separate gates. The desktop Build & Export command writes source only from validated project data into a newly named folder chosen by the user; it never compiles or installs a plugin.

The isolated Win32 editor gate creates a native parent HWND in the Windows CI runner, attaches the fixed generated editor, inspects its visible child geometry, and sends synchronous pointer messages to a bound slider. Its separate test-only SDK host records begin/perform/end and the resulting controller parameter. This source is not copied into ordinary export or the desktop app; its result does not imply DAW acceptance.

The isolated AUv2 development export wraps the same generated VST3 processor in Steinberg's AUWrapper with Apple AudioUnitSDK built from a pinned source revision. It adds a local .component bundle with a copied VST3 dependency and explicitly supplied AU identity codes. The optional fixture host checks bundle metadata and factory loading in the CI build tree; independent AU audio behavior and application-facing export wait for that gate.



---

## Engineering checkpoint source: MASTER_PLAN.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# CHIPDIP master plan v3 — parallel engineering
One integrated production release, independent implementation tracks, centralized test gates. Version numbers are integration checkpoints, not a claim that earlier tracks are finished.

## Tracks
| Track | Ownership | Next deliverables |
| --- | --- | --- |
| Native | native/audio, native/host-tests | asynchronous supervision; OS-enforced filesystem/network and resource isolation; trusted VST3/CLAP/AU adapters; real-time audio/MIDI; 60 DSP modules |
| Creation | packages/project-engine, apps/desktop creation workspace | versioned project history, visual serial/parallel graph, UI layout and parameter binding, code editing, live preview |
| AI | packages/ai-engine | validated project proposal contract, OpenCode provider integration, capability-restricted specialist tools, generation/repair and knowledge retrieval |
| Intelligence | packages/preset-engine, packages/plugin-intelligence, knowledge and matching | local preset snapshots, provenance-aware measurements, parameter sweeps, authorized preset enumeration, retrieval and matching, optional neural models |
| Build | build/validation tooling and .github/workflows | fast three-platform CI, checkpoint installer workflow, native iPlug2 export and validation, signed releases only when authorized |

## Integration rules
- Work on independent tracks concurrently when execution resources permit; otherwise batch or rotate substantial deliverables, not status-only checks. Use a track branch for concurrent writers, based on a verified develop SHA. One integrator advances develop using an expected-head lease; never force overwrite.
- Every integration commit needs Windows, macOS and Linux native compilation and automated tests. Build failures are repaired before advancing that integration gate. Pending CI is not a failure, and does not require duplicate work. Independent feature-branch work may proceed without merging until the gate is green.
- Installer packaging is a distinct acceptance gate on manual checkpoint dispatch and main, not required for every routine develop change. Run it before claiming a downloadable build or merging a release. Never claim skipped packaging passed.
- Security requirements in SECURITY.md are non-negotiable. No user-imported native code before verified OS sandboxing, resource/process containment and authorization. Trusted reference fixtures are not arbitrary compatibility.
- Every eligible run should implement a tested substantial increment, document scope, commit and inspect CI. If write access or execution capability is unavailable, explicitly report that blocker; never report a status-only check as development. Do not repeatedly churn documentation.
- No changes to main, release publishing, signing, paid services or secrets without authorization.

## Current baseline
Alpha 4: desktop project editor, native offline built-in DSP, measured profiles and local library, static VST3/CLAP/AU inventory, test-only trusted CLAP worker and bounded synchronous supervisor. No external execution. The v0.4 integration line starts creation and intelligence work while native security remains unfinished.

## Product requirements preserved
Target 60 DSP modules across dynamics, EQ, distortion, modulation, delay/reverb, pitch, utilities and instruments. Advanced DSP requires independent quality tests. Creation includes native UI rendering, graph, editor and live audio/MIDI. Research includes VST3/CLAP/AU hosting, authorized preset enumeration, parameter sweeps, measurement provenance, sound matching and optional neural modeling. AI uses OpenCode, provider choices and 12 specialist roles (architect, DSP engineer, UI designer, programmer, debugger, optimizer, QA, release engineer, plugin analyst, preset specialist, modeling engineer, curator). Export uses iPlug2, VST3/AUv2/CLAP, portable source, validators, local/isolated remote builds, signing, installers and updates.
Keep observations, measurements and inferences separate; use only authorized references, no license bypass, proprietary source extraction or unauthorized redistribution. Store private data outside Git.
Release acceptance: prompt-to-plugin, manual design, native processing, repeatable third-party analysis, preset capture/retrieval, recipe application, measured matching, recovery, Windows/macOS builds, real DAW tests, offline generated plugins and security validation. No release until all applicable gates pass.

## AI testing decision
Use OpenCode Big Pickle as the first official-server integration and Ollama Qwen2.5 Coder 3B as an independent local-inference test path. Do not assume promotional free access is guaranteed; if unavailable, report the blocker without paid fallback. Both use the same data-only project generation interface. Cloud CI exercises synthetic prompts only, then validates and renders actual model output. Provider selection and real customer consent/authentication are later checkpoints.

## MVP batch alpha 3
Prioritize working prompt-to-project (Ollama), reusable shared DSP modules, local WAV A/B preview, then native export and persisted layout editor. OpenCode stays an independently verified provider track; investigate HTTP failures without paid fallback or access bypass. Live model tests and actual native render checks are mandatory for claims about each provider.

## Revised AI development provider
Replace the failing promotional hosted Big Pickle path with OpenCode plus local Ollama Qwen2.5 Coder 3B. Keep direct Ollama as independent control. No paid inference or credentials. Validate both paths through native audio smoke tests before marking them working. User-selectable models and secure production deployment remain subsequent work.

## OpenCode local readiness gate
Run 47613328893 refused host loopback connection before inference. Repair the CI-only network and configuration startup boundary without changing the working direct Ollama path. The combined path remains unverified until a real generated project passes native rendering and gain verification.

## Verified AI and creation milestone
Commit d1cd7de passed Windows/macOS/Linux and both live AI paths (47618114002, 47618113965); OpenCode repaired invalid JSON and rendered the requested measured gain. Advance the independent creation track with persisted data-only UI layouts, bound knobs/sliders and editing history. Next build track: actual native plugin export and independent host validation; do not equate desktop SVG preview with an exported plugin.

## Desktop interaction acceptance gate
Following verified Alpha 4 regression and AI tests, use the Virtual QA Lab to test the running Linux Electron designer with synthetic projects and native measured output. Require the report and screenshots before claiming interaction acceptance; OS file chooser interaction, other desktop platforms and DAWs remain separate gates. Native plugin export is the next implementation track after this gate.

## Verified Linux designer and native export slice
3e39042 passed actual Electron designer interaction under Virtual QA Lab (47620418174), with all three regression jobs green (47620418195). Start native export with gain-only CLAP source generation, fixed template, stable parameter IDs, explicit identity, state and independent host validation. This does not waive the broader iPlug2, VST3, AU, native GUI, advanced DSP or actual DAW requirements. Windows/macOS desktop interaction remains pending.

## Expanded export gate
Gain export passed all three OS jobs on f2fc335; Linux desktop QA remained green. Extend the export allowlist to seven existing prototype non-buffered stages using the shared DSP implementation and a separate mixed fixture host. Do not claim VST3 or buffered stages until independently tested; keep the original gain automation and state checks.

## Time-dependent DSP export checkpoint
After all six jobs passed on bba1573, extend the fixed-template CLAP exporter to the four remaining prototype stages and verify the generated time-domain chain against independent reference equations. Maintain all existing tests, bounded feedback and preallocated buffers. The next format milestone is VST3/iPlug2 integration after the new gate is green; no native GUI or DAW release claim.

## VST3 initial gate
All eleven prototype CLAP stages verified on fbc07e5, with all six jobs green. Start independent headless VST3 gain-chain source generation and official Linux SDK validator gate. The direct SDK slice establishes format boundaries, without cancelling iPlug2/native GUI, all DSP export, Windows/macOS format tests or independent DAW acceptance. Do not equate a passing validator with measured gain parity or actual DAW compatibility.

## VST3 measured audio gate
f73342c passed official Linux VST3 validator (47/47) and all standard regression and desktop gates. Add independent SDK host audio measurements for the fixed generated gain fixture; preserve validator as a separate test. After this gate, expand VST3 to shared prototype DSP stages and additional OS validation. No native UI or DAW claim.

## VST3 shared DSP expansion
2e192fb passed Linux official and independent gain audio gates (47625226262). Extend VST3 to the eleven prototype stages with the original gain fixture preserved, plus independently measured mixed and time-domain fixtures. Require all three Linux VST3 jobs and cross-platform regression before claiming expanded support. Then extend native VST3 validation to Windows/macOS, integrate exported UI and build workspace. Keep the complete 60-module target and iPlug2 requirement.

## Cross-platform VST3 format gate
Expanded Linux VST3 fixtures passed official and independent gates on a461b8b (47626126949); standard regression and desktop acceptance passed. Extend the unchanged three fixture tests to Windows and macOS using the SDK native loaders. Require all nine OS/fixture jobs before claiming full cross-platform prototype VST3 coverage. Then implement native exported UI and integrated Build & Export, preserving iPlug2 and actual DAW acceptance requirements.

## Isolated native layout track
While cross-platform VST3 CI runs, use track/native-layout-contract from verified a461b8b. Add shared C++ layout and control interaction contract for generated CLAP/VST3 source, then connect native OS editor surfaces and format gesture adapters after integration. Do not claim a working native editor until host-attached drawing and real interactions are tested. No main changes.

## Native editor interaction gate
a3120b6 passed Linux X11 attachment, painting and VST3 host gesture checks, plus Windows/macOS editor contracts and all existing VST3, CI and Virtual QA jobs (47665463813, 47665463762, 47665463733). Integrate with the verified desktop source export, then test Windows/macOS host attachment independently. AUv2, standalone export and CLAP native GUI remain separate milestones; no DAW acceptance or signed release claim.



---

## Engineering checkpoint source: README.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# CHIPDIP
AI-assisted audio plugin creation and research studio. Windows and macOS are target platforms.

## Development checkpoint 0.4.0-alpha.4
The desktop includes a project editor, native offline DSP renderer, repeatable tone measurement, local recipe library, and source-only CLAP/VST3 exporters. External plugins are never executed by the application.

Prerequisites: Node.js 22+, CMake 3.20+, C++20 compiler (Visual Studio Build Tools on Windows, Xcode command line tools on macOS).
```sh
npm install
npm run native:build
npm test
npm start
```
Use the project editor to arrange gain, low-pass and saturation stages, render a generated test tone, listen to the result, and save its measured profile. Save and reopen a project using the native file dialogs. Use the library to restore a saved recipe.

`npm run package` creates an unsigned installer on the current OS after building the native engine. GitHub Actions validates Windows, macOS and Linux builds on routine commits. Installer packaging runs on manual workflow dispatch and main; artifacts are unsigned development builds, not signed releases.

See MASTER_PLAN.md, ARCHITECTURE.md, AGENTS.md and SECURITY.md. Native third-party hosting, advanced matching and signed production packaging remain planned.

The second checkpoint adds native steady-tone measurement: 18 frequency points (fundamental gain and phase), 1 kHz harmonics H1–H8 and partial THD, and an eight-level input/output curve. The protocol and measurements are saved with the existing local recipe record. Measurements characterize built-in stages only, at 48 kHz; no external plugin hosting or algorithm inference yet.

Plugin Intelligence inventory: choose or drop a VST3, CLAP or AU component file/bundle. VST3 optional moduleinfo.json (JSON5) declarations can expose vendor, version and classes; current and legacy locations are supported. Other formats are registered by extension only. This is static inspection, not compatibility verification or DSP analysis. The local registry supports persistence, deduplication and removal. Native hosting, parameter/preset inspection and OS-level sandboxing remain outstanding.

Alpha 2 adds a test-only CLAP hosting worker using the official CLAP 1.2.10 headers pinned to commit 195b42a004144fab0b3cf95e9c067187d15365b7. CTest loads only the repository-built reference gain module in a separate process, discovers its parameter/ports, sets gain through CLAP events and measures stereo output at several sample rates and block sizes. The SDK is fetched during CMake configuration; Git and network access (or a prepopulated FetchContent source) are required. Test worker and fixture are outside packaged resources. Use -DCHIPDIP_CLAP_HOST_TESTS=OFF only for offline core builds, not the CI acceptance gate. Arbitrary CLAP/VST3/AU execution, OS sandboxing, real-time hosting and preset enumeration remain unavailable.

Alpha 3 connects the shared steady-tone analysis engine to actual samples returned by the repository-built CLAP reference fixture. The test-only worker has a 48 kHz profile mode measuring 18 frequency/phase points, partial THD and eight input levels; CTest checks known gain/phase and level-response values, stereo host regression and deterministic profiles. Measurements use the left channel, and the right channel is checked for finite output. No arbitrary plugin loading, user-facing analysis or profile persistence has been enabled.

Alpha 4 adds a test-only trusted worker supervisor used by actual CLAP integration tests. It validates requests and measurement result schemas, rejects malformed or mismatched results, runs with an allowlisted environment and bounded time/output, and reports typed errors without returning raw diagnostics. Node tests exercise process exit, signal termination where supported, timeout, output overflow and subsequent recovery. This is not an OS sandbox or production worker service; CPU/memory and descendant-process containment are still outstanding. The desktop cannot execute imported plugins.

V3 parallel plan / v0.4 alpha 1: create named local project presets, recall or remove them, drag to reorder the serial DSP chain, and import validated data-only project proposals. The proposal contract is the initial AI integration boundary; OpenCode is not connected. Presets capture user project settings, not external plugin presets or measured third-party behavior. Native external execution remains disabled. CI still compiles and tests all three operating systems; installer packaging is a separate manual checkpoint. Use the updated MASTER_PLAN.md to select independent work.

## AI development integration (alpha 2)
The provider-neutral generation engine accepts a bounded text description and validates the returned JSON through the existing project schema. The initial adapters target Ollama `qwen2.5-coder:3b` via its local structured-output API and the official OpenCode 2.4.5 server with `opencode/big-pickle`, using fresh deny-all sessions and only transient generation. No paid fallback or provider credentials are configured. `CHIPDIP AI live smoke` automatically runs on relevant develop pushes using two separate Linux runners, version-tagged Docker images and a synthetic reference gain prompt. Each job checks the actual model result, renders it using the native engine, and verifies the measured -6 dB gain. Unit tests use controlled HTTP responses; they do not prove live inference. Live jobs are separate from mandatory cross-platform regression CI and must pass before claiming a provider works. OpenCode free availability and terms may change; never bypass rejection or submit private data. No model weights or runtime binaries are committed. The live workflow is not production hosting; desktop provider controls and AI agents remain unfinished.

## Alpha 3 MVP batch
Adds eight built-in one-parameter DSP stages: high-pass, 4:1 compressor (5 ms attack, 50 ms release), peak clipper (not a lookahead limiter), envelope gate, short feedback delay, tremolo, modulated chorus and single-comb ambience (not a full reverb). All processing uses the shared C++ Stage implementation; delay buffers allocate at setup and reset between measurements. Time-varying and echo measurements are fixed-window results, not steady-state transfer functions. The desktop can choose and process PCM16 mono/stereo WAV at 44.1/48/96 kHz for up to 30 seconds and compare dry/wet playback. Channels process independently; dynamics are not stereo-linked. No real-time processing, advanced audio formats or plugin export. AI Studio requests a validated draft from a trusted Ollama server at 127.0.0.1:11434 with Qwen2.5 Coder 3B; the user must explicitly apply it. No server is bundled or auto-installed on a user's computer, no cloud fallback. The engine supports an explicit bounded single validation retry, with no automatic provider fallback. Cloud inference passed for Ollama at alpha 2 (run 47609402947); OpenCode live test failed with an HTTP error and remains development-only. New diagnostics capture only HTTP status and request phase, not provider response bodies. Alpha 3 CI and desktop runtime verification remain required.

## OpenCode local inference checkpoint
The hosted Big Pickle smoke test returned HTTP 503 during generation. The default OpenCode development adapter now selects `ollama/qwen2.5-coder:3b` instead. The live CI job pulls the known model into Ollama, then disconnects its external bridge and starts OpenCode 2.4.5 on the same internal Docker network. A read-only OpenCode configuration selects Ollama and denies every other provider, tools, MCP and web search. No hosted AI API key is needed. The independent direct-Ollama smoke test remains intact. The combined smoke verifies actual model output against the project schema, with one optional validation correction, and renders and measures the -6 dB reference chain. Combined inference has not yet passed CI at the time of this change. The desktop remains direct-Ollama; no production server, autonomous agents or paid service is deployed.

## OpenCode local readiness repair
Run 47613328893 failed before generation: the host's loopback port 4096 refused connections. Direct Ollama and the three-platform CI passed. The exact original startup cause was not recorded because container logs were absent. This revision removes published ports from the combined test, puts OpenCode in Ollama's already-isolated network namespace, points its provider to shared loopback, and uses a runner-owned unprivileged client entering only that namespace. The system config is explicitly mounted at /etc/opencode/opencode.json. Readiness checks distinguish container exit from timeout and report bounded startup logs on failure. No provider keys, public inference ports, or paid fallback. Combined live verification is still required.

### Local inference validation checkpoint
Run 47617661877 confirmed the shared-loopback readiness repair: the expected Ollama model was present, OpenCode served requests, and the server was still running without OOM at failure. The subsequent generic Error did not identify the exact generation/validation problem. The new smoke uses a compact no-example-values prompt for OpenCode, unwraps a single complete JSON fence before strict schema validation, records bounded validation categories and checks requested fields separately from native rendering. Direct Ollama retains its existing example prompt and structured schema. No hardcoded generated project, no bypass, no paid fallback. Combined live success remains unverified.

## Alpha 4 creation milestone
OpenCode + Ollama live test and all three platform regression jobs passed on d1cd7de (runs 47618113965 and 47618114002). The first OpenCode reply had invalid JSON; a bounded correction produced a valid project and native measured -6 dB gain. This milestone adds a manual UI Designer with editable canvas size and palette, draggable bound knobs/sliders, labels, coordinates, layout-only undo/redo and parameter preview through the existing native offline engine. Optional versioned layout data persists in existing project and preset snapshots. AI proposals remain DSP-only. The SVG canvas is a desktop preview, not a native exported interface. Native export, DAW testing and desktop interaction verification remain pending. New CI is required.

## Virtual QA Lab (Linux designer checkpoint)
Alpha 4 commit d759b09 passed all three regression jobs and both live AI jobs (47619340088, 47619340090). The dedicated desktop QA workflow starts the real Electron application under Xvfb with Playwright 1.59.1, an isolated synthetic profile and Chromium sandbox requested. It tests canvas resize, control type and label, actual mouse drag, snap coordinates, layout undo/redo, two-way DSP binding, native -6 dB measurement, project save and reopen across process restart, stale binding removal and renderer errors. Only native file chooser selections are substituted by the QA driver, not the IPC, actual file IO, renderer or DSP. Screenshots and a JSON report are uploaded as GitHub artifacts. Linux desktop interaction is a new gate; Windows/macOS desktop and actual native dialogs remain unverified. No native export claim until a compiled plugin passes independent validation.

### Virtual QA startup repair
Run 47620033431 passed the display and native build steps but Electron exited before Playwright connected; the generic driver error did not establish the underlying cause. Pin the QA runner to Ubuntu 24.04, preflight the installed Electron executable/shared libraries, explicitly launch that executable and entry point, and conditionally load a QA-only AppArmor user-namespace profile for that exact binary when Ubuntu restricts namespaces. Retain Chromium sandboxing and remove the profile after the job. Capture Playwright browser process diagnostics and preflight logs as artifacts even if launch fails. The scoped profile follows Chromium's documented developer-build approach; live interaction is not yet verified. All three regression jobs passed on e50e23e.

## First native export checkpoint
Linux desktop QA passed on 3e39042 (47620418174; evidence artifact 15975411632), alongside all three regression jobs (47620418195). The new source generator accepts a validated project containing 1–16 gain stages and an explicit reverse-DNS identity: `node packages/export-engine/clap.cjs project.chipdip com.vendor.product new-output-directory`. It writes a portable C++20 CLAP source tree, pinned SDK build instructions and manifest. CI compiles a repository-owned two-gain export and independently loads its actual dynamic library to check sample-accurate automation, stereo audio, rate changes, float32/64 and state restoration. The build uses the shared DSP gain conversion; no allocation or network in process. This is a limited development export, not a verified DAW release, native UI or complete DSP export. New CI required.

## Expanded native CLAP checkpoint
The gain export passed Windows/macOS/Linux on f2fc335 (47621615214), with the Linux desktop QA passing all eleven checks (47621615208). The next export accepts gain, low-pass, high-pass, saturation, prototype compressor, hard peak clipper (legacy limiter token), and gate. Real-time processing reuses the existing Stage algorithm, constructs stereo state at activation and changes supported coefficients without allocation or resetting history. Filter projects require rates above 36 kHz so the entire exposed cutoff range is valid. The original gain host test remains; a new mixed export host compares samples to explicit independent equations at 44.1/48/96 kHz, with filter automation and independent stereo channels. New CI is required. Delay and modulation, VST3/iPlug2, UI integration and real DAWs are still pending. GitHub's older action runtime warnings are maintenance items rather than failed tests.

## Complete prototype CLAP export checkpoint
Seven-stage mixed export and all six CI/AI/desktop jobs passed on bba1573 (47622531423, 47622531400, 47622531481). The next checkpoint enables all eleven existing prototype stages in CLAP, including delay, tremolo, chorus and comb ambience. Delay history is allocated for the full 100 ms range at construction; automation changes the read tap, not memory size. Tremolo and chorus retain phase; ambience feedback remains bounded. A separate generated plugin and independent history-indexed host compare real sample output at three rates, automate all four parameters and check stereo isolation and reset. Existing gain and mixed tests remain. This is not a claim of all 60 production modules; abrupt delay-time changes may click and tail reporting, smoothing, native GUI, VST3 and DAW validation remain outstanding. New CI required.

## VST3 initial native format checkpoint
Commit fbc07e5 passed all six jobs (native 47623153963, AI 47623153860, desktop 47623153911). All 11 prototype stages are now covered by the three generated CLAP fixtures. The first VST3 source-only generator accepts gain chains, uses stable separate processor/controller IDs, valid 31-bit parameter IDs, shared gain conversion, normalized automation, bypass and bounded state. A dedicated Linux build uses the official MIT-licensed VST3 SDK 3.8.0 pinned at 9fad9770f2ae8542ab1a548a68c1ad1ac690abe0 and its recursive submodule revisions, builds an actual bundle and invokes the official validator. This is a direct SDK headless vertical slice, not a substitute for planned iPlug2/native GUI integration. Linux compilation and validator results are pending; Windows/macOS VST3, measured host gain parity, more DSP, native GUI and DAWs remain separate gates. Source CLI: `node packages/export-engine/vst3.cjs project.chipdip com.vendor.product new-output-directory`.

## VST3 measured audio checkpoint
The initial Linux VST3 bundle passed Steinberg's official validator: 47 passed, zero failed on f73342c (47624727349). All three platform regression jobs and Linux desktop QA also passed. The next CI-only host uses SDK hosting interfaces to load the generated gain fixture from its fixed build path and separately checks expected -3 dB net gain, sample-offset gain ramp, bypass, in-place operation, silence flags, mono/stereo, float32/64 and state/controller restoration across 44.1/48/96 kHz. The host is not linked into the plugin and is not copied into normal exports. New CI results are required. VST3 remains gain-only and Linux-only verified; other platforms and broader DSP, native UI and DAWs are pending.

## VST3 prototype DSP expansion checkpoint
Commit 2e192fb passed the official Linux VST3 validator (47/47) and independent gain test (12/12 configurations, measured -3 dB) in run 47625226262; three-platform regression and Linux desktop QA passed too. This increment extends the fixed-template VST3 source generator to all eleven existing prototype stages using shared Stage processing. Separate gain, mixed and time-domain fixtures retain official validation and independent audio comparisons, including 32/64-bit, mono/stereo, three rates and automation. Stateful buffers allocate at activation, not during processing; gain-only path retains prior behavior. Stateful stages accept 8–192 kHz; filters clamp effective cutoff below Nyquist. Recursive filters and feedback stages conservatively report infinite tail. These are prototype algorithms; parameter smoothing, tail optimization, native UI, Windows/macOS VST3 and DAW acceptance remain pending. New CI required.

## Cross-platform VST3 validation checkpoint
On a461b8b all three Linux generated VST3 fixtures passed (141 official tests, 36 independent audio configurations, 47626126949), alongside the three standard regression jobs and Linux desktop QA. The validator logged rejected out-of-range rates for stateful effects while its final suite returned success; the 8–192 kHz limit remains. The next checkpoint expands the exact same gain/mixed/time fixture tests to native Windows and macOS, using the official SDK platform loaders, Cocoa linkage on macOS and Windows shell libraries. CI generates all nine OS/fixture combinations independently. No personal-device installation, signing certificates, notarization or release publication. New tests are required before declaring cross-platform VST3 verified.

## Native layout contract (isolated track)
This increment converts the persisted version-1 designer layout to native C++ constants for both format exporters, binding controls by module ID to each format's final parameter ID. It includes an allocation-free UI-thread gesture and geometry model with normalized/physical conversion, deterministic overlapping hit tests, balanced host edit gestures and input validation. Actual OS window creation, painting and DAW/controller adapters are not implemented; generated plugins remain headless. Standard native tests compile generated layout headers for both formats from a synthetic knob/slider project. Source tests cover legacy layouts, invalid bindings and escaped labels. Integration requires green track and develop CI.

## Desktop source export
Build & Export accepts the current validated project, an explicit reverse-DNS plugin ID, a new folder name and either CLAP or VST3. The main process uses a user-selected parent directory and the existing fixed source generators. It refuses existing output folders and never invokes a compiler, installs a plugin or executes user code. The packaged desktop includes the trusted generator templates. The Virtual QA Lab checks real desktop IPC, filesystem output and rejection of duplicate folders and invalid identities. Compilation and actual DAW interaction remain separate gates.

VST3 exports with a saved designer layout now include a VSTGUI native editor resource. The fixed fixture compiles and passes an independent SDK host view check on Linux, Windows and macOS. On Linux, the CI host attaches the editor to an X11 window, checks visible painting, sends a pointer gesture to a slider and verifies the generated parameter ID, normalized value and balanced begin/perform/end callbacks. Windows/macOS window interaction, DAW acceptance and the CLAP native editor remain pending. Exports without a layout keep their original headless path.



---

## Engineering checkpoint source: SECURITY.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# Security
Report vulnerabilities privately to the repository maintainer. Do not upload sensitive plugin binaries, credentials, presets, user audio or private measurements.
Current shell: context isolation, sandboxed renderer, no Node integration, no remote navigation, narrow IPC, validated numerical input, native child process without shell, bounded duration and output, local user-data storage. Imported plugin execution is not implemented. Future sandboxing and signing are release blockers.

Static plugin intake does not execute plugins or recursively scan disks. Only selected plugin paths are inspected; optional VST3 metadata is size-limited and symlink paths rejected, with containment and regular-file checks. These are defense-in-depth, not a complete sandbox against concurrent malicious filesystem changes. Registry paths remain local and are omitted from renderer responses. No cloud upload, preset extraction, or binary execution. The future runtime host remains gated on sandboxing and resource controls.

Alpha 2 introduces only a build/test-time native CLAP worker. It loads a repository-built fixture at a fixed generated path; no renderer IPC, registry entry or user-supplied path can invoke it. Test requests use bounded numeric inputs, a one-second generated tone or silence, and supervisor time/output limits. The worker and fixture are not shipped in native/bin. Process separation is not a security sandbox. Do not extend this worker to arbitrary binaries until an OS sandbox and explicit authorization policy are implemented. The CLAP SDK is pinned to a reviewed upstream commit; include its MIT notice with any later redistributed SDK-derived components.

Alpha 3 adds only a bounded 48 kHz test profile mode for the same fixed fixture path. No arbitrary paths, file/audio import, user IPC, network calls or additional binary execution permissions are introduced. The host supervisor retains the existing timeout and output cap. Production sandboxing remains mandatory before external binaries are enabled.

Alpha 4 reduces test-worker exposure via a minimal environment (Windows system directory variables only, plus fixed locale), no shell, absolute trusted executable, bounded request and measurement JSON, child timeout and output limits and sanitized failure codes. These are not enforceable memory/CPU quotas or filesystem/network isolation, and do not guarantee termination of descendant processes. The test harness accepts a build-system worker path only; no user or renderer routes exist. No arbitrary third-party execution is permitted. OS-level sandbox and resource/process-tree enforcement are remaining gates.

V3: user preset snapshots are local, capped and validated at persistence boundaries. Project proposals are bounded exact JSON structures limited to built-in module identifiers and numeric settings; no file paths, commands, custom code, provider credentials or execution are accepted. No new network access, plugin binary execution or AI provider connection is enabled. Parallel development cannot waive native sandbox, real DAW or signing gates.

Dual AI development test: adapters are not wired to renderer IPC. Only synthetic prompts are sent in live CI; no private audio, analysis, repo credentials or user prompts are passed to providers. The OpenCode official server is password-protected, loopback published, with no repository mount or provider key and a fixed free-model selection; deny-all session permissions and no paid fallback. A returned nonzero or unknown cost is rejected, but that post-response check is not a billing enforcement mechanism. Ollama is local and fixed to a downloaded model, no cloud fallback. Tags are version-pinned but model/image digest verification is still a release-hardening requirement. Do not bypass provider restrictions or confuse containers with a production native-plugin sandbox. No permanent inference service is deployed.

Alpha 3: AI Studio uses only the fixed loopback Ollama endpoint, with explicit prompt submission and no private audio, paths, project library or cloud fallback. It assumes a trusted local service; desktop does not install or authenticate that service. Generated data is validated and reviewed before application. WAV ingestion is a user-selected file, capped at 12 MiB and 30 seconds, snapshot in private temp directory, parsed in a bounded native subprocess and cleaned up. PCM16 only, 1-2 channels and three explicit sample rates. No arbitrary plugin execution, no AI access to files or credentials, and no bypass of OpenCode restrictions. Independent channel processing and hard clipping are preview limitations.

Local OpenCode checkpoint: no hosted model credentials are passed to the workflow. Only a synthetic test prompt is submitted. After pulling the fixed model, the combined job removes Ollama's external bridge connection and places both containers on an internal Docker network. The OpenCode policy denies all providers except Ollama, and denies tools/MCP/web search; the session itself also denies tool permissions. The server is accessible through a loopback published port and ephemeral random password. Only the config file is mounted read-only, not repository contents. These are CI containment measures, not proof of a production security sandbox. The model and image tags remain mutable until digest pinning; do not enable paid fallback. The independent direct-Ollama test remains unchanged.

Readiness repair: combined inference containers share an internal-only network namespace; no host-published port. The CI client enters only that namespace, with the runner's UID/GID and sanitized environment, while retaining access to trusted host-side test files. No GitHub or paid provider credentials are passed to the inference containers. The ephemeral server password and its Basic-auth encoding are masked. Only the read-only system config is mounted; failure logs are bounded and contain synthetic test context only. This is not a production isolation guarantee.

Alpha 4 interface design uses bounded data-only layouts: fixed supported controls, unique validated module references, integer geometry, strict hex colors and plain-text labels. No external assets, HTML, JavaScript, executable code, URLs or plugin binaries are accepted by the layout contract. Existing main-process project validation covers saved/opened projects, presets and render requests. No new network access or third-party execution.

Desktop QA runs trusted repository code with synthetic projects only and no provider credentials or external plugin binaries. It uses an isolated temporary profile, requests Chromium sandboxing and asserts the app's configured sandbox/context isolation/Node integration settings; no public remote desktop or application test IPC is added. The test driver temporarily substitutes file chooser selections in the main process. Artifacts contain only synthetic QA screens and bounded diagnostics, not user data.

Linux QA startup repair: the ephemeral runner may require an AppArmor profile granting userns to the exact Electron executable installed for the test. This is a narrowly scoped exception to Ubuntu's user-namespace restriction, not global policy changes, and it does not disable Chromium's sandbox. The profile is removed after the test. No production or personal-device policy changes, no setuid helper installation, no --no-sandbox, and no new app-facing capabilities. Launch logs contain synthetic test context only.

Native export generator accepts data-only validated gain projects and explicit identity, emits fixed templates and escaped constants, refuses existing output directories, and does not execute model-supplied source. CI loads only its repository-owned generated binary at a fixed build path; no app-facing arbitrary build execution or plugin hosting introduced. Pinned CLAP SDK MIT notice must accompany redistribution; generated unsigned development output is not a production release. Native user code execution and external hosting remain gated.

VST3 export checkpoint: fixed trusted templates only, bounded validated gain projects, explicit identity and escaped constants, new output directory required. Dedicated Linux CI builds a repository-owned synthetic project using the pinned official MIT SDK and verifies submodule revisions, runs only its generated VST3 bundle with the official validator, disables automatic plugin installation links and uploads synthetic evidence. No hosted inference, user-provided code, signing, or release. Include SDK license notice in later distributions.

VST3 fixture audio QA loads only the CI-generated trusted bundle at a compile-time fixed path, no arbitrary plugin path argument or user binary. The optional test executable is not copied into ordinary generated source or shipped application. Official validator is retained; evidence contains synthetic measurements only.

Cross-platform VST3 QA preserves the fixed trusted synthetic fixture paths and official SDK pin. No arbitrary binary path, renderer execution, automatic plugin-install link, certificate or notarization access. SDK bundle construction on cloud runners is a development-only build; it does not imply signed distribution or DAW acceptance.

The native VST3 editor resource is generated from the bounded validated layout, with XML-escaped labels, numeric color values, fixed control types and parameter IDs from the validated exporter. VSTGUI UI scripting is disabled. The desktop export IPC is restricted to the application main frame and validates the project, format, identity and folder name before the user selects a parent directory. Exports refuse existing folders and copy only repository-owned templates; the desktop does not compile generated code or load the result. Generated source remains an unsigned development artifact.

The X11 editor interaction host runs only in CI against a repository-generated synthetic bundle at a fixed build path, inside Xvfb. The lightweight event loop and host frame are fixture-only; they do not expose arbitrary plugin loading in the desktop app or claim a security sandbox for third-party binaries.

The Win32 editor interaction host likewise loads only the fixed CI-generated VST3 bundle at a compile-time path and creates no plugin installation link. It is test code, not an application-facing third-party plugin host or sandbox.

The isolated AUv2 source track reuses validated VST3 source and requires explicit four-character manufacturer/subtype values. Its pinned official AudioUnitSDK source is compiled only on the macOS CI runner. The generated wrapper copies its VST3 dependency into a local .component bundle and does not install, sign, notarize or run a downloaded binary. The fixed CI inspection host loads only that generated fixture at a compile-time path. Manufacturer-code ownership and real AU audio/DAW acceptance remain separate gates.



---

## Engineering checkpoint source: docs/creator-ai-live-v2.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# W04 desktop live v2 candidate

Base 5809514 already contains the reviewed proposal and consent/template surfaces. Reuse exact matching translator/proposal schema and W04 provider implementation from 829f27b. Explicit advanced generation sends only typed prompt to local Ollama, keeps the base snapshot local, returns only validated raw JSON, and requires separate preview and apply. Discard stale responses. Last applied proposal has guarded one-step undo. Existing v1 unchanged except shared busy controls and guarded undo. Added actual local Ollama + Electron scenario (generation, review, apply, native gain, save, undo, reopen). Do not claim live acceptance until CI passes; OpenCode v2 is provider-mock tested, not desktop live. No custom code execution, no external providers or workflow changes.



---

## Engineering checkpoint source: docs/creator-catalog-consolidation.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# Creator catalog consolidation — entry gate

Base expanded Windows source 8f05be25dd49b2b7370c2a79d87051f3cefb49cd. No production module changes in this preparation checkpoint. All A8/A10 repairs and A9/A12 catalog workflows passed on their respective exact heads, not yet on a combined tree. Reconcile in this order:
1. ea561a46c14d0841aacabca9494a6dc0bdaf84c6 A9/A12: transient_shaper, upward_compressor, plate_reverb, room_reverb, hall_reverb.
2. 985e44b32fe71d6371eaf60d873884d2ad15c03a A8: pan, mono, polarity_invert, mid_side. This lane branches from 4a68ac3; use a reviewed three-way merge and retain expanded modulation and feedback delay.
3. 63be6dd06adc9f21bcadedfa3b7904563b6d20f3 A10: graphic_eq. Keep exact nine-parameter fixture validation and default-unity regression.

Expected union: 59 registry kinds (49 expanded + 5 + 4 + 1). All shared JS registry definitions matched exactly. This is NOT 59 of 60 permanent DSP requirements. Preserve existing order/IDs, all ranges/defaults, legacy delay and states. Reference fixture creator-catalog-expected.json records exact union. Run `node scripts/verify-creator-catalog.cjs` only after production reconciliation; it intentionally rejects incomplete registries. It is a schema gate, not native verification.

Native reconciliation: inspect 23 overlapping catalog/expanded paths, plus A8/A10 overlaps. Preserve slots 0–9, graphic bands 10–16, feedback 17, damping 18; inspect actual native enum positions/serialized identifiers independently. Unify stage configurations and versioned CLI argument formats, retaining old readers. Reconcile all preview and export adapters, CMake fixture generation and resource integrity/package inventory. Preserve expanded W01/W05/W07 and A1/A2/A3/A6. No wholesale ours/theirs. Run original goldens and mutants, registry/state compatibility, actual native CLAP/VST3/standalone processing, desktop QA, exact-commit Windows/Linux full integration matrix. AUv2/macOS deferred by owner. No publish/sign/paid resources or promote main/develop. Do not alter workflow scope without separate approval. Update permanent DSP matrix only against evidence.



---

## Engineering checkpoint source: docs/creator-catalog-stage-a10.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# Complete 59-kind catalog candidate

Exact schema union verified against creator-catalog-expected.json. Graphic EQ is appended after the 58-kind candidate; its band slots 10–16 coexist with feedback 17 and damping 18. Includes original nine-parameter state/fixture tests and missing reverb header repair for utility mutant builds. No workflow modifications. This is a candidate, not an accepted build. Windows/Linux native and desktop CI must prove the combined tree. AUv2 remains deferred.



---

## Engineering checkpoint source: docs/creator-catalog-stage-a8.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# A8 combined checkpoint

Append pan, mono, polarity_invert and mid_side after the 54-kind source. Preserve A11 and A12 registry positions, state tags and all existing tests. Exact schema check: 58/59 definitions match, graphic_eq outstanding. Original A8 desktop pointer and independent audio fixtures included. AUv2 remains deferred. CI required before promotion.



---

## Engineering checkpoint source: docs/creator-catalog-stage-a9-a12.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# W03: A9/A12 integration candidate (54 kinds)

This candidate combines the native A9/A12 algorithms and independent fixtures with the expanded 49-kind source. Preserves feedback_delay, rotary_speaker, ping_pong_delay, legacy delay, and the original desktop feature set. Native slot 17 feedback, slot 18 damping; legacy CLI readers retained, new --v2-catalog accepts both. Combined test gate is pending; this is not an accepted installer source. A8/A10 still need to land before the exact 59-kind union script can pass. AUv2 acceptance remains deferred. Verify exact-commit CI, native state and binary audio, including mixed dynamics/reverb/delay. Preserve all pre-existing tests. No main/develop promotion or workflow changes.



---

## Engineering checkpoint source: docs/creator-graph-recovery.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# Graph-aware recovery candidate

Base: independently accepted Creator Beta 5809514. Imported A7/W02 graph compiler/editor/envelope from dd84561. Reuse existing W07 bounded atomic project store and hashed restore points, preserve ordinary v1/v2 file format. Decode/revalidate graph drafts on save/open and restore, retain topology and positions, report correct revision metadata. Graph execution remains fail-closed for incomplete, mono and parallel graphs; native parallel preview/export is not enabled. Existing graph desktop scenario extended with corrupt-document recovery. Existing tests retained; combined Windows/Linux acceptance required before integration. No workflow edits or main/develop promotion.



---

## Engineering checkpoint source: docs/creator-tools-foundations.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# Creator tools foundations

Base 5809514. Reuses the locally tested analysis, source-inspection and synthetic gain-fit foundations. Waveform/FFT and per-channel sample peak/RMS/correlation are connected to existing decoded dry/wet PCM; playback and native DSP are unchanged. Code Studio is restricted to the last successfully generated source folder with bounded UTF-8 text, SHA-256, no arbitrary path or code execution. Gain fitting is a test-only positive scalar recipe foundation with held-out errors, not an external plugin host or generic matching UI. Source explorer permits only regular top-level files and refuses symlinks/hard links. Physical devices, latency compensation, advanced analysis, revision comparison and syntax highlighting are outstanding. CI pending.



---

## Engineering checkpoint source: docs/creator-verified-features.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# Creator feature consolidation

Base 5809514 contains W01 layout v3, W06 template chooser, reviewed proposals, project recovery and owned measurement/consent. Merge verified live local v2 AI checkpoint e28f94f with verified creator tools 9923d9e (12/12 scoped workflows each). Reconcile HTML and preload explicitly; merge disjoint main/renderer changes; preserve original tests. This candidate still requires combined acceptance; DSP catalog integration and graph recovery/native graph routing remain separate. No workflow edits, no packaging/promotion.



---

## Engineering checkpoint source: docs/daw-acceptance-script.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# CHIPDIP owner-side DAW acceptance script (Windows)

**Status: not run.** No agent has run any of these tests. Only the owner, on a physical Windows x64 machine, can fill in the results below. Nothing in CI counts as DAW acceptance.

Scope: Windows MVP. Plugin formats: VST3 and CLAP. macOS, AUv2, signing and publishing are out of scope.

## 0. What you are testing

| Item | Value to record |
|---|---|
| Installer file | [Run 49003801657, ZIP 16629755929](https://github.com/godthefather1952/chipdip/actions/runs/49003801657/artifacts/16629755929), expires 19 December 2026 |
| Installer SHA-256 | `8f4f1c90264036e81a6582a6715db6005b9d6fd148407073d496c79920966d6c` |
| Source | `1edc275df489095f060da7c6a0c4164884d29b4b` includes W05 playback and W07 recovery. Layout v3 and feedback_delay are separate branches. |
| Windows version and build | |
| CPU / RAM / audio interface and driver (ASIO / WASAPI) | |
| DAW versions | FL Studio ____ · Ableton Live ____ · REAPER ____ |

The installer is unsigned. Windows SmartScreen will warn. Continue only on a test machine you control.

### Verify before installation

Run in PowerShell from the download directory. Keep the original ZIP name. Choose a fresh extraction folder if the target already exists. Stop on any mismatch. The same EXE filename was used in earlier builds.

```powershell
$ErrorActionPreference = 'Stop'
$zip = 'chipdip-windows-x64-development-49003801657.zip'
if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne 'a784427f90c71c8a0405283c187031b934cbd95c4da3db5dfcdc473069757980') { throw 'Wrong ZIP' }
$dir = 'chipdip-49003801657'
if (Test-Path -LiteralPath $dir) { throw 'Choose an empty new destination' }
Expand-Archive -LiteralPath $zip -DestinationPath $dir
$record = Get-Content -LiteralPath (Join-Path $dir 'build-evidence.json') -Raw | ConvertFrom-Json
if ($record.sourceCommit -ne '1edc275df489095f060da7c6a0c4164884d29b4b' -or $record.workflowCommit -ne '6219f1c6b3176abcdae1e70c8cc994a049469c1a') { throw 'Wrong source or workflow' }
$exe = Join-Path $dir 'CHIPDIP Setup 0.4.0-alpha.4.exe'
$hash = (Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash
if ($hash -ne '8f4f1c90264036e81a6582a6715db6005b9d6fd148407073d496c79920966d6c' -or $hash -ne $record.installerSha256 -or (Get-Item -LiteralPath $exe).Length -ne 122617035) { throw 'Wrong installer' }
Write-Output "Verified development installer $exe"
```

## 1. Prerequisites

1. Visual Studio Build Tools (Desktop development with C++), CMake 3.20 or newer, and Git. CHIPDIP compiles plugins with the local compiler.
2. Install CHIPDIP from the installer. Record the install path.
3. Make a fresh test folder, for example `C:\chipdip-daw-test\`. Put each export or build in a new subfolder; CHIPDIP refuses existing folders.

## 2. Build the test plugin

1. Launch CHIPDIP. Set project name `DAW Test Gain`. Leave the test tone at 440 Hz and -18 dBFS.
2. DSP chain: add **Gain (dB)** and set it to **-6 dB**. Add **Low-pass (Hz)** and set it to **20000 Hz** (effectively transparent).
3. UI Designer: **Create / reset layout**, then add one control bound to Gain and one bound to Low-pass. Save the project (record the file path).
4. Click **Render native test tone**. Record the measured gain shown (expected about -6 dB).
5. Build & Export, native build: build format **VST3**, plugin ID `com.chipdip.dawtest`, new folder `vst3-build`. Wait for success, then **Reveal artifact**. Record the `.vst3` path.
6. Repeat with build format **CLAP**, folder `clap-build`. Record the `.clap` path.
7. Copy the `.vst3` bundle to `C:\Program Files\Common Files\VST3\` and the `.clap` file to `C:\Program Files\Common Files\CLAP\` (admin rights needed).

## 3. Test fixture

Use a 10-second stereo 48 kHz WAV of a steady 1 kHz sine at -18 dBFS. Any DAW's tone generator works too. Record peak/RMS on the track meter before inserting the plugin.

### Desktop checks before loading the DAW

- Import the fixture. Play, switch A/B, pause, seek and resume. Confirm one playhead and listen for discontinuities. Save, reopen and confirm the project opens without a stale preview. Record the result and audio device.
- In a disposable test folder, save two revisions to the same test project and confirm both saves succeed. Close CHIPDIP. Keep a separate intact copy before deliberately truncating only the disposable primary file. Reopen it and confirm the chooser leaves the damaged file untouched before selection. Select the latest valid revision. CHIPDIP restores in place and quarantines the damaged bytes. Verify the recovered controls and record which revision was restored.

## 4. Checks (run in each DAW)

Format per DAW: FL Studio: VST3 and CLAP (CLAP needs FL Studio 2024 or newer). Ableton Live: VST3 only (enable "Use VST3 Plug-in System Folders" and rescan). REAPER: VST3 and CLAP.

| ID | Check | Steps | Pass when |
|---|---|---|---|
| D1 Load | Plugin is found and loads | Rescan plugins. Insert CHIPDIP `DAW Test Gain` on the fixture track | It shows in the plugin list under the expected name, loads without an error or crash, and the DAW does not block it |
| D2 UI | Editor opens and responds | Open the plugin window. Move each control with the mouse. Close and reopen the window | The window paints the designed layout, controls move, the DAW's parameter readout follows, and there are no blank or frozen windows |
| D3 Processing | Audio changes as designed | Play the fixture. Read the track meter with Gain at -6 dB, then set it to -12 dB | Output is about 6 dB below input, then about 12 dB below (±0.5 dB). No clicks, dropouts or noise |
| D4 Bypass | Bypass is clean | Toggle the DAW's bypass for the plugin while playing | Bypassed level equals the input level. No click or gap on toggle beyond normal DAW behaviour |
| D5 Automation | Host automation works both ways | Record or draw automation for Gain from 0 dB to -24 dB over 4 s. Play it back. Then move the plugin control while the DAW is in write/touch mode | Playback follows the curve on the meter and in the plugin UI. Moving the plugin control is recorded by the DAW |
| D6 Reopen | State is saved with the DAW project | Set Gain to -9 dB and Low-pass to 5000 Hz. Save the DAW project, close the DAW, reopen the project | Both values come back exactly, the UI shows them, and the sound matches before closing |
| D7 Offline | Works without a network | Disconnect the network (unplug or Airplane mode). Restart the DAW, load the project from D6 and play. Also bounce or render the track to a WAV | Loads and processes with no network prompts or errors. The rendered WAV shows the expected gain |
| D8 Multiple instances | Instances are independent | Insert a second instance on another track with different settings | Each instance keeps its own settings and audio. No crosstalk |
| D9 Sample rate | Works at 44.1, 48 and 96 kHz | Change the project/device rate and repeat D3 | Gain stays correct at each rate |

## 5. Results (owner fills in)

Write P (pass), F (fail) or N/A, plus a note for each F. Attach screenshots or meter readings where you can.

| ID | FL Studio VST3 | FL Studio CLAP | Ableton Live VST3 | REAPER VST3 | REAPER CLAP | Notes |
|---|---|---|---|---|---|---|
| D1 Load | | | | | | |
| D2 UI | | | | | | |
| D3 Processing | | | | | | |
| D4 Bypass | | | | | | |
| D5 Automation | | | | | | |
| D6 Reopen | | | | | | |
| D7 Offline | | | | | | |
| D8 Multiple instances | | | | | | |
| D9 Sample rate | | | | | | |

Tester: ________ Date: ________ Installer SHA-256: ________ sourceCommit: ________

## 6. If something fails

Record the DAW name and version, plugin format, check ID, exact steps, what you expected and what happened. Include the CHIPDIP build log (Build error log panel) and any DAW crash log. Do not edit the plugin binaries. Report to the integrator so it can be added to `docs/phase1-evidence-ledger.md`.



---

## Engineering checkpoint source: docs/dsp-catalog-matrix.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# DSP catalog traceability matrix (60 permanent IDs)

Workstream W03. Reconciled against consolidated alpha d795381 on 2026-12-13; held lane SHAs from amended W03 handoff (not accepted). Source rows: `docs/master-plan-v4/DSP_LIBRARY.md` and `briefs/60-catalog-mapping.md` on `track/briefs-v5` (03ecf86).
Baseline: `develop` ea02814 (46 registry kinds). Consolidated source: `track/creator-windows-consolidated-integration` @ d795381, 59 registry kinds. Formal per-ID verification remains open.
Registry count is not catalog completion. Rows count permanent IDs, never registry entries; supplementary kinds (tilt_eq, lowpass_24/highpass_24, resonant_* as variants, tape_saturation, sample_rate_reducer, auto_filter, harmonic_tremolo, stereo_tremolo, auto_pan, ambience, studio_* duplicates) never count toward the 60.

## Status key

- **V** verified: shared module gate met (documented algorithm, schema, finite/silence/reset, state, automation, 44.1/48/88.2/96/192 kHz oracle, latency/tail, quality fixture, performance budget) and preview-vs-export parity at 44.1/48/96 kHz on a CI-green integrated commit. **No ID meets this today.**
- **I** implemented on the integration branch with native oracle tests and mutants; full gate evidence still pending (missing one or more of: CATALOG contract, 88.2/192 kHz, performance budget, CI on the integrated SHA).
- **P** partial or prototype: fixed ratios/depths/times, missing a control named by the acceptance line, legacy prototype, or implemented only on a held (red) branch.
- **N** not implemented anywhere reachable.

Column "export parity": CLAP/VST3/standalone goldens with mutants via `tests/bc09-batch1-vectors.cjs` (AUv2 fixtures updated, runs deferred to macOS). "legacy" = frozen BC08 12-binary CLAP/VST3 goldens. "state only" = V4 state fixtures across formats without per-kind audio golden.

## Matrix

| ID | Name | Kind(s) | Owner | Branch / SHA | Params | Tests | Export parity | Status |
|---|---|---|---|---|---|---|---|---|
| DSP-001 | Compressor | compressor (legacy), studio_compressor | D02 | Held D02 @ 8e7bea9; knee | threshold, ratio, attack, release, makeup, mix; no knee | bc09_batch2_golden/defect_studio_compressor, v4 state | state only (V4) | P (held; independent review and integration outstanding) |
| DSP-002 | Limiter | limiter (legacy hard clip), lookahead_limiter | BC09-02 | develop ea02814 | ceiling, release, mix; fixed 1 ms lookahead | bc09_batch2_*_lookahead_limiter | state only (V4) | P (sample-peak, no true-peak) |
| DSP-003 | Gate | gate (legacy), studio_gate | D02 | Held D02 @ 8e7bea9; hold | threshold, attack, release, range, mix; fixed 3 dB hysteresis, no hold | bc09_batch2_*_studio_gate | state only (V4) | P (held; independent review and integration outstanding) |
| DSP-004 | Expander | downward_expander | BC09-02 | develop ea02814 | threshold, ratio, attack, release, range, mix | bc09_batch2_*_downward_expander | state only (V4) | I |
| DSP-005 | De-esser | de_esser | D02 | Held D02 @ 8e7bea9; split-band | threshold, frequency, range, attack, release, mix | bc09_batch2_*_de_esser | CLAP/VST3/standalone | P (held; independent review and integration outstanding) |
| DSP-006 | Multiband compressor | Held implementation (not in alpha) | D04 | Held D04 @ 0b7257c; multiband candidate; graph dependency | — | — | — | P (held; independent review and integration outstanding) |
| DSP-007 | Transient shaper | transient_shaper | A9 | merged d40e8eb (A9 ed59216) | attack dB, sustain dB (gain slot), mix | bc09_catalog_dynamics_golden/defect_transient_shaper (44.1–768 kHz) | CLAP/VST3/standalone + V4 state | I |
| DSP-008 | Upward compressor | upward_compressor | A9 | merged d40e8eb (A9 ed59216) | threshold, ratio, attack, release, range (0–24 dB), mix | bc09_catalog_dynamics_*_upward_compressor | CLAP/VST3/standalone + V4 state | I |
| DSP-009 | Ducker | Held implementation (not in alpha) | D04 | Held D04 @ 0b7257c; ducker candidate; graph dependency | — | — | — | P (held; independent review and integration outstanding) |
| DSP-010 | Parametric EQ | parametric_bell | BC09-01 | develop ea02814 | frequency, gain, Q, mix (single band) | bc09_batch1_*_parametric_bell, gain/Q defects | CLAP/VST3/standalone | P (one band) |
| DSP-011 | Graphic EQ | graphic_eq | A10 | integrated d795381; earlier held checkpoint superseded | 8 bands ±12 dB, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-012 | Low-pass | lowpass (legacy), resonant_lowpass, lowpass_24 | BC09-02 | develop ea02814 | cutoff, Q, mix | bc09_batch2_*_resonant_lowpass/lowpass_24 | CLAP/VST3/standalone | I |
| DSP-013 | High-pass | highpass (legacy), resonant_highpass, highpass_24 | BC09-02 | develop ea02814 | cutoff, Q, mix | bc09_batch2_*_resonant_highpass/highpass_24 | CLAP/VST3/standalone | I |
| DSP-014 | Band-pass | bandpass | BC09-01 | develop ea02814 | frequency, Q, mix | bc09_batch1_*_bandpass | CLAP/VST3/standalone | I |
| DSP-015 | Notch | notch | BC09-01 | develop ea02814 | frequency, Q, mix | bc09_batch1_*_notch | CLAP/VST3/standalone | I |
| DSP-016 | Low shelf | low_shelf | BC09-01 | develop ea02814 | frequency, gain, Q, mix | bc09_batch1_*_low_shelf | CLAP/VST3/standalone | I |
| DSP-017 | High shelf | high_shelf | BC09-01 | develop ea02814 | frequency, gain, Q, mix | bc09_batch1_*_high_shelf | CLAP/VST3/standalone | I |
| DSP-018 | Saturation | saturation (legacy) | BC08 | develop ea02814 | drive (value only) | native_dsp, legacy render golden | legacy | P (prototype) |
| DSP-019 | Soft clipping | soft_clipper | BC09-03 | develop ea02814 | ceiling dB, mix | bc09_batch3_*_soft_clipper | CLAP/VST3/standalone | I |
| DSP-020 | Hard clipping | hard_clipper | BC09-03 | develop ea02814 | ceiling dB, mix | bc09_batch3_*_hard_clipper | CLAP/VST3/standalone | I |
| DSP-021 | Overdrive | overdrive | BC09-03 | develop ea02814 | drive, mix; no tone, no oversampling | bc09_batch3_*_overdrive | CLAP/VST3/standalone | P (no tone, aliasing budget undefined) |
| DSP-022 | Waveshaper | waveshaper | BC09-03 | develop ea02814 | amount, mix; fixed curve family | bc09_batch3_*_waveshaper | CLAP/VST3/standalone | P (no custom curve) |
| DSP-023 | Bitcrusher | bitcrusher | BC09-03 | develop ea02814 | bit depth, mix (sample hold only in supplementary sample_rate_reducer) | bc09_batch3_*_bitcrusher | CLAP/VST3/standalone | P (no sample hold) |
| DSP-024 | Tube modeling | tube_saturation | BC09-03 | develop ea02814 | drive, mix; documented asymmetric curve | bc09_batch3_*_tube_saturation | CLAP/VST3/standalone | I |
| DSP-025 | Chorus | chorus (legacy) | BC08 | develop ea02814 | rate, mix; fixed depth | native_dsp, legacy golden | legacy | P (prototype) |
| DSP-026 | Flanger | flanger | BC09-04 | develop ea02814 | rate, mix; fixed depth, feedback 0.5 | bc09_batch4_*_flanger | CLAP/VST3/standalone | I |
| DSP-027 | Phaser | phaser | BC09-04 | develop ea02814 | rate, mix; 4 all-pass stages | bc09_batch4_*_phaser | CLAP/VST3/standalone | I |
| DSP-028 | Tremolo | tremolo (legacy) | BC08 | develop ea02814 | rate, mix; fixed depth | native_dsp, legacy golden | legacy | P (prototype) |
| DSP-029 | Vibrato | vibrato | BC09-04 | develop ea02814 | rate, mix; fixed deviation | bc09_batch4_*_vibrato | CLAP/VST3/standalone | P (deviation not a control) |
| DSP-030 | Ring modulation | ring_modulator | BC09-04 | develop ea02814 | carrier Hz, mix | bc09_batch4_*_ring_modulator | CLAP/VST3/standalone | I |
| DSP-031 | Rotary speaker | rotary_speaker | A11 | integrated d795381; earlier held checkpoint superseded | rate, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-032 | Delay | feedback_delay (legacy delay preserved) | BC08 / A11 | integrated d795381; earlier held checkpoint superseded | time ms, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-033 | Ping-pong delay | ping_pong_delay | A11 | integrated d795381; earlier held checkpoint superseded | time 10–1000 ms, feedback 0–.95, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-034 | Plate reverb | plate_reverb | A12 | merged (A12 2bf4ef9) | RT60 .2–6 s, damping, mix | bc09_catalog_reverb_golden/defect_plate_reverb (44.1–768 kHz) | CLAP/VST3/standalone + V3 state | I |
| DSP-035 | Room reverb | room_reverb | A12 | merged (A12 2bf4ef9) | RT60 .15–3 s, damping, mix; fixed geometry | bc09_catalog_reverb_*_room_reverb | CLAP/VST3/standalone + V3 state | I |
| DSP-036 | Hall reverb | hall_reverb | A12 | merged (A12 2bf4ef9) | RT60 .5–12 s, damping, mix | bc09_catalog_reverb_*_hall_reverb | CLAP/VST3/standalone + V3 state | I |
| DSP-037 | Convolution reverb | — (ambience is a comb prototype, supplementary) | D10 | Held D10 @ 34324a1; FFT convolution; performance failure | — | — | — | P (held; independent review and integration outstanding) |
| DSP-038 | Pitch correction | Held implementation (not in alpha) | D11 | Held D11 @ 64cef1d; pitch correction | — | — | — | P (held; independent review and integration outstanding) |
| DSP-039 | Pitch shifting | Held implementation (not in alpha) | D11 | Held D11 @ 64cef1d; pitch shifting | — | — | — | P (held; independent review and integration outstanding) |
| DSP-040 | Harmonizer | Held implementation (not in alpha) | D12 | Held D12 @ a0c5752; harmony | — | — | — | P (held; independent review and integration outstanding) |
| DSP-041 | Formant shifting | Held implementation (not in alpha) | D12 | Held D12 @ a0c5752; formant | — | — | — | P (held; independent review and integration outstanding) |
| DSP-042 | Vocal doubler | Held implementation (not in alpha) | D12 | Held D12 @ a0c5752; doubling | — | — | — | P (held; independent review and integration outstanding) |
| DSP-043 | Gain | gain (legacy) | BC08 | develop ea02814 | dB, mix | native_dsp, legacy golden | legacy | P (prototype) |
| DSP-044 | Pan | pan | A8 | integrated d795381; earlier held checkpoint superseded | position -1..1, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-045 | Stereo width | stereo_width | BC09-01 | develop ea02814 | width 0–2, mix | bc09_batch1_*_stereo_width | CLAP/VST3/standalone | I |
| DSP-046 | Mono conversion | mono | A8 | integrated d795381; earlier held checkpoint superseded | mode 0–2, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-047 | Polarity inversion | polarity_invert | A8 | integrated d795381; earlier held checkpoint superseded | mode 0–3, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-048 | Mixer | Held implementation (not in alpha) | D04 | Held D04 @ 0b7257c; mixer candidate; graph dependency | — | — | — | P (held; independent review and integration outstanding) |
| DSP-049 | Splitter | Held implementation (not in alpha) | D04 | Held D04 @ 0b7257c; splitter candidate; graph dependency | — | — | — | P (held; independent review and integration outstanding) |
| DSP-050 | Crossover | Held implementation (not in alpha) | D04 | Held D04 @ 0b7257c; crossover candidate; graph dependency | — | — | — | P (held; independent review and integration outstanding) |
| DSP-051 | Mid-side processing | mid_side | A8 | integrated d795381; earlier held checkpoint superseded | mid dB, side dB, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-052 | DC blocker | dc_blocker | BC09-01 | develop ea02814 | cutoff 5–100 Hz, mix | bc09_batch1_*_dc_blocker | CLAP/VST3/standalone | I |
| DSP-053 | Oscillator | Held implementation (not in alpha) | D13 | Held D13 @ d9e3f92; oscillator | — | — | — | P (held; independent review and integration outstanding) |
| DSP-054 | Sampler | Held implementation (not in alpha) | D13 | Held D13 @ d9e3f92; sampler | — | — | — | P (held; independent review and integration outstanding) |
| DSP-055 | Envelope generator | Held implementation (not in alpha) | D13 | Held D13 @ d9e3f92; ADSR | — | — | — | P (held; independent review and integration outstanding) |
| DSP-056 | LFO | Held implementation (not in alpha) | D13 | Held D13 @ d9e3f92; LFO | — | — | — | P (held; independent review and integration outstanding) |
| DSP-057 | Noise generator | Held implementation (not in alpha) | D13 | Held D13 @ d9e3f92; noise | — | — | — | P (held; independent review and integration outstanding) |
| DSP-058 | Wavetable oscillator | Held implementation (not in alpha) | D13 | Held D13 @ d9e3f92; wavetable | — | — | — | P (held; independent review and integration outstanding) |
| DSP-059 | MIDI processor | Held implementation (not in alpha) | D14 | Held D14 @ 62853e9; MIDI | — | — | — | P (held; independent review and integration outstanding) |
| DSP-060 | Voice manager | Held implementation (not in alpha) | D14 | Held D14 @ 62853e9; voice manager | — | — | — | P (held; independent review and integration outstanding) |

## Totals (by permanent ID, integration branch head)

| Status | Count | IDs |
|---|---:|---|
| V | 0 | none |
| I | 21 | 004, 005, 007, 008, 012, 013, 014, 015, 016, 017, 019, 020, 024, 026, 027, 030, 034, 035, 036, 045, 052 |
| P | 20 | 001, 002, 003, 010, 011, 018, 021, 022, 023, 025, 028, 029, 031, 032, 033, 043, 044, 046, 047, 051 |
| N | 19 | 006, 009, 037, 038, 039, 040, 041, 042, 048, 049, 050, 053, 054, 055, 056, 057, 058, 059, 060 |
| Total | 60 | |

Of the 20 P rows, 7 are P only because their implementation sits on a held branch (A8: 044, 046, 047, 051; A10: 011; A11: 031, 033). Once those branches are green and merged they become I candidates.

Differences from the `briefs/60-catalog-mapping.md` baseline (10 P / 50 N): that table marked rows N even where develop ea02814 already had a registry kind with native oracle and export goldens (for example 014–017, 019, 020, 045, 052). This matrix grades those I. None is V, because no kind has the full shared-module-gate evidence: 88.2/192 kHz, a performance budget and a CATALOG contract for the BC09 batches, plus CI on an integrated SHA.

## Held branches (not merged)

| Lane | Head | Reason held |
|---|---|---|
| A8 | 5fb18ab | `desktop-qa` designer job fails on Windows in A8's own new DSP-051 designer check: the click on the stage remove button times out because `aside.library` intercepts it. Linux passes. The branch is also based on 4a68ac3, not ea02814. |
| A10 | 2832a66 | `ci` npm test and `vst3-export` golden-native are red on Linux and Windows. The `bc09_*_a10eqgood/mutant` vectors fail with `invalid vector header`, and `bc09_block_chain` aborts. This needs A10 work. |
| A11 | ed98ae7 | `ci` npm test is red: `bc09-registry.test.cjs` expects 22 parameter IDs and gets 23. A11 adds a `feedback` parameter to the legacy `delay` kind, which changes the exported parameter set of existing legacy projects. This needs an owner and A11 decision on state compatibility, not an integrator edit. |



---

## Engineering checkpoint source: docs/phase1-evidence-ledger.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# Phase 1 evidence ledger (W08)

Branch: `track/phase1-windows-integration`. Base: `develop` `ea02814` (v0.4.0-alpha.4).
Scope: **Windows MVP release candidate** (Linux CI as the second platform). macOS is deferred: the AUv2 job is skipped by design and no macOS runs were made. This is not the full V4 MVP.
Promotion to `develop` or `main` needs owner approval. Nothing here has been promoted.

## Windows candidate · 12 December 2026

[Installer ZIP](https://github.com/godthefather1952/chipdip/actions/runs/49003801657/artifacts/16629755929) · [Build log](https://github.com/godthefather1952/chipdip/actions/runs/49003801657/job/150726497266) · [Manual acceptance](daw-acceptance-script.md)

- Workflow commit `6219f1c6b3176abcdae1e70c8cc994a049469c1a` pins source `1edc275df489095f060da7c6a0c4164884d29b4b`. The only differences are the workflow pin and R4.03 approval notes.
- Includes production distribution, A1, A2, A3, A6, W05 `b081d23` and W07 `d9c6de2`. This supersedes the original source-pin blocker below.
- GitHub ZIP 16629755929 · 122,622,632 bytes · expires 19 December 2026 · SHA-256 `a784427f90c71c8a0405283c187031b934cbd95c4da3db5dfcdc473069757980`.
- Unsigned Windows x64 `CHIPDIP Setup 0.4.0-alpha.4.exe` · 122,617,035 bytes · build log SHA-256 `8f4f1c90264036e81a6582a6715db6005b9d6fd148407073d496c79920966d6c`. The runner compared the staged copy with its original. Verify downloaded bytes using the guide.
- 20 successful workflows, 53 passed jobs, one deferred AUv2 job. Windows and Ubuntu designer logs confirm shared playback position, seek/pause, invalid WAV rejection, save/reopen and damaged-project recovery. The dedicated A3 jobs ran on both platforms. The separate Node wrapper gap below remains.
- Local production tests passed 7/7, including a relocated Linux standalone measured at −6 dB. Windows installation, listening and actual DAW acceptance remain open. No release approval.

## Interrupted feature branches outside this installer

- W01 `track/w01-designer-canva` at `ada6b74ee450fc9f2638a8f1684e4a84db3f7dff` passed 12 workflows and 33 jobs. Windows and Ubuntu Electron logs confirm resize, hide/lock and v3 save/export/reopen. Local designer and layout suites passed 16/16. Scope filters skipped worker, probe and VST3 Windows editor host. The host filter omits the changed VST3 generator. Require full Windows host coverage before accepting a combined candidate. AUv2 deferred.
- W03 `track/w03-a11-feedback-delay` at `f2d6326f2833460ed678f75014263b63716bbe20` passed 12 workflows and 38 jobs with AUv2 deferred. Local delay and V2 export checks passed 2/2, including legacy parameter identities. The new kind retains variable feedback separately from legacy delay.
- Trial merges found conflicts with the Windows candidate in desktop HTML, CSS and designer QA for W01, and desktop main for W03. Preserve W05 and W07 interactions when resolving these in a future consolidation. No feature branch was promoted.

## Exact push runs

### Windows integration

| Workflow | Passed jobs | Skipped jobs |
|---|---:|---|
| [CHIPDIP CLAP Linux editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49003801655) | 2 | — |
| [CHIPDIP Windows development installer](https://github.com/godthefather1952/chipdip/actions/runs/49003801657) | 1 | — |
| [CHIPDIP integrated CLAP compilation](https://github.com/godthefather1952/chipdip/actions/runs/49003801669) | 3 | — |
| [CHIPDIP integrated standalone and AUv2 compilation](https://github.com/godthefather1952/chipdip/actions/runs/49003801675) | 3 | auv2 |
| [CHIPDIP A3 offline exported plugins](https://github.com/godthefather1952/chipdip/actions/runs/49003801681) | 2 | — |
| [CHIPDIP SDK integrity](https://github.com/godthefather1952/chipdip/actions/runs/49003801682) | 2 | — |
| [CHIPDIP controlled build worker](https://github.com/godthefather1952/chipdip/actions/runs/49003801689) | 3 | — |
| [CHIPDIP AI live smoke](https://github.com/godthefather1952/chipdip/actions/runs/49003801691) | 2 | — |
| [CHIPDIP VST3 Windows editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49003801696) | 2 | — |
| [Verify vendored miniaudio](https://github.com/godthefather1952/chipdip/actions/runs/49003801703) | 1 | — |
| [CHIPDIP integrated VST3 compilation](https://github.com/godthefather1952/chipdip/actions/runs/49003801713) | 3 | — |
| [CHIPDIP CLAP Windows editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49003801717) | 2 | — |
| [CHIPDIP standalone export](https://github.com/godthefather1952/chipdip/actions/runs/49003801719) | 2 | — |
| [CHIPDIP packaged resource inventory](https://github.com/godthefather1952/chipdip/actions/runs/49003801735) | 2 | — |
| [CHIPDIP VST3 export](https://github.com/godthefather1952/chipdip/actions/runs/49003801749) | 11 | — |
| [CHIPDIP CLAP GUI gesture queue](https://github.com/godthefather1952/chipdip/actions/runs/49003801757) | 1 | — |
| [CHIPDIP npm security audit](https://github.com/godthefather1952/chipdip/actions/runs/49003801758) | 1 | — |
| [CHIPDIP toolchain detection](https://github.com/godthefather1952/chipdip/actions/runs/49003801769) | 3 | — |
| [CHIPDIP Virtual QA Lab](https://github.com/godthefather1952/chipdip/actions/runs/49003801773) | 4 | — |
| [CHIPDIP CI](https://github.com/godthefather1952/chipdip/actions/runs/49003801781) | 3 | — |

### Designer

| Workflow | Passed jobs | Skipped jobs |
|---|---:|---|
| [CHIPDIP integrated CLAP compilation](https://github.com/godthefather1952/chipdip/actions/runs/49004589310) | 3 | — |
| [CHIPDIP integrated VST3 compilation](https://github.com/godthefather1952/chipdip/actions/runs/49004589331) | 3 | — |
| [CHIPDIP CLAP Linux editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49004589349) | 2 | — |
| [CHIPDIP VST3 export](https://github.com/godthefather1952/chipdip/actions/runs/49004589358) | 11 | — |
| [CHIPDIP Virtual QA Lab](https://github.com/godthefather1952/chipdip/actions/runs/49004589363) | 2 | — |
| [CHIPDIP toolchain detection](https://github.com/godthefather1952/chipdip/actions/runs/49004589364) | 1 | probe |
| [CHIPDIP controlled build worker](https://github.com/godthefather1952/chipdip/actions/runs/49004589374) | 1 | worker |
| [CHIPDIP VST3 Windows editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49004589375) | 1 | windows-editor-host |
| [CHIPDIP CLAP GUI gesture queue](https://github.com/godthefather1952/chipdip/actions/runs/49004589379) | 1 | — |
| [CHIPDIP CI](https://github.com/godthefather1952/chipdip/actions/runs/49004589396) | 3 | — |
| [CHIPDIP CLAP Windows editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49004589402) | 2 | — |
| [CHIPDIP integrated standalone and AUv2 compilation](https://github.com/godthefather1952/chipdip/actions/runs/49004589445) | 3 | auv2 |

### Feedback delay

| Workflow | Passed jobs | Skipped jobs |
|---|---:|---|
| [CHIPDIP CI](https://github.com/godthefather1952/chipdip/actions/runs/49003904988) | 3 | — |
| [CHIPDIP VST3 Windows editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49003905005) | 2 | — |
| [CHIPDIP Virtual QA Lab](https://github.com/godthefather1952/chipdip/actions/runs/49003905007) | 2 | — |
| [CHIPDIP CLAP Linux editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49003905008) | 2 | — |
| [CHIPDIP controlled build worker](https://github.com/godthefather1952/chipdip/actions/runs/49003905010) | 3 | — |
| [CHIPDIP integrated VST3 compilation](https://github.com/godthefather1952/chipdip/actions/runs/49003905030) | 3 | — |
| [CHIPDIP integrated CLAP compilation](https://github.com/godthefather1952/chipdip/actions/runs/49003905032) | 3 | — |
| [CHIPDIP toolchain detection](https://github.com/godthefather1952/chipdip/actions/runs/49003905034) | 3 | — |
| [CHIPDIP CLAP GUI gesture queue](https://github.com/godthefather1952/chipdip/actions/runs/49003905042) | 1 | — |
| [CHIPDIP integrated standalone and AUv2 compilation](https://github.com/godthefather1952/chipdip/actions/runs/49003905066) | 3 | auv2 |
| [CHIPDIP CLAP Windows editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49003905149) | 2 | — |
| [CHIPDIP VST3 export](https://github.com/godthefather1952/chipdip/actions/runs/49003905158) | 11 | — |

## Historical baseline before W05, W07 and the pin update

The following results and blockers describe the previous build only.

Earlier merged SHA: `db8f132` (merges of production-distribution `cf8c469`, A1 `0afb89d`, A2 `7002cc9`, A3 `d520db7`, A6 `8d43b4f`, plus the installer trigger line).
Run list: https://github.com/godthefather1952/chipdip/actions?query=branch%3Atrack%2Fphase1-windows-integration

| Gate | SHA | Jobs | Evidence | Result | Next |
|---|---|---|---|---|---|
| Distribution (R4.01-R4.03 merge) | `28e839d` | 18 workflows on the merge-only SHA: 16 passed, 2 cancelled by the next push (superseded) | https://github.com/godthefather1952/chipdip/actions/runs/48945599044 | Passed. CLAP Linux editor failed once because `packages.microsoft.com` returned 403 during `apt-get update` (runner mirror, not code). Rerun attempt 2 passed: https://github.com/godthefather1952/chipdip/actions/runs/48945599041 | None |
| A1 OpenCode intent repair | `db8f132` (branch `0afb89d`) | CI `test` on Windows and Linux; AI live smoke | https://github.com/godthefather1952/chipdip/actions/runs/48946714391, https://github.com/godthefather1952/chipdip/actions/runs/48946714274 | Passed. `tests/ai-intent-repair.test.cjs` runs in `npm test` | None |
| A2 AI-to-desktop E2E | `db8f132` (branch `7002cc9`) | Virtual QA Lab `ai-desktop-e2e` on windows-latest and ubuntu-24.04; actionlint | https://github.com/godthefather1952/chipdip/actions/runs/48946714282 | Passed on both platforms: live local Ollama generation, two-stage chain, measured -6 dB net gain, save | None |
| A3 offline exported plugins | `db8f132` (branch `d520db7`) | `offline-export` on windows-latest and ubuntu-24.04 | https://github.com/godthefather1952/chipdip/actions/runs/48946714369 | Passed: 47/47 on each platform | A3 handoff: the `npm test` wrapper `tests/offline-plugin.test.cjs` is always skipped (see Known gaps) |
| A6 synchronized A/B | `db8f132` (branch `8d43b4f`) | Virtual QA Lab `designer` on windows-latest and ubuntu-24.04 | https://github.com/godthefather1952/chipdip/actions/runs/48946714282 (branch-only run: https://github.com/godthefather1952/chipdip/actions/runs/48930817953) | Passed: real imported PCM, RMS match, rendered crossfade continuity, play/switch/stop. Close/relaunch/reopen of a persisted layout passes | W05 closes the rest of A6 (shared playhead, seek/pause, latency alignment, guards) |
| Project recovery | n/a | none yet | n/a | Not covered. Only save, relaunch and reopen exist. There is no corrupt or interrupted save test | W07 (`track/w07-recovery`). Not merged until the coordinator approves |
| Regression (`npm test` + ctest) | `db8f132` | CI `test` on windows-latest and ubuntu-latest; local Linux | https://github.com/godthefather1952/chipdip/actions/runs/48946714391 | Passed. Linux: 97 passed, 1 skipped (A3 wrapper), ctest 160/160 and 152/152. Windows: 95 passed, 3 skipped (2 Windows-only skips that already exist on develop: metadata symlinks, signal termination; plus the A3 wrapper). Local Linux on the same tree: 97 passed, 1 skipped, ctest 160/160 | Fix the A3 wrapper skip |
| Native export and compilation | `db8f132` | VST3 export, standalone export, integrated CLAP/VST3/standalone compilation, CLAP and VST3 Windows editor interaction, CLAP Linux editor, CLAP GUI gesture queue, build worker, toolchain, SDK integrity, packaged resources, npm audit, miniaudio | Runs 48946714301, 48946714387, 48946714291, 48946714295, 48946714436, 48946714419, 48946714390, 48946714628, 48946714422, 48946714303, 48946714392, 48946714293, 48946714312, 48946714336, 48946714420 (each at `https://github.com/godthefather1952/chipdip/actions/runs/<id>`) | Passed. The `auv2` job is skipped: it is macOS only and deferred | None for Windows MVP |
| Windows installer | workflow `db8f132`, **app source `ea02814`** | CHIPDIP Windows development installer | https://github.com/godthefather1952/chipdip/actions/runs/48946714287, artifact `chipdip-windows-x64-development-48946714287` (id 16605351418, expires 2026-12-19) | Built. `CHIPDIP Setup 0.4.0-alpha.4.exe`, 122,607,100 bytes, SHA-256 `2686edee409ba22d068456ea6f84d77cafa7a7468e931eef401f53234ec96a1a`, NotSigned, x64 PE. Not published | **Blocker:** R4.03 pins the source to `ea02814`, so this EXE does **not** contain A1, A2, A3 or A6. To build from the merged SHA, `CHIPDIP_SOURCE_SHA` and the checkout `ref` must move to it. R4.03 needs reviewed owner authorization for that |
| DAW acceptance (FL Studio, Ableton Live, REAPER) | n/a | owner-side, manual | `docs/daw-acceptance-script.md` | **Not run.** No DAW test has been run by any agent | Owner runs the script on Windows and fills in the results table |

## Earlier test coverage notes

- `tests/offline-plugin.test.cjs` (A3) sets `{ skip: !nativeBuilt }` when it defines the test. That is before its `before()` hook sets `nativeBuilt`, so the real test is always skipped. It also looks for `build/native/bin/chipdip-clap-worker`, which the native build does not produce. The real offline acceptance is in `offline-plugin.yml` and passes. The wrapper should be fixed or removed by A3, the file's owner. It was not changed here.
- A1's commit `0afb89d` adds a `test:offline` script that calls A3's `qa/offline-test/verify-offline.cjs`. On this branch both are present, so the script resolves.



---

## Engineering checkpoint source: native/host-tests/README.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# Trusted CLAP integration tests

The CLAP headers are obtained from https://github.com/free-audio/clap at commit `195b42a004144fab0b3cf95e9c067187d15365b7` (1.2.10, MIT). These tests are not packaged or exposed to users. No arbitrary plugin path is accepted. The reference gain implements a genuine CLAP entry, audio ports, parameter extension, lifecycle and processing. The supervisor validates measured output independently of the fixture. This is not a VST3 or AU implementation or a security sandbox. Production compatibility and host security require separate acceptance tests.

Profile mode: worker 48000 256 -6 profile. It runs the shared coherent probe protocol through actual CLAP output, with reset between probes. Verify known gain, phase, THD, level response and repeatability via CTest. Only the repository fixture is loadable; profiles are not persisted or exposed in the desktop app.

Alpha 4: successful fixture requests use the shared supervisor and strict measurement validator; `node --test tests/worker-supervisor.test.cjs` checks typed failure paths and recovery with controlled child processes. The supervisor is synchronous and test-only, not a sandbox. Do not expose its executable argument to users.



---

## Engineering checkpoint source: packages/build-engine/BC07.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# BC-07 SDK integrity acceptance
- Generate a trusted SHA-256 content manifest from the exact pinned SDK and recursive gitlink revisions, independently of mutable local Git metadata.
- Verify every SDK source file and reject extra files, symlinks escaping the root, and mismatched hashes immediately before compilation.
- Test modified tracked content, altered Git index/config, submodule mismatch and extra files. Fail closed.
- Address verification-to-use races with a private verified snapshot and OS-enforced isolation; do not claim process containment is a sandbox.



---

## Engineering checkpoint source: packages/build-engine/BC08-01.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# BC08-01 — packaged runtime dependency audit

Audited baseline: e574f3375ebaf22ab80d6084f0aa89e0e29f9662 (comment-only successor to BC-07). Documentation only; no feature freeze exception for runtime changes.

## Findings

| Source | Current behavior | Packaging gap |
| --- | --- | --- |
| apps/desktop/main.cjs:16,113 | app.isPackaged selects process.resourcesPath/native, otherwise build/native/bin | Existing correct precedent, duplicated logic |
| packages/build-engine/supervisor.cjs:17–18 | Windows chipdip-job.exe resolved relative to checkout build/native/bin | Packaged subprocess launch fails; never fall back to uncontained spawn |
| packages/build-engine/sdk-lock.cjs:7–11 | chipdip-sdk-lock executable resolved relative to checkout on every OS | Packaged SDK locking fails; never bypass lock |
| native/CMakeLists.txt | Native executables emitted into build/native/bin; Windows job helper conditional | Helpers should be staged as real executable files, validated per platform/architecture |
| package.json build.extraResources | Copies build/native/bin to native | Broad copy includes test executables; actual artifact contents not yet verified |
| packages/export-engine/clap.cjs:37–39 | Copies fixed sources from repository-relative root | Missing native_ui_x11.hpp, native_ui_win32.hpp, native_ui_cocoa.hpp, clap_edit_queue.hpp in files allowlist |
| packages/export-engine/vst3.cjs:24 | Copies plugin.cpp, dsp.hpp, ui_model.hpp, StandaloneCMake.txt | Direct inputs listed; transitive resources and notices still need verification |
| packages/export-engine/auv2.cjs:25 | Copies native/export/auv2/Bundle.cmake | Missing from files allowlist |
| packages/export-engine/standalone.cjs:9 | Copies fixed C++ and GUI headers plus miniaudio.h | Missing standalone_main.cpp, standalone_audio.hpp, standalone_device.hpp, standalone_session.hpp, standalone_window_x11.hpp, standalone_window_win32.hpp, standalone_window_cocoa.mm, native_ui_{x11,win32,cocoa}.hpp and native/vendor/miniaudio/miniaudio.h |
| packages/build-engine/{vst3-sdk,audio-unit-sdk}.cjs | Load canonical trusted-sdk/{vst3,audio-unit}.json with require; verify pinned revision/content | packages/**/* covers these inputs nominally; actual packed inclusion and fail-closed behavior must be tested |
| packages/build-engine/{clap,vst3,native-formats}.cjs | Copy generated manifests and SDK notices from source/build artifacts | Verify notice provenance and inclusion; CLAP pinned fetch remains external |
| packages/build-engine/toolchain.cjs | Searches absolute PATH entries; probes CMake and compiler; uses OS-specific toolchain | CMake, compiler, Git and platform SDK remain documented external prerequisites, not bundled developer checkout dependencies |

## BC08-02 design

Use one internal resource resolver, with explicit packaged/development mode selected by trusted Electron main process (app.isPackaged). Plain Node CLI/tests default to repository mode only outside packaged Electron. No renderer-controlled paths, environment override, cwd-based discovery, or packaged-to-checkout fallback. Native helpers must be outside ASAR at resources/native; use a closed allowlist and platform-specific suffix, verify regular file, executable permission where applicable, and containment after realpath. Keep SDK manifests in trusted application code resources (or explicitly staged verified resources), with pinned revision/content checks retained. Templates should be a fixed inventory, with package-time SHA-256 manifest and fail-closed checks before copying/compilation; do not treat an unsigned manifest as protection against wholesale package tampering. Keep Node source-only generators usable in checkout. Avoid changing signing, distribution or main.

Wire supervisor and SDK lock first, preserving structured failures, cancellation, lock loss and no uncontained Windows spawn. Test both modes, changed cwd, spaces, absent resources, invalid names, escaped symlinks and no fallback. Subsequent steps stage only needed trusted sources/notices and test their presence and hashes in real packaged artifacts. Test actual desktop process launched outside checkout, real compile and cancel across Windows/macOS/Linux, including process-tree termination and SDK lock release. Negative tests must demonstrate compilation does not begin when trusted resources are missing or invalid.

## Scope and evidence limits

Static audit of named runtime entry points and package configuration, not a full transitive source inventory or packaged execution. No packaged builds have been run for this audit. Verify notice file names, SDK manifests, all transitive inputs and archive contents in follow-up. No arbitrary code or external plugin execution; process containment is not OS-level isolation. Private SDK snapshots, isolation and high-DPI remain deferred. BC08-01 documentation is not acceptance of BC-08.



---

## Engineering checkpoint source: packages/build-engine/BC08.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# BC-08 packaging acceptance
- Resolve the Windows Job Object helper from the packaged native resources directory, not the development build tree; verify the executable is shipped and fail closed if absent.
- Verify packaged trusted export templates and SDK notices, including CLAP GUI headers and standalone/AUv2 sources.
- Run real packaged build and cancellation acceptance on all supported platforms before distribution.
- Process containment is not OS filesystem/network isolation. No arbitrary source or external plugin execution.

## BC08-04 trust boundary
Generate the resource SHA-256 inventory before packing and store it inside app.asar. After packing, independently compare archive bytes and physical helpers with the build inputs and verify the embedded manifest. Do not ship a loose manifest. This prevents swapping a loose helper and loose manifest together, but does not authenticate a replacement ASAR or prevent concurrent modification between verification and use. Once signing is in scope, evaluate Electron EnableEmbeddedAsarIntegrityValidation and OnlyLoadAppFromAsar fuses on supported platforms, verify signed archive metadata and negative tamper tests. Do not modify signing or fuses in BC-08. Native helper hashes must reflect the final shipped bytes when signing is introduced. Development CLI remains outside packaged checks.


### CHIPDIP modification of Steinberg AU wrapper (VST3 SDK 3.8.0)
- Upstream file: `public.sdk/source/vst/auwrapper/auwrapper.mm`, SDK 9fad9770f2ae8542ab1a548a68c1ad1ac690abe0, public.sdk a3911a4615dabbfdfd9d181ee26b05c70c289a95.
- Modification: CHIPDIP's trusted `native/export/auv2/Bundle.cmake` generates a build-directory-only `chipdip-auwrapper.mm` with one fixed change: propagate IComponent::setState rejection as kAudioUnitErr_InvalidPropertyValue before controller/bypass synchronization. No modification of the pinned checkout.
- Original SHA-256: `5da841fd9447a793c2eb311135a1364449931fb3caaf0bd71377e39a0aae6fa9`. Corrected output SHA-256: `385869b6e116ee5a664cec03932d803b5888aab687dcd1f2d046806a2bd3a1c0`. Both must match; the written file is checked as well.
- Steinberg Media Technologies GmbH copyright (2025); pinned SDK is MIT licensed. Preserve the upstream copyright and full MIT permission/warranty notice (VST3-SDK-LICENSE.txt) with redistribution of the modified source or substantial portions/binaries. This is a CHIPDIP modification, not endorsed by Steinberg.



---

## Engineering checkpoint source: packages/build-engine/notices/THIRD_PARTY_NOTICES.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# Native export third-party notices

Pinned upstream license files (verbatim):

- free-audio/clap at 195b42a004144fab0b3cf95e9c067187d15365b7: CLAP-LICENSE.txt
- steinbergmedia/vst3sdk at 9fad9770f2ae8542ab1a548a68c1ad1ac690abe0: VST3-SDK-LICENSE.txt
- apple/AudioUnitSDK at bd98b31feff57a15989fcfab4cd86dc63382b1ac: AudioUnitSDK-LICENSE.txt

Miniaudio v0.11.23 (2025-09-11), David Reid: the complete vendored native/vendor/miniaudio/miniaudio.h contains both the Public Domain (Unlicense) and MIT No Attribution (MIT-0) license alternatives at its end. Preserve the complete header.

These notices do not replace notices required by any subsequently acquired SDK or its dependencies. Existing export-time SDK notice copying remains in force.


### CHIPDIP modification of Steinberg AU wrapper (VST3 SDK 3.8.0)
- Upstream file: `public.sdk/source/vst/auwrapper/auwrapper.mm`, SDK 9fad9770f2ae8542ab1a548a68c1ad1ac690abe0, public.sdk a3911a4615dabbfdfd9d181ee26b05c70c289a95.
- Modification: CHIPDIP's trusted `native/export/auv2/Bundle.cmake` generates a build-directory-only `chipdip-auwrapper.mm` with one fixed change: propagate IComponent::setState rejection as kAudioUnitErr_InvalidPropertyValue before controller/bypass synchronization. No modification of the pinned checkout.
- Original SHA-256: `5da841fd9447a793c2eb311135a1364449931fb3caaf0bd71377e39a0aae6fa9`. Corrected output SHA-256: `385869b6e116ee5a664cec03932d803b5888aab687dcd1f2d046806a2bd3a1c0`. Both must match; the written file is checked as well.
- Steinberg Media Technologies GmbH copyright (2025); pinned SDK is MIT licensed. Preserve the upstream copyright and full MIT permission/warranty notice (VST3-SDK-LICENSE.txt) with redistribution of the modified source or substantial portions/binaries. This is a CHIPDIP modification, not endorsed by Steinberg.



---

## Engineering checkpoint source: packages/plugin-intelligence/I1-01-REFERENCE-POLICY.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# I1.01 — Fail-closed reference authorization data contract

Base ea028141e93bc029cce458f35bc4dababdf4f3f0; planning 03ecf86eccf4490524ab7e9d8bd182dd22c40a85, INTELLIGENCE_LAB.md and SECURITY.md. Scope SEC-005 P -> P (data contract only), HOST-005 B -> B, SEC-009 B -> B, QA-007 P -> P. Existing intake/registry and trusted fixture supervisor remain unchanged. No user binaries or new IPC.

Schema v1 exact fields: UUID v4, subject SHA-256 + digest kind + format/platform, user-attested provenance, local measurement scope, UTC consent/expiry/revocation, exact private-only rights. Conservative maximum retention interval 365 days is a proposed policy default, not retention enforcement. Opaque state, redistribution, upload, training and IR derivation denied in this slice. Match all subject fields, reject expired/future/revoked/invalid records. recordEligible means structurally eligible only; does not attest consent or ownership. All external execution attempts denied unconditionally. No dynamic approval flag. Tests use synthetic records and no actual plugin paths.

The digest is a claim, not independently verified bytes. No persistent consent store, private storage ACL/deletion, trusted clock, consent UI, verified bundle manifest or runtime wiring yet. No actual sandbox, async worker or resource enforcement. Platform names tested as data only. Before any user binary execution require V5 approval and exact per-OS hostile owned-fixture evidence for file/network/child/CPU/memory/crash containment. A5 owns macOS manual runs. Extend existing trusted host, do not duplicate it. No V claims.



---

## Engineering checkpoint source: packages/plugin-intelligence/I2-01-OWNED-IMPULSE-PROFILE.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# I2.01 — Owned impulse capture analysis

Base ea028141e93bc029cce458f35bc4dababdf4f3f0; planning 03ecf86eccf4490524ab7e9d8bd182dd22c40a85, INTELLIGENCE_LAB.md and REQUIREMENTS.md. Scope ANALYSIS-001/002/005/006 partial; no HOST-005/SEC-009 progress. Approved review archive SHA256 1e233516ad5d456da6e78e3910d9dd30c64513e93695fd38a2d88f787a63d075. Source and test files byte-identical to approved local candidate. No runtime wiring, no DSP replacement, no loader or third-party execution.

Version 1 protocol: 8192 frames, 0.25 impulse peak, three repeats, mono/stereo, 44100–768000 Hz (seven specified rates), block size 16–1024 declared, probes 100/500/1000/3000/8000 Hz. Capture storage max 786432 bytes, finite samples +/-16. DFT and time-weighted DFT calculate complex response and group delay. Threshold arrival and finite window tail activity; descriptive repeat variation, SHA256 raw Float64LE capture digest. Source metadata is caller supplied, not authenticated. No raw capture persistence, native acquisition, actual reset/warm-up/block scheduling, host latency, confidence intervals or nonlinear/time-varying claims.

Local Linux Node 22.16.0 rerun six tests passed. 42 synthetic gain/delay configurations and seven analytic filter configurations; tolerance 1e-9, max gain error 8.881784197001252e-16 dB, phase 5.635851198624178e-15 rad, delay 7.105427357601002e-15 frames, filter magnitude 1.6764367671839864e-14. Wrong gain/delay/cutoff fixtures rejected, not native production mutants. Fixture source revision field denotes base, not candidate commit. Exact CI and actual trusted-host capture adapter still required. No V claims.



---

## Engineering checkpoint source: packages/project-engine/BC09-00-integration.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# BC09-00 consolidated acceptance candidate

Parents (exact checkpoints):
- CI cleanup: b32a9c547b0754fcccc18022aba348689c46cf1e
- V2 scratch: 5c29c77d2df0e40cae057b2e195786715ae63da5
- Standalone golden: cd06408eb08382bba7d1ab56dbf9b86d1c349bbf
- CLAP correction: 8cae007dfda375b18936e337af0085852085c9ca

VST3 836b5bd and AUv2 a657ce2 are ancestors of V2 scratch. Merge preserves shared scope checks, pinned actionlint, standalone golden + state steps, native evidence, VST3 and AUv2 golden jobs, and the isolated CLAP oracle. No production code changes made in this merge. All branches retained. No acceptance claimed until full matrix is green on the exact commit, all required jobs run, and CI cleanup first advances develop. Known pending scratch acceptance and limitations in BC09-native.md remain open.



---

## Engineering checkpoint source: packages/project-engine/BC09-01.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# BC09-01 scratch (batch 1)

Parent: 5a10106551acef50637d71a6857df994c005f6db. Do not merge before BC09-00 exact-commit acceptance. Trusted repository DSP and exporter templates only. The library registry now contains 20 kinds; a single project remains limited to 16 stages. V1 schema and legacy parameter IDs remain frozen.

Three utilities: DC blocker (5–100 Hz), stereo width (0–2; mono identity), stereo balance (-1 to +1; mono identity). Six EQ stages: first-order low/high shelves (+6 dB fixed), second-order bell (+6 dB fixed), notch, bandpass and allpass (Q fixed to 1/sqrt(2)). Frequency and wet mix are exposed; independent EQ gain and Q controls are not implemented yet. Bell is a limited parametric section, not a fully adjustable EQ. Tilt and resonant LP are deferred to batch 2. All new stages use fixed C++ templates, no arbitrary source.

Independent analytical golden checks compare output to prewarped analog transfer functions or stereo matrices, at 44.1/48/96/384 kHz, two parameter settings, mono/stereo, dry/25%/wet and irregular block sizes. Per-module automation partition/reset checks and invalid events included. Nine deliberate equation mutations compiled in a separate test-only binary must return 42 and the corresponding numerical mismatch marker. Allocation guard covers all 20 across bounded chains. No mutation code in shipped templates. Native tests and V2 export-plan tests are pending CI. Desktop module selector, full exported binary acceptance, standalone independent oracle for new stages and additional EQ parameters remain outstanding. No behavior change to parent branches.

## EQ expansion, native slice (pending CI)
The block engine now has separate gain and Q timelines, alongside frequency (`value`) and mix. Gain: -18 to +18 dB, default +6 dB for the unreleased batch draft; Q: 0.25 to 8, default 1/sqrt(2). Shelves are second-order analog prototypes transformed with prewarping; the bell uses reciprocal boost/cut pole and zero placement. Notch, bandpass and allpass expose Q in the native engine. This deliberately changes the unreleased draft shelf/bell response. Independent transfer-function checks cover boost, cut, neutral gain and Q extremes; isolated ignored-gain and ignored-Q mutants must fail numerically. Allocation checks include new events. Project registry, host parameter metadata, state compatibility for new IDs, preview CLI and desktop binding are not yet wired; do not promote this native slice alone.

## EQ integration (pending acceptance)
Neutral 0 dB gain and Q 1/sqrt(2) supersede the unreleased +6 dB draft. JSON V2 accepts missing EQ keys with neutral defaults. Native EQ-capable exports write a V3 state magic (unchanged per-ID record structure); old V2 records require all value/mix IDs and default absent EQ keys, while V3 requires all known IDs. V1/V2 for legacy-only exports retain existing magic and IDs. Export parameter ordering preserves all existing value and mix positions and appends gain/Q. Native and desktop bounds permit up to 64 controls (16 modules x 4). CLI --v2 remains accepted; --v2-eq passes explicit gain/Q into the preview block engine. AUv2 delegates to VST3. Full binary acceptance remains pending.

Runtime test additions: generated standalone executable migrates synthetic old V2 records to strict V3, rejects incomplete/duplicate/truncated/out-of-range records, edits and restores state in separate processes, and compares center/shoulder audio to an independent complex transfer function. Desktop QA exercises module selection, designer binding, save/reopen, missing-key defaults and actual native preview. Both CLAP and VST3 parameter capacities now allow 64; VST3 chunks are bounded by the maximum event budget.

CLAP and VST3 actual-binary EQ acceptance hosts now synthesize independent old V2 records with only value/mix (plus VST bypass), verify neutral migration, automate gain and Q, compare two frequencies to an independent complex response, reject incomplete V3, and verify saved V3 in a fresh process. These are test-only generated bundles; production exporter still uses trusted templates. AUv2 host-specific EQ class-info acceptance remains pending.

AUv2 EQ class-info acceptance adds a test-only two-parameter V2 export with the same VST identity and AU subtype as the expanded export. Three distinct host processes save old ClassInfo, migrate with neutral gain/default Q, edit and save, then restore and compare center and shoulder audio. The test fixtures are not shipped. Existing foundation auval acceptance remains unchanged pending the discovery-only repair merge.

## Exported batch acceptance (pending CI)
Each of the nine modules has a good and an isolated mutated generated export in CLAP, VST3, AUv2 and standalone. A shared test-only analytical transfer matrix produces cases across 44.1/48/96 kHz, boost/cut/neutral gain, Q extremes, dry/wet, stereo direction and DC. Hosts process actual exported audio; a mutant passes only by a numerical mismatch (exit 42 in plugin hosts; successful standalone render followed by numerical mismatch). AU ClassInfo tests remove the exact Q record from a valid V3 processor payload, require a nonzero status, and verify unchanged values and audio. No assumption that upstream wrapper propagates errors. Expanded AU workflow scope catches shared DSP/test changes. All old acceptance checks remain required.

## Pinned AU wrapper restore error propagation
Verified VST3 SDK 9fad977 public.sdk submodule a3911a4615dabbfdfd9d181ee26b05c70c289a95, auwrapper.mm Git blob e08eaa859771f0c6dee66356d75d454a561ea843. Its restoreState ignores IComponent::setState and proceeds to controller/bypass synchronization. The trusted AU CMake template now verifies the exact original SHA-256 against the existing SDK manifest, creates a build-directory-only copy with one fixed replacement, and returns kAudioUnitErr_InvalidPropertyValue before synchronization when the processor rejects state. Both real and golden aggregate builds use that copy; the original SDK tree remains untouched. No arbitrary patch input or DSP code added. The malformed ClassInfo fixture also changes the valid gain record before removing Q to prove no partial apply. Actual macOS acceptance remains pending.


### CHIPDIP modification of Steinberg AU wrapper (VST3 SDK 3.8.0)
- Upstream file: `public.sdk/source/vst/auwrapper/auwrapper.mm`, SDK 9fad9770f2ae8542ab1a548a68c1ad1ac690abe0, public.sdk a3911a4615dabbfdfd9d181ee26b05c70c289a95.
- Modification: CHIPDIP's trusted `native/export/auv2/Bundle.cmake` generates a build-directory-only `chipdip-auwrapper.mm` with one fixed change: propagate IComponent::setState rejection as kAudioUnitErr_InvalidPropertyValue before controller/bypass synchronization. No modification of the pinned checkout.
- Original SHA-256: `5da841fd9447a793c2eb311135a1364449931fb3caaf0bd71377e39a0aae6fa9`. Corrected output SHA-256: `385869b6e116ee5a664cec03932d803b5888aab687dcd1f2d046806a2bd3a1c0`. Both must match; the written file is checked as well.
- Steinberg Media Technologies GmbH copyright (2025); pinned SDK is MIT licensed. Preserve the upstream copyright and full MIT permission/warranty notice (VST3-SDK-LICENSE.txt) with redistribution of the modified source or substantial portions/binaries. This is a CHIPDIP modification, not endorsed by Steinberg.



---

## Engineering checkpoint source: packages/project-engine/BC09-02.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# BC09-02: advanced EQ and dynamics — scratch design
Base: f56f24be678b5373b7ca9b235234c742f08ac36f (BC09-01 binary matrix, not yet accepted). Do not promote until BC09-00 and BC09-01 are accepted at exact commits. Reconcile later AU ClassInfo/hash-pin fixes without rewriting scratch refs. No runtime AI C++, external DSP, external sidechain, SDK checkout modification, or changes to legacy behavior.

## Module budget (20 → 30)
Four new dynamics kinds, deliberately separate from the frozen legacy compressor, limiter and gate:
- studio_compressor: linked peak feed-forward hard-knee compressor; zero lookahead.
- lookahead_limiter: linked sample-peak brickwall wet path with fixed 1 ms lookahead; not true-peak/oversampling.
- studio_gate: linked threshold gate with fixed 3 dB hysteresis; zero lookahead.
- downward_expander: linked hard-knee downward expansion; zero lookahead.

Six proposed advanced EQ/dynamics additions after the four above: resonant_lowpass, resonant_highpass, tilt_eq, lowpass_24, highpass_24, and de_esser (internal filtered detector only; no external sidechain). These names/controls are design proposals, not released registry entries. The catalog count remains 20 until registry/export integration.

## Proposed parameter contract
Keep value/mix IDs and all existing EQ IDs untouched. New modules use value = threshold/ceiling dB, mix = wet [0,1]; append named controls after existing parameters using the current namespaced ID hash and freeze explicit per-format fixtures.
- Studio compressor: threshold [-60,0] default -18 dB; ratio [1,20] default 4; attack [0.1,100] default 10 ms; release [5,1000] default 100 ms; makeup [-12,24] default 0 dB.
- Limiter: ceiling [-24,0] default -1 dB; release [5,1000] default 100 ms; fixed lookahead 1 ms (not automated).
- Gate: threshold [-80,0] default -45 dB; attack [0.1,100] default 2 ms; release [5,1000] default 100 ms; range [0,80] default 80 dB; fixed 3 dB hysteresis.
- Expander: threshold [-80,0] default -35 dB; ratio [1,8] default 2; attack [0.1,100] default 10 ms; release [5,1000] default 100 ms; range [0,80] default 60 dB.
Attack/release define one-pole time constants (63.2% of step in one tau). Compressor and expander smooth gain in dB, with compressor attack on increasing reduction; expander/gate attack on opening and release on closing. Gain reduction is bounded by range on downward expansion; compressor makeup applies to the wet signal only. Stereo peak detector uses max(abs(L), abs(R)); the same gain multiplies both channels. Mono uses abs(x). No external sidechain port.

## Latency and real-time contract
Only lookahead_limiter incurs algorithmic latency: L = ceil(sampleRate * .001) frames, fixed for a prepared instance. Sum L over series limiter stages (checked before allocation). A bounded monotonic peak queue holds the inclusive window of L+1 input frames; a preallocated ring delays the audio L frames. Instant gain decrease ensures the delayed wet sample does not exceed the current ceiling; recovery uses a one-pole linear gain release. Dry and wet use the same delayed sample, including mix=0. A mixed signal with dry content is not advertised as brickwall limited. Reset zeroes history and returns gain to unity. No allocation/locks/I/O in process. Parameter validation and invalid block checks must occur before mutation; automation uses the existing sample-offset engine. Threshold automation must preserve the ceiling at the output frame; no lookahead automation.

## Export integration gate (not yet implemented)
- Register all four native kinds in the canonical registry only when block adapter, desktop, preview, exporter and state support are ready. Extend the existing typed parameter binding and bounded layout/automation capacity deliberately (current maximum 64 controls; 16 compressor stages would need 96). Do not reuse EQ gain/Q slots for ratio/time controls. Existing 64-control and old state tests remain.
- Freeze additional IDs and use an explicitly versioned native state format for added required dynamics controls. Validate full state before applying; existing V1/V2/V3 fixtures retain meaning. New modules never appear in old-schema exports. No unsupported module should silently export.
- CLAP: implement CLAP_EXT_LATENCY get() from prepared sample rate and total chain latency, notify host only at valid lifecycle points. VST3: getLatencySamples() from prepared rate/config, host restart notification if a future topology edit changes latency. AUv2: verify actual kAudioUnitProperty_Latency seconds via wrapper, not merely VST3 metadata. Standalone: expose latency frames and seconds in session and offline render metadata, retain leading delay by default, report it explicitly; do not silently trim. Desktop preview and analysis must account for latency.
- VST3 bypass and any AU/CLAP bypass paths must route through an aligned dry delay at total chain latency; keep dynamics history warm when bypassed. Never report latency for legacy echo/chorus effects as plugin processing delay. Test two serial limiters, mix 0/0.5/1, bypass, reset, mono/stereo and sample rates 44.1/48/96/192/384 kHz. Verify impulse delay against actual host latency and change sample rate through legal lifecycle.

## Initial native algorithm slice
The trusted dynamics core and dedicated native goldens/isolated mutants are the first implementation, not yet exposed by the registry or exported. Native fixtures use closed-form dB transfer/time-constant oracles and a brute-force future-window limiter oracle independent of the production monotonic queue. Tests also check stereo linking, dry alignment, partition invariance, invalid settings, reset and exact limiter latency. Full BlockChain/adapter wiring, exported binary tests, host latency tests, frozen IDs, desktop controls and the remaining six modules are subsequent BC09-02 work. No promotion from this scratch until all preceding gates and its own full acceptance pass.

Native harness follow-up: the test marker now carries the exact module ID required by the existing defect runner. The prepared processor has a bounded planar block entry point and full-block finite-input validation before mutation. Golden tests compare whole-block vs irregular partitions and prove a late NaN leaves samples and history unchanged. The existing BlockChain allocation guard will be extended when these processors are integrated into the canonical graph.

## Variable parameter capacity and host latency integration
96 DSP parameters, counted by actual registry entries, separately bounded from 16 modules. VST3 has an additional bypass ID and uses min(128,4096/N) chunk size (42 at 96); CLAP reserves one dedicated bypass ID for dynamics exports, retains old parameter counts, and its input event check leaves room for untimed changes. AUv2 maps the VST3 bypass and latency property. V4 native states for dynamics exports are strict and require all new records, V1–V3 remain intact for old exports. Registry, native ramps, desktop controls/preview, exported template inventory and standalone state adapters updated. A preallocated full-chain dry history advances even during wet processing and bypass uses that history without stopping the wet chain. Actual binary acceptance remains pending.

### Host and capacity acceptance fixtures
Generated two-limiter plugin fixture exercises wet and host-bypassed impulse response at 44.1/48/96 kHz (90/96/192 frames) and requires exact CLAP and VST3 sample latency, AU latency seconds converted to frames, and aligned dry output when bypass is switched after the impulse enters the delay. Separate full 16-compressor fixture exercises all 96 DSP controls plus host bypass metadata, 3936 ordered CLAP events, 96 simultaneously interpolated VST3 queues, and AU parameter-list enumeration/edits. Desktop QA opens the full 96-control project and requires the attempted 102-control add to fail visibly without altering the graph. Native allocation hook includes all 96 timelines. These are committed tests, not evidence of completed host acceptance; CI pending.

### Native V4 migration and standalone latency
V4 requires every known record including CLAP/VST3 bypass. Older V1/V2/V3 records retain existing validation and migrate missing dynamics controls to canonical registry defaults except wet mix=0 (neutral). An old record set must not contain a known new dynamics ID. VST3/AU retain their existing bypass handling; CLAP defaults its new bypass to off. No missing known V4 field is defaulted. Lookahead topology is fixed, so old audio is preserved after explicit latency alignment rather than falsely claiming identical absolute timing. Standalone --latency RATE and successful offline renders emit JSON metadata with actual prepared latency, seconds, frame counts and retained leading delay. Session exposes latency frames/seconds at its fixed 48 kHz rate. WAV length and encoding stay unchanged; the last latencyFrames of source content require explicit input padding to retain in fixed-length output.

### V4/latency/desktop closure tests (CI pending)
CLAP, VST3 and AUv2 load independently serialized legacy V1/V2/V3 records and explicit non-default V4 controls through real binaries. V3 includes a non-neutral bell. A fresh process reopens the actual saved V4 state; missing dynamics field with changed gain is rejected and state/audio checked. AU uses the native ClassInfo envelope, pinned corrected wrapper, and validates processor records and AU controls. Standalone performs equivalent fresh-process byte/audio checks. New explicit --render-aligned and --render-state-aligned modes retain file length, trim the declared algorithmic delay, and feed the same number of zero frames at the end; default mode still retains leading delay. Tests cover stereo/mono, short files shorter than delay, final-sample preservation, wet/dry, and actual latency metadata. Desktop QA tests normal add, invalid file import, and real export/build clicks against a test-only stale graph; the UI must show the parameter budget error before any destination dialog. No production QA hook or relaxed sandbox. Six remaining BC09-02 kinds stay gated until closure tests are verified.

Closure review: the legacy scalar Stage parity suite still covers every applicable old kind; linked dynamics use their separate native graph oracle. V4 waveform comparison now checks every frame against independent bilinear recurrence and fixed delay, including startup transients. Standalone additionally builds genuine V1/V2/V3 exports, verifies their saved bytes against independent fixtures and compares their WAV output byte-for-byte to the aligned migrated V4 output. No new dynamics or EQ additions before the closure gate is verified.

### Final six BC09-02 native modules (scratch)
Resonant LP/HP use prewarped 2nd-order biquads and adjustable Q. Tilt is first-order with reciprocal low/high asymptotes and unity magnitude at the pivot; 0 dB is exact identity. 24 dB/oct LP/HP use the two distinct fourth-order Butterworth sections. De-esser uses two independent first-order HP detector histories and the maximum absolute filtered channel, one shared bounded gain-reduction envelope, fixed 4:1 slope, adjustable threshold/mix/frequency/attack/release/range, zero lookahead. Existing 96-control limit holds (maximum 6 per stage). No external sidechain, no runtime AI DSP. Pending exported binary acceptance.

Exported acceptance expands the existing independently calculated audio oracle to six additional good/mutated bundles per CLAP, VST3, AUv2 and standalone. Fourth-order expected response uses an expanded analog polynomial (not production cascaded sections); de-esser expected response uses a direct high-pass difference equation, independently calculated gain smoothing and asymmetric stereo input that swaps the strong high-frequency signal between channels. Mutants must reach processing and fail numerically, never just fail compilation. Native and exported verification remains CI-pending.

Historical capture is a mandatory integration gate: all nine raw host states, pinned source commits, capture API and SHA-256 provenance must be checked in and verified. Scratch runs may continue independent synthetic tests, explicitly labeled. AU migration consumes the full captured plist, never replaces its historical processor state. The six new module fixtures are not accepted until actual binaries and their numerical mutants pass.



---

## Engineering checkpoint source: packages/project-engine/BC09-03.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# BC09-03: distortion batch (modules 31–38) — scratch

Owner: Claude (parallel track, disjoint from integration/BC09-02 work). Base: 6d839dc (BC09-02 integration, not yet accepted — historical captures still required there). Do not promote until BC09-02 is accepted at an exact commit and this branch is re-based on it and passes its own 16/16, 65/65 gate. No runtime AI C++, no third-party DSP, no SDK edits, legacy `saturation` unchanged.

## Module contract (30 → 38)
All eight are deterministic, allocation-free, per-channel stages in the shared `chipdip::Stage` (native/src/dsp.hpp) with only the existing `value` and `mix` controls. Wet/dry uses the existing BlockChain path `y = x + (f(x) - x)·mix` (bit-exact pass-through at mix 0/1 branches). No oversampling, therefore no latency and no change to bypass alignment; aliasing is an explicit, documented limitation of this first slice. Tube and tape are *inspired* transfer curves, not hardware emulations.

| ID | value (range, default) | transfer f(x) |
| --- | --- | --- |
| soft_clipper | ceiling dB [-24, 0], -6 | c·tanh(x/c), c = 10^(v/20) |
| hard_clipper | ceiling dB [-24, 0], -6 | clamp(x, -c, c) |
| overdrive | drive dB [0, 36], 12 | u = g·x; u ≥ 0: tanh(u); u < 0: tanh(1.5u)/1.5 (asymmetric) |
| tube_saturation | drive dB [0, 24], 6 | u ≥ 0: tanh(u); u < 0: tanh(u − u²/4) (asymmetric, even harmonics) |
| tape_saturation | drive dB [0, 24], 6 | (2/π)·atan(π·u/2) |
| waveshaper | amount [0, 0.95], 0.5 | k = 2a/(1−a); (1+k)·x/(1+k·|x|) |
| bitcrusher | bit depth [1, 16], 8 | step = 2^(1−bits); round-half-away(x/step)·step |
| sample_rate_reducer | hold rate Hz [100, 48000], 8000 | h = min(fs, round(v)); phase += h; latch input when phase ≥ fs (phase −= fs); output held value; reset clears phase and held value |

Hold rate is snapped to whole Hz and accumulated in integer-valued doubles, so the latch schedule is exact (frame i latches when ⌊(i+1)·h/fs⌋ increments) for every integer sample rate, including non-dyadic ratios such as the 8 kHz default at 44.1 kHz, and VST3/AU parameter round-trips cannot perturb it. Hold rates at or above the sample rate are identity.

## State and parameters
Value/mix only, so exports use the existing V2 record set (same as the BC09-01 value/mix modules) with new IDs from the existing namespaced hash. No V5, no change to V1–V4 rules, legacy V1 registry stays at 11 kinds, 96-parameter and 16-stage limits unchanged (2 controls per stage).

## Acceptance evidence (local Linux, CI pending)
- Native: `chipdip-bc09-batch3-distortion` — independent oracle (exp-based tanh, atan2, floor rounding, index-based hold) at 44.1/48/96/384 kHz, mono and stereo, irregular blocks, mix 1/0.25/0, two values per kind (whole-Hz dyadic hold rates incl. the r=1 cap); properties (silence, odd symmetry for odd kinds, asymmetry for overdrive/tube, clip/saturation bounds, hold values drawn only from input history at a non-dyadic rate); sample-accurate automation partition invariance, reset parity, invalid/out-of-range events and configurations rejected without mutating audio. 8/8 golden pass, 8/8 isolated numerical mutants fail with GOLDEN_AUDIO_MISMATCH (exit 42).
- Exported binaries: the shared vector generator (tests/bc09-batch1-vectors.cjs, native/tests/batch1_vectors.hpp) now includes a float32-exact time-domain stimulus (amplitude sweep to 1.4 FS, DC, silence, multitone, low-level) and independent distortion oracle, giving 8 good + 8 mutant bundles each for CLAP, VST3, AUv2 and standalone (32 + 32). Verified locally on Linux: CLAP 16/16, VST3 16/16 (pinned SDK 9fad977), standalone 16/16 good+mutant bundles; AUv2 and Windows/macOS require CI.
- Full local suites: native ctest 112/112; node tests 65/66 (the remaining failure is the missing local `json5` dev dependency, unrelated).

## Review follow-up (ChatGPT review of 6ab5798)
- Exact non-dyadic hold timing: integer accumulator in production; native and exported oracles use integer latch arithmetic; fixtures include 8000 Hz @ 44.1 kHz, 7001 Hz @ 48/96 kHz and the r=1 cap, across irregular block boundaries.
- Reset is compared against a freshly constructed instance with the post-automation parameters; rejected NaN/out-of-range/late events are followed by further blocks that must stay bit-identical to an untouched twin (audio and held-sample history).
- State lifecycle: CLAP host saves non-default value/mix, checks the V2 layout and stable record IDs, restores into a fresh instance, verifies parameters, re-save bytes and oracle audio, and requires truncated, out-of-range and NaN records to be rejected without changing state. Standalone renders every case from a fresh-process V2 state file and rejects malformed files without writing output.
- tests/bc09-batch3.test.cjs: descriptors, bounds, JSON/native parity, legacy V1 rejection, deterministic unique IDs and CLAP/VST3/AU plans.
- qa/designer.cjs: real Electron scenario adds hard_clipper and sample_rate_reducer, edits values, renders natively against an independent clipped-sine RMS expectation, saves, relaunches and reopens, then removes them. Full designer QA passed locally under Xvfb (non-root user).

## Second review follow-up (ChatGPT review of bad5d3e)
- batch1_vectors.hpp computes the unsigned hold increment only for sample_rate_reducer (no negative-to-unsigned conversion for clipper ceilings).
- State rows use both a non-default value and a partial mix (`Fixture::stateRow`).
- Partially valid states (earlier record changed to another valid value, later record NaN) must be rejected with no record applied, in CLAP, VST3 and AUv2.
- VST3 host: V2 component state of non-default value/mix (layout, stable IDs, bypass record), restored into a fresh component and controller, plain values via the controller, re-save bytes and oracle audio; truncated, out-of-range normalized, NaN and partial states rejected without changing state.
- AUv2 host: ClassInfo saved by one instance, restored into a fresh instance; parameters, Processor State payload (VST3 V2 layout) and oracle audio verified; malformed payloads rejected without changing state. macOS CI only (not runnable locally).
- Standalone: the binary's own `--save-state` file is checked independently (magic, count, stable IDs, defaults) and rendered against the default-value oracle; rejection requires a launched process, no signal, exit 1, the specific state diagnostic and no output file.



---

## Engineering checkpoint source: packages/project-engine/BC09-04.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# BC09-04: modulation batch (modules 39–46) — scratch

Owner: Claude (parallel track, owner-approved). Stacked on BC09-03 (track/bc09-03-distortion-scratch), therefore on the not-yet-accepted 6d839dc. Promote only after BC09-02 and BC09-03 are accepted and this branch passes its own 16/16, 65/65 gate. No runtime AI C++, no third-party DSP, legacy `tremolo` and `chorus` unchanged.

## Module contract (38 → 46)
IDs, ranges and defaults follow the lead's approved contract (frequency shifter deferred: it needs a Hilbert/quadrature path and spectral acceptance).
All eight extend the shared `chipdip::Stage` with only `value` (LFO rate, or carrier frequency for the ring modulator) and `mix`. Wet/dry uses the existing BlockChain path. The LFO phase φn = 2π·f·n/fs (accumulated per sample from 0 at construction/reset, wrapped at 2π) advances with sample-accurate rate automation. Depths are fixed constants (no extra controls, so V2 state records are reused). No algorithmic latency is reported: the delay-based modules are intentional effects, not processing delay.

| ID | value (range, default) | wet equation |
| --- | --- | --- |
| vibrato | rate Hz [0.1, 10], 5 | x delayed by fs·(5 ms + 3 ms·sin φ) (2–8 ms), linear interpolation |
| flanger | rate Hz [0.05, 5], 0.3 | w = x + 0.5·d, d = w delayed by fs·(2.75 ms + 2.25 ms·sin φ) (0.5–5 ms); y = (x + d)/2; feedback fixed at 0.5 |
| phaser | rate Hz [0.05, 5], 0.5 | 4 first-order all-passes, a = (t−1)/(t+1), t = tan(π·fc/fs), fc = 1 kHz·2^(1.5·sin φ); y = (x + ap)/2 |
| ring_modulator | carrier Hz [20, 2000], 440 | x·sin φ |
| auto_filter | rate Hz [0.05, 10], 1 | one-pole low-pass, c = 1 − e^(−2π·fc/fs), fc = 1 kHz·2^(2·sin φ) |
| harmonic_tremolo | rate Hz [0.1, 10], 3 | 800 Hz one-pole split; low·(3 + sin φ)/4 + high·(3 − sin φ)/4 |
| auto_pan | rate Hz [0.1, 10], 1 | θ = π/4·(1 + sin φ); L = √2·cos θ·x, R = √2·sin θ·x (equal power); mono is identity |
| stereo_tremolo | rate Hz [0.1, 20], 4 | L = (3 + sin φ)/4·x, R = (3 − sin φ)/4·x; mono uses the left law |

auto_pan and stereo_tremolo are channel-aware: BlockChain sets each per-channel stage's channel index and layout. All-pass stages use the direct-form recurrence y = a·u + u₋₁ − a·y₋₁ with the current coefficient.

## Acceptance evidence (local Linux, CI pending)
- Native `chipdip-bc09-batch4-modulation`: independent whole-array oracle (closed-form phase, absolute-index interpolation, direct-form all-pass) at 44.1/48/96/384 kHz, mono and stereo, irregular blocks, mix 1/0.25/0, two rates each; properties (silence, bounded finite output, equal-power auto-pan, complementary stereo tremolo); automation partition invariance; reset equals a fresh instance; rejected events leave audio and all history identical to an untouched twin; out-of-range configurations rejected. 8/8 golden, 8/8 isolated numerical mutants detected. The scalar legacy-parity test in block_chain.cpp now skips the two channel-aware kinds (like stereo_width/balance), which this suite covers.
- Exported binaries via the shared vector generator (float32-exact stimulus, independent oracle): CLAP 16/16 and VST3 16/16 good+mutant on Linux, each good fixture also passing the V2 state lifecycle (fresh-instance restore, re-save, oracle audio, atomic rejection incl. partially valid states); standalone 8 good + 8 mutant with own saved-state round trip and strict rejection; AUv2 and Windows/macOS require CI. Full local suites: native ctest 160/160, node 78/78, full designer QA under Xvfb.
- tests/bc09-batch4.test.cjs and a real Electron designer scenario (ring modulator at 1.9 kHz against an independent −3.01 dB expectation, phaser mix control, save, relaunch, reopen).

## Review follow-up (lead review of b7f7466)
- Long duration: each kind also runs at its minimum registered rate for one full LFO cycle plus margin (20.25 s at 0.05 Hz for flanger/phaser/auto_filter, 10.25 s at 0.1 Hz for the others, 2 s at 20 Hz for the ring modulator) at 44.1 kHz in stereo, mix 1 and 0.5, against the closed-form oracle. This covers both modulation extremes, repeated phase wrapping and many delay-buffer wraps. Tolerance there is 1e-8 (accumulated production phase rounding ≈ n·ulp; short runs keep 1e-9). Every mutant still fails.
- Phase integral: a DC input through the ring modulator exposes sin(phase) directly. The phase is compared with Σ 2π·f_j/fs, accumulated in long double, where f_j follows the documented closed-form 5 ms linear ramp (440 → 1900 Hz) and then an immediate jump to 20 Hz, across irregular blocks with sample-offset events.
- Spectrum: a 1 kHz tone times a 300 Hz carrier gives single-bin DFT amplitudes of 0.25 at 700 and 1300 Hz (±1e-6) and nothing at 1000 or 300 Hz.
- Flanger stability: 2 s of full-scale square/sine input at the maximum rate (5 Hz) at 44.1 and 384 kHz stays bounded (|y| ≤ 2) and finite. After the input stops, the tail is audible within 10 ms but below 1e-9 after 200 ms.



---

## Engineering checkpoint source: packages/project-engine/BC09-PLATFORM-GATE.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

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
| BC09-02 | macOS/AUv2 verification deferred | Pending Linux/Windows gate |
| BC09-03 | macOS/AUv2 verification deferred | Pending Linux/Windows gate |
| BC09-04 | macOS/AUv2 verification deferred | Pending Linux/Windows gate |

Update the ledger with the actual promoted SHA and later macOS evidence. Do not change a frozen gate commit merely to update its acceptance record; carry the record in the next integration checkpoint or a separately gated follow-up. Develop promotions are fast-forward only. No main, release, signing or force-push changes.



---

## Engineering checkpoint source: packages/project-engine/BC09-native.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

Scratch implementation only. Static unity-mix native block WAV parity now tested through a real separate renderer, including uneven 257-frame blocks. Delay automation uses 5ms two-tap crossfade with coalesced retargets; unchanged settings retain original rounded tap and exact sound. Discontinuity metric compares 100 Hz tone to deliberate abrupt switch at four rates. C++ allocation overrides on all three OSes, Linux C allocation linker wrappers; positive controls mandatory. Not yet full CRT malloc interposition on Windows/macOS, nor interception of allocations inside external shared libraries. No production host wiring.
Accepted instrumentation boundary: C++ allocation hooks on all platforms and direct C allocator linker wrapping on Linux suffice for the portable DSP core. No Windows/macOS CRT interposition planned; shared-library internal allocation is outside this check.

Adapter scratch 01: standalone physical/null callback, WAV processor and self-test now use BlockChain with bounded planar buffers. V1 exported parameter IDs/state format unchanged; GUI values smoothed once per callback, static mix=1. Native registry and block header are added to the trusted packaged inventory, not loose resources. CLAP and VST3/AUv2 adapter migration still pending, including sample-accurate host events without duplicate smoothing. No production V2 mix parameter exposed yet.

CLAP scratch (parent 46ee93f): actual audio uses shared BlockChain with bounded 256-frame chunks, timestamped host value events use immediate sample offsets, untimed GUI/flush changes use ramps, delay requests always crossfade. Old state and parameter IDs unchanged, mix=1. New independent host compares 12 real generated CLAP binaries to frozen BC08 scalar DSP and rejects isolated large and 0.2 dB mutations with exact mismatch marker. Existing time-domain independent oracle explicitly models the new 5ms crossfade; other automation expectations unchanged. No V2 parameter exposure yet. All acceptance pending.

VST3 scratch off dd6dd74: shared BlockChain for all generated effects, including gain-only, bounded 256-frame chunks, mono/stereo, both precisions, bypass keeps wet state warm. Host cursor interpolation preserved without an extra ramp; untimed changes smooth, delay requests crossfade. Current shared engine limits all rates to 8–192 kHz (previous gain-only path accepted arbitrary positive rates). V1 IDs and state unchanged. New 12 actual generated VST3 bundles plus two isolated gain mutants, one verified SDK build, 72 rate/channel golden cases per OS, exact audio mismatch required for mutant acceptance. AUv2 inherits processor but needs independent macOS verification. No new modules or v2 mix exposure. Pending CI.

Rate compatibility correction: the previous gain-only path accepted every finite positive rate, retained by the block engine. Stateful stages retain the 8 kHz lower bound but no fixed upper-rate ceiling; history buffers use the actual rate and are checked against a 64 MiB total history budget per chain before allocation. Smoothing length saturates safely for extreme rates. Golden VST3 fixtures cover 352.8/384 kHz and extra gain-only rates; frozen oracle remains unchanged, with only its rate guard extended in a test-only generated copy. Independent 384 kHz delay impulse verifies 28800 samples. Pending CI.

AUv2 acceptance scratch: native Intel and ARM runners, 12 generated AU components and a 0.2 dB isolated mutant, shared verified SDK build, independent AudioUnit factory host with frozen reference namespace and float32 tolerance 2e-6, three sample rates stereo. Each clean component must also pass auval, temporarily staged in the disposable CI user's standard Components directory and removed in finally; no user installations, new signing or notarization. Defect must produce actual numerical audio mismatch (exit 42). Existing integrated factory tests preserved. All CI pending.

V2 scratch first slice: opt-in schema-2 export, stable legacy-first parameter table plus named mix IDs, explicit parameter-to-module mapping in all adapters, V2 generated native layout includes every parameter without overwriting legacy controls. CLAP/VST3 state loaders accept legacy ID records, default missing mix to unity and reject duplicate/unknown records before applying. V1 exports retain legacy counts and state magic. AU inherits VST3 state, but outer AU class-info compatibility must be tested separately. Standalone disk session and native host round-trip acceptance pending, desktop designer still V1. No added DSP modules.

Frozen mix IDs and all-format source manifest/layout tests added. Standalone has explicit portable state save/migrate/edit/render CLI and a real two-binary audio round-trip test; no pre-existing standalone disk preset ABI was present, so the V1 state fixture is generated by the V1-compatible export. GUI session file controls remain pending.

Native V2 state suites: actual generated V1-compatible CLAP and VST3 plugins save a modified gain state; fresh V2 plugins restore it, verify legacy ID/mix unity and measured output, process timed mix automation, save and reopen V2 state, reject truncated state and compare serialized bytes. AUv2 additionally uses actual kAudioUnitProperty_ClassInfo plist capture/restoration across independent processes with the same factory subtype and parameter IDs; fresh V2 instance checks restored gain/mix and audio. AU class-info serialization need not be byte-identical as outer metadata may vary; audio and parameter values are the contract. The state fixtures are single gain; all-module static golden and all 22 ID tests remain separate. Pending CI. Desktop designer migration, standalone GUI session file controls and per-module expanded state fixtures remain future work.

Forward state records: bounded 1024, skip well-formed unknown IDs, reject duplicate (including unknown), invalid numeric and missing required known IDs; saves discard unknown records. Tests cover CLAP/VST3/standalone; AU outer class-info unknown-record injection not yet tested. Desktop enables V2 via explicit upgrade, retains V1 legacy UI until requested, validates layout V2 named binding pairs, supports mix in native preview, source/build and preset persistence. Real Electron QA exercises mix editing, measured audio, persistence and export. Standalone GUI Save/Load session use one per-plugin local snapshot (HOME/CHIPDIP-Sessions or LOCALAPPDATA/CHIPDIP-Sessions), only while stopped, no device settings or DSP histories, shared CLI codec, isolated temporary GUI test slot. CI pending.

Standalone golden acceptance builds 12 actual generated binaries (headless CMake, physical audio OFF), compares 72 PCM16 cases per platform against frozen BC08 WAV processor, with nonaligned frame lengths, mono/stereo, three sample rates and varied amplitude. Existing full physical/null/GUI and defect tests remain separate and unchanged. No claim of physical device acceptance.



---

## Engineering checkpoint source: packages/project-engine/BC09.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# BC09-00 foundation
Baseline 43508d3869b7de27e0464204b1bb4e0d5a3ac8c8. First slice: strict v1/v2 compatibility bridge, frozen per-format legacy parameter IDs and test-only frozen BC08 renderer oracle. The WAV comparison uses the same OS/compiler for both builds, not a cross-platform hash assumption. No runtime v2 adoption yet; do not add modules until migration, native block interface, automation/state and parameter identity gates pass. No legacy DSP behavior change. Plan utilities/EQ/dynamics first, modulation/delay/reverb next, pitch/MIDI instruments last. No arbitrary source, third-party execution, main, releases or signing.



---

## Engineering checkpoint source: packages/project-engine/C1-01-PERSISTENCE.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# C1.01 — Atomic project persistence
Base: ea028141e93bc029cce458f35bc4dababdf4f3f0. Scope: PROJECT-002/008 and CORE-003/006 (partial), existing V1/V2 formats unchanged. No new project manifest or global IDs. Main-process file paths come only from existing native dialogs; no new IPC or path argument. One store reuses existing V1 validation and V2 normalization. Saves validate before writing, cap UTF-8 bytes at 1,000,000, create exclusive same-directory temp, flush file, check destination identity/metadata, rename without unlink fallback, and clean up owned temp on handled failure. Reads use fixed-size bounded buffer, strict UTF-8, regular-file and identity checks, then schema validation. No audio runtime changes.

Evidence: tests/project-store.test.cjs uses real validators, parameter hashes and temporary files, injected write/rename failures, external edit detection, malformed/oversized data and symlink rejection. Existing CI npm test glob discovers it; no workflow edits. Pending exact SHA native and desktop gate. Limitations: no directory fsync/power-loss durability guarantee, no recovery backup/history/undo, no complete hostile filesystem race protection (parent paths and final rename race), no asset imports, no graph/manifest migration. A hard kill may leave an orphan temp; it cannot be treated as a saved project. Windows file symlink privilege may be absent; junction rejection tested instead, not equivalent evidence. No V claims.



---

## Engineering checkpoint source: packages/project-engine/CATALOG-DELAYS.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# A11 / D08 — delay, ping-pong delay and rotary speaker

Accepted base ea028141e93bc029cce458f35bc4dababdf4f3f0. A11 branch only. DSP-031 and DSP-033 missing at base; DSP-032 existing legacy 1–100 ms delay with fixed feedback .25 and 75/25 internal blend. All three now implemented on the existing shared Stage/BlockChain path. No new supplemental module IDs. D01 channel convention left=0/right=1; mono has one channel. New kinds appended locally rotary_speaker, ping_pong_delay, then feedback_delay; integrator reconciles canonical A9/A10/A11/A12 order. Feedback reserved numeric enum code 17 after A10's seven slots 10–16 (unused on this branch); preserve 0–9 and 96-active-parameter limit. No new global allocation besides authorized feedback. No changes to workflows or other lane refs.

| ID | Status | Contract |
|---|---|---|
| DSP-031 | I — implemented, testing pending | Opposite-phase stereo AM and Doppler modulated horn/drum, mono virtual left mic |
| DSP-032 | I — new kind `feedback_delay`, testing pending | Legacy `delay` unchanged (value/mix, fixed .25 feedback); `feedback_delay` adds feedback 0–.95 default .25 |
| DSP-033 | I — implemented, testing pending | Stereo alternating cross-feedback and mono ordinary echo fallback |

## Parameters and algorithms
All continuous controls use existing 5 ms linear ramps; same sample-offset/immediate host policy. Delay time changes always use existing 5 ms two-fixed-tap crossfade (first increment on event sample), rapid requests coalesce until current fade ends. Reset clears history, phase, crossfade and finishes ramps at targets. No new callback allocation, locks or I/O. Existing finite-input validation, max 8192 frames and max 4096 events, aggregate 8M history samples. Mono/stereo. Rotary and ping-pong admit 8–768 kHz native rates; tests target 44.1/48/88.2/96/192/384/768 kHz. Host wrapper rate/channel limits remain unchanged; CLAP currently stereo up to 192 kHz.

- DSP-032 (`feedback_delay`, owner decision 2026-12-12; legacy `delay` keeps identical parameters, sound and exported parameter list, as `limiter` vs `lookahead_limiter`): time 1–100 ms default 75 step 1, feedback 0–.95 default .25 step .01, wet mix 0–1 default 1 step .01. D=round(Fs*time/1000) min 1; tap t=w[n-D], write w=x+f*t, internal y=.75*x+.25*t. External wet mix yout=x+mix*(y-x). Default arithmetic and IDs preserved. History ceil(.1*Fs)+1 per channel. Intentional echoes, algorithmic latency 0. During crossfade t=(1-a)*oldTap+a*newTap; feedback uses the same interpolated t.
- DSP-033: time 10–1000 ms default 250 step 1, same feedback/mix ranges/defaults. Both taps read before either channel write; wL=xL+f*tR, wR=xR+f*tL, wet=t. A left-only impulse yields L at D, R at 2D, L at 3D, each successive echo multiplied by f. Mono w=x+f*t, no stereo approximation. Full wet removes direct signal; outer mix=0 exact input and warm history. Same click-safe crossfade as legacy delay, history ceil(Fs)+1 per channel; zero reported algorithmic latency.
- DSP-031: speed .1–8 Hz default 1.5 step .01, wet mix as above. One-pole split low += (1-exp(-2*pi*800/Fs))*(x-low), high=x-low. Horn phase advances 2*pi*speed/Fs, drum half that; both reset to zero. For each channel sign=+1 left/mono, -1 right; h=sign*sin(hornPhase), d=sign*sin(drumPhase). Fractional-delay linear interpolation horn at 2.5+.75*h ms, drum 4+1.2*d ms. Separate preallocated high/low ring buffers. Wet=delayedHigh*(.75+.25*h)+delayedLow*(.85+.15*d). Opposite amplitude/pitch phase, no dry path at mix=1; mono uses left virtual mic, no destructive downmix. For isolated sinusoidal band instantaneous pitch ratio 1-d(delay)/dt, e.g. horn ratio 1-.00075*2*pi*speed*cos(phase) with opposite sign right, drum analogous .0012 and speed/2. Rate changes integrate phase, no reset. This is an original simplified rotary effect, not measured emulation of a named cabinet or acceleration model. Fixed crossover/AM depths, no horn/drum balance controls in this scope. History 2*(ceil(.006*Fs)+2) per channel; intentional delay, latency 0.

## Tail, bounds and state
For bounded input peak X, |w|<=X/(1-fmax)=20X and |tap|<=20X, including crossfades (convex weights and positive feedback). After input ceases, every maximum-delay interval reduces the bound by .95. 600 intervals reduce 20*.95^600 below 1e-12; at maximum time conservative numerical tail <=60 s delay, <=600 s ping-pong plus one sample per interval for rounded taps. Not exact finite silence: feedback is asymptotic. Rotary ring delay <=5.2 ms, lowpass asymptotic, conservative numerical tail <=20 ms to 1e-12 relative to normalized peak, verify separately. VST3/AU wrapper retains conservative infinite-tail report for time effects; CLAP tail extension not provided. No clipper; headroom needed. Tests use normalized finite inputs; DBL_MAX arithmetic not claimed safe.

Project V2 schema: legacy `delay` has no feedback key (rejected if supplied); old delay projects, states and exports are byte-for-byte unaffected. Stable value and mix IDs unchanged; new feedback uses namespaced key hash. V1 native export remains single value and legacy sound. New exports with any feedback parameter save branch-local strict native state revision 5 (CDP5/CDV5/CDS5), independently of dynamics. This distinguishes historical V3/V4 records, which may legitimately omit feedback, from malformed new records. No historical state contains `feedback_delay`, so no migration applies; all new active records are required in revision 5. No state revision for exports without feedback; preserve all existing reader rules otherwise. V5 integrator must approve/coordinate state revision with other pending state extensions. AUv2 uses VST3 processor state. State stores settings only, not history. Existing V1–V4 state migration is unchanged.

## Acceptance tests and measured-evidence policy
Native catalog_delays.cpp at seven rates mono/stereo: independent absolute-index history and phase-cycle oracle, <=2e-8 sample error, rapid time retarget/5ms automation, partition exactness, reset, bypass, invalid batch atomicity, impulse at 600 echoes .95 and max time zero feedback, rotary 80/4000 Hz quadrature amplitude and instantaneous frequency variation on both channels (> .01 amplitude variation and >.5% frequency range), benchmark 192 kHz stereo median five passes 1024*257 frames <=2500 ns/frame (conservative regression ceiling, not entire chain). Three per-kind deliberate mutants exact exit 42 and GOLDEN_AUDIO_MISMATCH kind. Existing scalar legacy-delay parity and crossfade tests unchanged; only new channel-aware kinds excluded from the scalar legacy loop, covered separately by oracle. Existing allocation test extended for feedback. Generated CLAP/VST3/standalone/AU vectors at five rates (legacy fixture IDs preserved), state round trips, missing feedback rejection on feedback_delay and ping_pong_delay; legacy delay keeps 22-ID V2 export fixture (bc09-v2-export.test.cjs) unchanged. AUv2 execution deferred. New test results, measurements, complete host parity and exact integration gate must be observed before marking any catalog ID V. No claims of successful tests in this document.



---

## Engineering checkpoint source: packages/project-engine/CATALOG-DYNAMICS.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# A9 / D03 — DSP-007 transient shaper and DSP-008 upward compressor

Base ea028141. Both kinds were absent from the 46-stage accepted registry. A9's existing brief reserves the two new kinds first in the A9–A12 append order. Branch-local total 48, not verified catalog count. No new global Parameter enum slots: transient attack uses value, sustain uses existing gain (same dB bounds), internally mapped into the existing dynamics Settings makeup field for this kind only. Upward uses value, mix, ratio, attack, release, range. Integrator must reconcile shared registry count/order with A8 and D02 without changing historical per-module IDs or state bytes. No added dependency or new exported header.

## Parameter schema (all continuous, 5 ms existing shared automation)
| Kind | Key | Unit | Min | Max | Default | Step |
|---|---|---|---:|---:|---:|---:|
| transient_shaper | value (attack amount) | dB | -18 | 18 | 0 | .1 |
| transient_shaper | mix | ratio | 0 | 1 | 1 | .01 |
| transient_shaper | gain (sustain amount) | dB | -18 | 18 | 0 | .1 |
| upward_compressor | value (threshold) | dB | -60 | 0 | -30 | .1 |
| upward_compressor | mix | ratio | 0 | 1 | 1 | .01 |
| upward_compressor | ratio | ratio | 1 | 20 | 4 | .1 |
| upward_compressor | attack | ms | .1 | 100 | 10 | .1 |
| upward_compressor | release | ms | 5 | 1000 | 100 | 1 |
| upward_compressor | range | dB | 0 | 24 | 12 | .1 |

## Equations and behavior
Linked detector p=max(abs(L),abs(R)); mono uses abs(x). Transient fast and slow absolute envelopes are first-order one-poles with fixed 1 ms and 30 ms time constants respectively, E[n]=p+(E[n-1]-p)exp(-1000/(Fs*tau)). Divide the positive difference of fast minus slow (onset) and slow minus fast (tail) by max(fast,slow,1e-12). Only one weight is positive at a time. Gain dB is attackAmount*onset+sustainAmount*tail, bounded to [-18,18]. Constant steady input tends to unity. Independent control of rising and falling envelopes, not a claim of source separation. Neutral 0/0 and mix=0 preserve sample bits; envelopes keep running. 

Upward compression uses linked instantaneous level D=20log10(p), threshold T, ratio R. For p<=1e-5 (-100 dBFS), or p>=10^(T/20), or ratio=1 or range=0: reset lift to zero and return dry exactly. Otherwise target=min(range,(T-D)*(1-1/R))*clamp((D+100)/20,0,1). Floor taper is -100 to -80 dBFS; upper and noise-floor unity is immediate, so crossing either boundary may cause a gain discontinuity. Attack is time constant for increasing lift, release for decreasing lift below threshold. Lift evolves as target+(previous-target)*exp(-1000/(Fs*tau)); clamp to [0,range] even if automated range shrinks. Silence never generates output, floor rejects very-low-level noise boost, no claim of noise removal. Lift range bounds gain, not output peak (not a limiter). Both modules use dry+(wet-dry)*mix, with exact endpoints.

## Shared path and limits
Both routed through existing BlockChain/dynamics Processor, preview CLI and existing generated CLAP/VST3/AUv2/standalone adapters; public state is V2 project schema / V4 native dynamics record ABI with stable existing key hash and per-module ID. Older states use existing migration policy: new dynamics mix=0 and canonical default controls. V4 rejects missing/invalid records. No history serialized; reset clears envelopes/lift. Zero algorithmic latency, zero audio tail (multiplicative processing cannot produce sound from zero input), no buffer allocations or external I/O in callback. Stereo shares one gain; no external sidechain. Benchmark budget 2000 ns/stereo frame at 192 kHz per single module (median of 5 passes x 1024 blocks x 257 frames including fill and validation). This is a proposed conservative single-core regression ceiling, not a measured host CPU claim. No public guarantee of finite output for arbitrary DBL_MAX input: normalized bounded audio is the contract. 

Native tests run 44.1/48/88.2/96/192/384/768 kHz mono/stereo with independent oracle (absolute error <=2e-10), 5 ms automation at offset 17, irregular blocks, bit-exact partitions, reset, invalid event and input atomicity, exact neutral/dry/bypass, transient click+tail quality and upward 7.5 dB lift and immediate upper/noise-floor unity. Deliberate production mutants must fail numerically with exact module marker/exit 42. CI and exported evidence must be recorded before acceptance; macOS execution deferred.



---

## Engineering checkpoint source: packages/project-engine/CATALOG-EQ.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# D05 / A10 — EQ catalog and graphic band parameter extension

Accepted base ea028141e93bc029cce458f35bc4dababdf4f3f0. Existing A10 brief reserves graphic_band_* slots before A11 feedback and A12 reverb slots. No duplicate filter implementation. All old filter kinds and state IDs unchanged. Graphic EQ appended locally as stage 47; integration must preserve A9/A10/A11/A12 published append order (and reconcile A8). No global stage ordinal is promoted here.

| ID | Existing implementation / audit | Status pending evidence |
|---|---|---|
| DSP-010 | parametric_bell: frequency, independent gain/Q, wet mix | I; expanded response fixtures |
| DSP-011 | graphic_eq absent at base; eight fixed-center peaking biquads now wired | I |
| DSP-012 | lowpass: one-pole; resonant_lowpass and lowpass_24 variants | I; retain historical one-pole behavior |
| DSP-013 | highpass: complementary one-pole; resonant_highpass and highpass_24 variants | I; retain historical behavior |
| DSP-014 | bandpass: unity center, Q controls width | I |
| DSP-015 | notch: center zero, Q controls width | I |
| DSP-016 | low_shelf: gain/Q/frequency | I |
| DSP-017 | high_shelf: gain/Q/frequency | I |

Only DSP-011 is a newly registered stage. No V until integrator exact-SHA acceptance. Low/high pass are not counted twice for variants. Legacy one-pole corner is an exponential discretization parameter, not an exact digital -3 dB cutoff near Nyquist; the prewarped Butterworth variants give their declared cutoff. No legacy sound change.

## Graphic EQ public contract
Eight octave-spaced centers: 62.5, 125, 250, 500, 1000, 2000, 4000, 8000 Hz. Fixed analog-prototype Q = center/bandwidth = 1/(sqrt(2)-1/sqrt(2)) = sqrt(2). This describes one-octave prototype bandwidth; the digital bilinear warp and peaking gain alter measured half-gain bandwidth, especially near Nyquist. Gain per band ±12 dB, default 0, step .1 dB, wet mix 0–1 default 1 step .01. Existing 5 ms smoothing, same sample-offset and immediate-host event policies. Cascaded low-to-high bands, overall dry/wet after cascade. Gain stacking can exceed unity; no internal clipper. Flat all-zero response is bit exact including signed zero, even following non-neutral settings; zero individual band bypasses its arithmetic and resets its filter memory on transition to zero (automation can truncate that band's ringing, not a claim of seamless tail transition). With wet mix zero output is exact input while nonzero bands continue processing.

Parameter allocation: value (existing code 0) is the 62.5 Hz gain; mix (1) remains wet mix. New keys graphic_band_125, graphic_band_250, graphic_band_500, graphic_band_1000, graphic_band_2000, graphic_band_4000, graphic_band_8000 use codes 10–16 on this branch. Seven new global keys, nine active controls per instance. Retain old codes 0–9, no change to 96-active-parameter cap (10 graphic EQs fit, 11 reject). Stable exported IDs are existing module-ID and namespaced key hashes; collision checks remain. Future A11/A12/D02 slots must follow V5-approved allocation; no reuse. Project schema V2; single graphic-only export uses native V3 records, mixed dynamics uses V4. Old V1/V2 state migration for new extra bands uses zero defaults; no historical graphic EQ state existed. V3/V4 require valid complete active records. No filter history serialized. Old kinds unchanged.

## Equations
Existing CHIPDIP peaking biquad analog prototype for a band with gain G: A=10^(G/40), H(s)=(s²+A*s/Q+1)/(s²+s/(A*Q)+1). Prewarp k=tan(pi*fc/Fs); substitute s=(1-z^-1)/(k*(1+z^-1)). Let B=(1,A/Q,1), D=(1,1/(A*Q),1), norm=D2+D1*k+D0*k². Digital coefficients b0=(B2+B1*k+B0*k²)/norm, b1=2*(B0*k²-B2)/norm, b2=(B2-B1*k+B0*k²)/norm; a1=2*(D0*k²-D2)/norm, a2=(D2-D1*k+D0*k²)/norm. (Subscripts 2,1,0 denote powers.) Existing Stage transposed DF-II filter reused, independent per channel; coefficient updates only on gain changes. Total H is product of eight complex responses; mixed H=1+m*(H-1). No use of third-party code. At DC and Nyquist H=1; individual band center gain equals 10^(G/20). Neighbor overlap means total response at a center includes other bands. Existing shelves, notch, bandpass and resonant/24 dB low/high pass are verified against independent complex prototypes in the new tests, and historical one-poles against discrete transfer H=(1-a)/(1-a*z^-1), a=exp(-2*pi*fc/Fs); highpass 1-H.

## Native path and limits
Prepared BlockChain owns eight Stage objects per channel; no audio-history buffers or callback allocation/locks/I/O. Graphic-specific rates 32–768 kHz, 1–2 channels, existing bounded 8192-frame blocks. Reject lower rates (8 kHz band requires safe Nyquist margin) and higher than tested ceiling, and invalid gain config/events atomically. Existing old filter rate support unchanged. Zero algorithmic latency; IIR asymptotic tail, conservative infinite tail reported in VST3 (also AU wrapper). Reset completes ramps and clears all band states. CLAP/standalone/preview share BlockChain; CLAP tail extension not implemented in this slice. Bounded normalized-audio fixtures, no DBL_MAX finite guarantee. No change to DSP-SYS-002 beyond graphic-specific slots. Preview adds explicit --v2-graphic stride; old CLI modes unchanged; renderer uses it only if graphic EQ present. Exported generated layout binds all nine keys independently.

## Evidence and budgets
New native tests: 12 kinds (eight catalog IDs including graphic plus four low/high variants), 44.1/48/88.2/96/192/384/768 kHz, mono/stereo; all individual graphic bands plus combined responses and DC, independent analytic magnitude/phase oracle <=2e-7 absolute sample error, independent time-varying difference-equation oracle, 5 ms offset automation, partition, reset, exact neutral/dry/bypass, invalid block atomicity, Nyquist rejection. Graphic benchmark: median five passes of 1024 × 257 stereo frames at 192 kHz, all eight nonzero, including buffer fill/validation, <=3000 ns/frame (57.6% of one core at 192 kHz); conservative regression ceiling, not production-host or full-chain CPU guarantee. Actual timings must come from CI. Allocator fixture extended for all graphic bands. Native production mutants for graphic (skip 500 Hz band), legacy lowpass/highpass (incorrect coefficient); existing EQ mutants preserved. Generated CLAP/VST3/standalone graphic goldens and state tests, AUv2 kept consistent with execution deferred. Export fixtures at five rates, actual independent response, not synthetic host substitute. Full exported graphic editor gestures and formal integration gate pending. No CI results claimed in this contract.



---

## Engineering checkpoint source: packages/project-engine/CATALOG-REVERBS.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# A12 / D09 — original algorithmic reverbs

Accepted base ea028141e93bc029cce458f35bc4dababdf4f3f0. All three named catalog rows absent on base; existing comb ambience unchanged. Implement shared eight-line FDN in native/src/catalog_reverb.hpp, used once per mono/stereo BlockChain module in desktop WAV/tone preview and generated CLAP/VST3/AU/standalone. No convolution or D08 delay-interface change. Branch-local registry append plate_reverb, room_reverb, hall_reverb; integrator must reconcile A9→A10→A11→A12 order. A12 reserved slot damping=18 after A10 slots 10–16 and A11 feedback=17. No other global allocation, no change to existing IDs or the 96 active parameter cap.

| ID | Status | Topology |
|---|---|---|
| DSP-034 | I (kernel locally tested; integrated gate pending) | Dense plate: 3 input allpasses, short mutually-prime FDN delays, no separate early reflections |
| DSP-035 | I (kernel locally tested; integrated gate pending) | Small room: 4 timed, signed and cross-channel early reflections, 1 input allpass, short/mid FDN |
| DSP-036 | I (kernel locally tested; integrated gate pending) | Hall: 23 ms predelay, 2 input allpasses, long FDN lines and decay |

## Parameters and state

| Kind | value RT60 in seconds min/default/max | step |
|---|---|---|
| plate_reverb | .2 / 1.8 / 6 | .01 |
| room_reverb | .15 / .7 / 3 | .01 |
| hall_reverb | .5 / 3.5 / 12 | .01 |

Damping is dimensionless 0–1, default .35 step .01. Mix 0–1 default 1 step .01. All use 5 ms ramps, round(Fs*.005) frames, first increment on event sample, host immediate events respected. No time-dependent allocation. Decay control is nominal undamped RT60; stronger damping intentionally shortens high-band decay. Room controls decay, damping and mix; room geometry/reflection levels fixed (not variable size or source distance). Namespaced parameter IDs and V2 project defaults/validation. Reverb exports use existing extended native state revision 3 (or existing revision 4 if dynamics present); no historical reverb presets existed, new V3/V4 states require all known parameters. Other state versions and legacy module bytes unchanged; no new global state revision here. D08 proposes a separate feedback-state revision, requiring integrator coordination. State stores settings only, not delay/history. Existing 96 active control cap. Native --v2-reverb CLI adds damping after frequency, retains old CLI variants; V5 must reconcile D08 feedback and A10 graphic-band CLI/ModuleConfig fields, registry counts and shared test/template changes.

## Original equations and distinct topology

Let rate Fs, RT60 T, nominal line times in ms:
plate [11,13,17,19,23,29,31,37]; room [13,17,21,25,29,31,37,41]; hall [37,43,53,61,71,79,89,101]. Each D_i is smallest prime >= round(Fs*ms/1000) and > previous D; all 8 pairwise coprime. No delay-time automation (geometry fixed). Allocate exactly sum(D_i) plus per-channel diffusion/early/predelay histories at preparation.

Input allpass per stage: w[n]=x[n]+.55*w[n-A]; y[n]=w[n-A]-.55*w[n]. Equivalent independent oracle y[n]=-.55*x[n]+x[n-A]+.55*y[n-A]. Plate A=[2.1,3.7,5.3] ms; room A=[2.9]; hall A=[4.3,7.1] with 23 ms predelay before diffusion. Room early reflection taps on original input at [3.1,5.9,11.3,17.7] ms and gains [.32,.22,-.15,.11], second/fourth from opposite channel, mono uses same channel. Plate no explicit early stage. Hall no discrete early stage; intentional predelay and longer FDN propagation.

H_ij=(-1)^popcount(i&j)/sqrt(8), normalized 8x8 Walsh-Hadamard, H^T H=I. Read t_i[n]=w_i[n-D_i] before writing any line. One-pole damping p_i[n]=p_i[n-1]+a*(t_i[n]-p_i[n-1]), a=1-exp(-2*pi*3000/Fs). b_i=(1-damping)*t_i+damping*p_i. Per-line feedback gain g_i=10^(-3*D_i/(T*Fs)) exactly; applied to the corresponding delayed signal before orthogonal mixing. Write w_i[n]=sum_j H_ij*g_j*b_j + .35*(H_0i*diffusedL+H_3i*diffusedR). Late wet outputs .6*sum_i H_5i*t_i and .6*sum_i H_6i*t_i, add room early reflections. Mix wet/dry with exact endpoints. Mono injects only L and returns left mic; mono early cross taps use own input. Stereo injection/projection are distinct orthonormal vectors, no copied mono tail.

Fixed-parameter stability: each delay has unit induced l2 gain, damping blend has <=1 induced l2 gain, H orthogonal, max(g_i)<1 throughout control ranges. Small-gain condition holds for constant settings; time-varying trajectories tested, no universal arbitrary-automation proof claimed. Undamped RT60 law follows one traversal attenuation and orthogonal mixing; integrated measured decay uses Schroeder fit rather than trusting the coefficient. Feedback energy is bounded for bounded-energy excitation; no hard clipping or brickwall limiter, normalized audio headroom required. Arbitrary DBL_MAX input not guaranteed finite by existing shared engine.

## Resource, latency and tails

Native 8–768 kHz mono/stereo, existing 8192 frames/4096 events, per-chain 8M history cap counts shared lines once plus per-channel histories. No callback allocations/locks/I/O; gains cached until T changes, no extra history resize. Reset clears all buffers, damping memory, cursor positions, existing ramps finish at target. Intentional acoustic propagation is not compensation latency: algorithmic latency 0; bypass/mix=0 exact input and tail advances. Reverb tails asymptotic, host VST3/AU conservatively reports infinite tail. CLAP has no dedicated tail extension currently. At undamped constant T, decay nominal -60 dB per T, -120 dB per 2T and -240 dB per 4T; finite truncation is not promised. Hall T max 12 s; longer tail may be audible beyond preview's fixed duration. No arbitrary third-party plugin, paid service or workflow changes.

## Acceptance thresholds (set before integrated run)

- Independent dense-matrix, absolute-history difference equation oracle on real BlockChain, 44.1/48/88.2/96/192/384/768 kHz x mono/stereo, <=2e-8 absolute sample error, uneven blocks (73/257), sample offset 5ms ramp on T/damping/mix, partition exact, atomic invalid batch/input, reset fresh, dry/bypass exact, silence. Existing scalar legacy parity tests unchanged for all existing stages; new shared stereo kernels have their own oracle. Extend allocation test to damping.
- Quality: Schroeder integrated squared stereo IR, least-squares dB/time fit -5..-35 dB, extrapolate -60 dB; relative error <=8% plate/hall, <=12% room. Test default at five rates and maximum T at 48k. Normalized echo density = fraction of samples exceeding window RMS divided by .3173105 (Gaussian reference); 120–220ms plate/room, 450–550ms hall. Minimum .65 plate/.25 room/.4 hall; abs(L/R zero-lag normalized correlation) <=.45. First-arrival timing and room first three early taps exact before FDN. Impulse peak <=1. Damping test 8kHz tone burst .08s, integrate output tail after .2s to .7s; damping 1 vs 0 reduces energy >=10 dB at 48/192k.
- Stability: 384k eight seconds, deterministic normalized stereo noise first second at max T and .35 damping, seven seconds silence, finite samples peak <=2, last-second energy vs first silent second <=-20 dB. Benchmark median of 5 passes, 1024*257 stereo frames at 192k, <=2500 ns/frame including BlockChain and fill/validation. These thresholds do not guarantee whole-chain device CPU performance.
- Per-kind production mutants change plate line length, room first reflection gain, hall line length; native must exit 42 with exact kind marker. Exported goldens 20 cases per kind (5 rates × 4 configurations), independent C++/JS oracle and state lifecycle non-default, missing/invalid/truncated atomic rejection. AUv2 updated same fixtures but execution deferred. Registry/metadata tests verify new source header present in every generated export and package inventory. Native state revision 3 roundtrip on new modules, no historical migration of nonexistent reverbs. Integrator reconciles mixed-state ABI when merging D08/D09.

## Actual local kernel evidence (not host acceptance)

Exact source blob 7380771eeb7670db106dcdc273f9480d0c1dd828 compiled locally with g++ -std=c++20 -O2, direct Processor vs independent absolute-index dense-matrix reference: 42 mono/stereo/rate cases, max abs error 1.38778e-16. Three separate mutated kernels exited 42 with exact markers. Local pilot at 48 kHz, undamped T default: plate RT60 1.7998717s/density .91819895/correlation .13842799; room .67732227s/.57514643/.114616; hall 3.4985399s/.76719018/.21433792. At T max 6/3/12s measured 5.9991757/2.9994352/11.997346s. 8kHz tail damping 48k -42.904679/-36.253572/-16.418019 dB; 192k -47.010274/-35.094571/-17.592195 dB. 384k 8s pilot peak .28471519/.7000402/.27586192, late tail -71.855537/-139.90304/-44.539918 dB. Pilot kernel-only timing 68.15/72.76/65.03 ns/stereo frame on this local environment, not integrated budget or device guarantee. Full acceptance requires observed actual CI; none of these direct local tests qualifies as a V status.



---

## Engineering checkpoint source: packages/project-engine/CATALOG-UTILITIES.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# Catalog utilities — DSP-044 Pan, DSP-046 Mono conversion, DSP-047 Polarity inversion, DSP-051 Mid-side

Source of scope: Master Plan V4 `DSP_LIBRARY.md` (permanent 60-module catalog) and its Shared module gate.
These are CHIPDIP's own original implementations: exact, memoryless 2×2 stereo matrices processed in
`native/src/block_chain.hpp` (the same shared path used for preview and every export format).

## Parameter schema
Every module has the V2 `value` + `mix` controls; `mid_side` adds an independent `gain` (side level) control. `mix` is the wet mix, range 0–1, default 1, with 5 ms linear smoothing.

| Catalog ID | Kind | `value` meaning | Unit | Range | Default | Step | Smoothing |
|---|---|---|---|---|---|---|---|
| DSP-044 | `pan` | pan position, −1 = left, +1 = right | position | −1 … 1 | 0 | 0.01 | 5 ms linear |
| DSP-046 | `mono` | downmix source: 0 = (L+R)/2, 1 = left, 2 = right | selector | 0 … 2 | 0 | 1 | none (discrete) |
| DSP-047 | `polarity_invert` | 0 = none, 1 = left, 2 = right, 3 = both | selector | 0 … 3 | 3 | 1 | none (discrete) |
| DSP-051 | `mid_side` | `value` = mid level; `gain` = side level (independent) | dB | −18 … 18 each | 0 / 0 | 0.1 | 5 ms linear |

Selector values are rounded to the nearest integer, so a fractional host value is deterministic. Discrete
selectors switch immediately and can produce a discontinuity. Smoothing wet mix does not make a selector change inherently click-free.

## Algorithms (L, R input; L', R' wet output; output = dry + (wet − dry) · mix)
- **Pan (declared pan law):** constant power with unity at centre. θ = π/4 · (value + 1),
  L' = √2·cos θ · L and R' = √2·sin θ · R. Centre is bit-exact identity. At the endpoints the favoured
  channel gets +3.01 dB and the other is fully attenuated (endpoint routing). Coefficient squares sum to 2; arbitrary
  stereo input power need not be constant. The law acts on existing channels without crossfeed, distinct from linear
  `stereo_balance` (supplementary).
- **Mono conversion (documented downmix/routing):** mode 0 is L' = R' = (L + R)/2 (−6.02 dB per channel,
  so a centred mono source stays at unity). Mode 1 is L' = R' = L. Mode 2 is L' = R' = R.
- **Polarity inversion:** exact sign inversion of the selected channels. Mode 0 and the inverted samples are
  bit-exact.
- **Mid-side:** encode M = (L + R)/2 and S = (L − R)/2, apply M' = 10^(mid/20)·M and S' = 10^(side/20)·S,
  decode L' = M' + S' and R' = M' − S'. The mathematical transform is reversible; finite-precision reconstruction
  generally rounds. Neutral 0 dB/0 dB and dry mix 0 explicitly bypass arithmetic and are bit-exact identities.
- **Mono (single-channel) instances:** pan and mono are identity. Polarity inverts the single channel when any
  inverting mode (1–3) is selected. Mid-side treats the single channel as pure mid (gain 10^(mid/20)).

## Shared module gate declarations
- **Latency:** 0 samples. **Tail:** 0 (memoryless). **State:** V2 project schema; pan, mono and polarity use V2
  exported value/mix records. Mid-side uses extended V3 value/mix/gain records (VST3 additionally stores bypass).
  No DSP history is serialized; reset completes active ramps to their targets.
- **Silence and finite values:** silence in gives silence out. Output magnitude is bounded by √2 · |input|
  (pan endpoint), or 10^(18/20)·|input| for mid-side. Non-finite input or events are rejected atomically.
- **Rates and blocks:** valid at any supported rate. Tests use 44.1, 48, 88.2, 96 and 192 kHz with uneven
  blocks (61/257) and sample-offset automation across block boundaries.
- **Performance budget:** O(1) matrix core plus input validation, ramps, kind dispatch and pan trigonometric / mid-side
  power evaluations. `bc09_catalog_utilities_benchmark` measures median of five timed passes (1,024 stereo blocks of
  257 frames, including buffer fill and validation), at 48 and 192 kHz. Release CI budget ≤1,000 ns/stereo frame per
  single module (≤19.2% of one core at 192 kHz). The test prints actual ns/frame and estimated core fraction per
  module/rate. These are benchmark measurements, not production-host CPU guarantees or a 16-module budget.

## Evidence (tests)
- `native/tests/catalog_utilities.cpp`, which the CMake targets `catalog_utility_golden_<kind>` run. It is an
  independent closed-form oracle (not production code) covering all rates, mono/stereo, mix 1/0.65/0,
  immediate automation, bit-exact identities, reset, invalid configuration/event/NaN rejection, silence and
  full-scale bounds.
- `catalog_utility_defect_<kind>`: a per-kind production mutant must fail with exit 42 and
  `GOLDEN_AUDIO_MISMATCH <kind>`.
- `tests/catalog-midside-state.cjs`, run by the standalone batch script, covers the `mid_side` extended (EQ)
  state format: own save, independent edits, byte-identical re-save in a fresh process, strict rejection
  (truncated, out-of-range side, NaN mid, duplicate) and an independent stereo render from the restored state.
- Exported goldens: `tests/bc09-batch1-vectors.cjs` (`utilityKinds`) drives the CLAP, VST3 and standalone
  exported-binary goldens plus mutants and V2 state round trips for pan/mono/polarity; mid-side CLAP/VST3 hosts
  exercise V3 fresh-instance restore, byte-identical re-save, independent restored audio and atomic rejection of
  truncated, out-of-range, NaN, duplicate, missing and partially valid records. AUv2 goldens remain deferred with macOS.

## Not yet covered
- The designer QA scenario exercises independent mid (`value`) and side (`gain`) bindings, save/reopen and
  native pure-mid/pure-side stereo WAV preview. Evidence must be verified on the exact commit.
- Graph-facing separate M/S ports depend on GRAPH-004. AUv2 indexed selector metadata and macOS remain deferred.



---

## Engineering checkpoint source: packages/project-engine/GRAPH-002.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# A7 / E02 — GRAPH-002 graph-v1 compiler and native preparation

## Scope, provenance and acceptance

Base ea028141e93bc029cce458f35bc4dababdf4f3f0. Main 7cc045319f32f636aa524e6230c9896de2d82d47; A7 branch absent at audit. V4 planning track/briefs-v5, original briefs/agent-07-graph002-parallel.md. GRAPH-001 P, GRAPH-002 N, GRAPH-007 N at planning baseline. This checkpoint implements the graph-v1 data model, compiler and native execution slice (I pending CI/host integration); GRAPH-003/004/005/006 B, contracts below only, no new scope or registry/state ABI allocation. Baseline exact native run 48611910907 jobs 149386240918 Windows and 149386241464 Linux passed; latest push batch on baseline has cancellations, not a current full gate. Preserve all legacy project and export paths, no workflow change. No public project version allocation or graph UI/IPC/host state wiring without V5/export-owner review.

## Graph-v1 document and compiler

Separate data-only graph document {version:1,channels:1|2,nodes,edges}, paired with a validated normalized V2 project. Version is graph schema, NOT project V3. Existing V1 and V2 projects unchanged; migrateSerial uses existing normalize/migrateV1, preserves module IDs, existing parameterIds for all four formats, keeps original input level/tone/layout. Graph node identity globally unique ASCII [A-Za-z0-9_-]{1,64}; moduleId references original stable project ID exactly. Nodes are input, output, effect(moduleId), split, merge(inputs 2..8), group(graph:{nodes,edges}); one input/output per scope. Edges are {from:{node,port},to:{node,port}}; only out -> in or merge in0..in7; channels same throughout graph, no implicit channel conversion. All ports implicitly audio in this version. Effect instances used exactly once, no dangling or unused nodes, no external references across a group boundary except through group in/out. Fanout copies exact samples, merge is raw ordered sum, no gain, clipping, normalization or DSP-048/049 registration. Repeated source into distinct explicitly connected merge ports is allowed (intentional gain); duplicate writer per port rejected. User sets gain stages to manage headroom. Nested input/output flatten to explicit relay with original globally unique IDs; group container disappears, so no generated-ID collision. Stable topological sort chooses lexically smallest ASCII node ID when ready; input first, output last, every node connected. Merge arithmetic strictly by numbered port, not arbitrary edge/node array order. All cycles rejected. No custom code, dynamic user dispatch, file paths or external calls. Invalid topology throws before returning a plan; caller must keep old active graph until successful reprepare. Canonical serialization sorts node and edge arrays, not module list or merge ports. Stable parameter IDs from current registry, graph editing never reassigns module indices or parameter IDs; native plan numeric indices refer to project module order.

Limits: 64 total nodes including group containers, 128 edges across scopes, depth <=4 including root, merge 2..8, 16 module instances, 96 active parameters. Native flattened graph independently revalidates ordered plan, arity, unique module indices, reachability, caps. JS exact fields reject unrecognized control/event/feedback constructs. Native data-only header generator recompiles validated graph and writes only fixed enum literals plus numeric indices; no user strings or arbitrary generated C++. Checked-in test fixture is compared byte-for-byte against JS-generated header in Node tests. A7 plan format is a proposed internal ABI, not a published project/state revision. Existing layout and state serializers not changed. Persistent project bundle and graph editor transaction integration blocked on E03/E04; graph-only canonical JSON reload fixture does not establish application recovery.

## Native runtime and resource contract

Runtime uses existing BlockChain one prepared instance per effect node, no competing DSP algorithms. Add only read-only preflight parameter/rate validation and parameter count helpers to BlockChain; existing process, state and arithmetic unchanged. Input, relay, output are copies; merge sums fixed ordered inputs, with per-edge delay compensation. Prepare outside callback; plan immutable after construction, no in-place editing or live latency changes. Proposed handoff: suspend processing, construct and validate candidate on control thread, swap after old callback exits, destroy old instance off callback; on preparation failure keep original unchanged. No atomic hot-swap API or lock-free device ownership implemented. Expose latencyFrames, tail, nodeArrival, nodeSlot, bufferSlots and charged budget bytes. Lifetime analysis computes final consumer index; reuse lowest available slot only after last consumer completes; native recalculates independently. Planar buffers preallocated slots*channels*8192 doubles. Processing groups sorted sample-offset Events by stable project module index into fixed array; each existing BlockChain receives module=0 and preserved intra-node offset order, 5ms ramps/immediate semantics inherited. Validate entire external event batch and finite input before invoking any DSP; reject overlapping channels/event/bypass spans, unsupported parameter, NaN/Inf, input abs>16, block>8192, event count>4096. Existing public serial path still accepts its historical domain. External rejection is atomic to audio and DSP histories; scratch bookkeeping may change but is rebuilt on each call. If a trusted internal processor faults/nonfinite intermediate, graph returns false (host buffer not yet written), prior node histories may have advanced; caller must reset/reprepare; no transactional rollback of runtime DSP faults. No locks/allocations/file/network calls in callback. Standard new/new[] instrumentation in fixture; no claim all allocators or full host path observed.

Rate integer 44100..768000; 1/2 channels. Compensation arrival a_i=max(a_source)+intrinsic latency. At merge, each faster edge D=max(a_source)-a_source; use preallocated ring of D stereo frames, zero filled, before ordered sum. Bypass is global delayed input (same total output latency) while all nodes and histories continue; per-node wet/dry delegated to BlockChain. Intentional effects delay not compensation; accepted lookahead limiter uses ceil(.001*Fs). Cap any path arrival at 2*Fs frames. Tail excluding latency: finite add in series, max at merge; asymptotic/unknown dominate (unknown most conservative). Current reviewed memoryless/gain/lookahead kinds finite 0, legacy feedback/dc/one-pole kinds asymptotic, other unreviewed kinds unknown; never guess finite for a new owner module. Unknown/asymptotic require host conservative reporting until approved. Graph runtime doesn't update host tail/latency reports yet.

Budget: 8M double-equivalent charged units (64MiB) aggregate, including Runtime/Prepared objects, fixed buffers, stage history from current Stage::historySamples, 6 doubles per limiter latency frame for linked history/deque/bypass, 512 doubles allowance per module, 2 doubles per compensation and global dry frame. Conservative charge for current owned objects, not exact allocator overhead or process RSS; future new kernels must publish exact prepared storage and tail/latency before adaptation. No new global 96-parameter or 16-module limits. For nested two-gain fixture eight flattened nodes use three slots, 3*2*8192*8=393216 bytes for audio buffers at stereo. Benchmark target <=2500 ns/stereo frame for that fixture at 192k, three passes of 512*257 frames, average not hard realtime deadline. Actual performance pending CI; no 768k realtime certification. Resource/latency bounds apply only to current accepted built-in stages, not future D10–D14 assets/sources.

## Proposed GRAPH-003–007 extensions (NOT allocated/approved or implemented)

- GRAPH-003: typed distinct main/key audio inputs, keyed detector only; external bus negotiation, missing key explicit reject or approved disconnected-silence policy, no main fallback without agreement. D04 exact contract CATALOG-GRAPH-MODULES.md: complementary three-band crossover and independent ducker, no duplicate algorithms. Prepared port count/weights/trim belongs D04; align arrival of main/key according to approved detector semantics, not blindly sum. Multi-output lifetime allocation per port required. Test keyed attenuation/no leakage and crossover recombination. B pending V5 allocation.
- GRAPH-004: explicit audio layout (mono, stereo LR, stereo MS). D01 CATALOG-UTILITIES.md: M=(L+R)/2, S=(L-R)/2, decode L=M+S,R=M-S; explicit conversion node, independent controls. D01 owns math. No implicit mono->stereo or M/S equivalence; port layout match required; scoped pan/width preserve D01 laws. B pending V5 allocation.
- GRAPH-005: only separately approved explicit delayed feedback node, initial delay >=1 sample, fixed bounded history, sample-level schedule for SCC, approved gain/stability domain. Generic zero-delay cycles rejected even if user marks an edge feedback; no arbitrary loop stability claim or unbounded recursion. B pending V5 allocation.
- GRAPH-006: future typed control and timestamped event port descriptors with direction, normalized unit/rate and channel/layout, no audio/control/event coercion. D13 CATALOG-INSTRUMENTS.md mono scalar or stereo sources, ADSR/LFO control only. D14 CATALOG-MIDI-VOICES.md 4096 events/8192 frames, fixed 1..32 voices, stable same-offset order, channel mapping and sustain/panic, overflow fails whole batch. Host note IDs require approved extension beyond MIDI1 FIFO. A7 routes events/control/audio without reimplementing scheduler/voices, D14 owns allocation. Modulation graph dependencies acyclic, control range mapping/clamping and 5ms smoothing order must be approved (avoid double smoothing); telemetry bounded snapshots off callback. AUDIO-004/006/008 and export host note/event port negotiation remain owner tasks. No actual MIDI or instrument export. B pending V5 allocation and host events.
- GRAPH-007: D06 oversampler latency (mode-dependent), D08 intentional echo zero latency/asymptotic tails, D09 reverb zero latency/asymptotic, D10 512-frame convolution latency and finite L-1 tail, D11 round(.060Fs) pitch latency and D12 dependent voice/formant latency proposals reviewed. These are not accepted registry contracts: no runtime dispatch to new kinds or public allocation. D10/D13 shared authorized immutable asset manifest and global aggregate memory require V5 approval. Each future adapter must expose validated prepared latency/tail/resource values; state/quality/host tests must travel together. Runtime has accepted legacy lookahead path only. B for full export parity, I for native compiler slice.

## Acceptance fixtures and evidence boundaries

Predetermined thresholds: independent nested branched-gain oracle <=2e-10 abs, sample-offset gain/mix ramps, 73/257 unequal blocks bit equality, bypass, invalid batch/input atomicity, reset/silence. Seven rates 44.1/48/88.2/96/192/384/768k x mono/stereo. Independent unequal-path small-impulse test 2*x at ceil(.001Fs), bypass exactly x same time, tolerance1e-12; serial two limiters latency sum, delay tail distinct. Serial fixture compares five real modules with automation/bypass sample bits to historical BlockChain; each existing registry default tested individually, V1 gain/delay/chorus Stage reference. Native test also rejects cyclic/forward refs, wrong arity/role, missing/duplicate modules, channel/rate, edge/node/module overflow. Existing tests not weakened. Mutants change merge sum to subtract and remove compensation; require exit42 and exact GOLDEN_AUDIO_MISMATCH graph_parallel/graph_latency marker. Native CMake adds three good +two defect tests. Node tests use actual normalized project and parameter IDs, compare generated plan fixture byte-for-byte. In connector JS runtime the exact pure topology compiler passed deterministic order/reordering and 11 invalid edits before commit (no Node module integration or native execution claimed from this). Full native/Node CI exact SHA required. No source generator/export template edits, no packaged graph preview or CLAP/VST3/standalone/AUv2 host proof; existing serial export tests remain unchanged. Next vertical checkpoint after review: agree graph/project version and state/parameter ordering with V5/export owners, connect generated plan to actual preview and each existing native wrapper, state/reopen and native graph host goldens, negotiate reported latency/tail, resource inventory. Native standalone test binary is NOT exported standalone plugin. No accepted V claims or develop promotion.



---

## Engineering checkpoint source: packages/project-engine/W05-01-MEASUREMENT.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# W05.01 — Offline Audio Playground measurement protocol

Baseline: consolidated Windows alpha d795381. This contract describes the existing offline analyzer and its independent verification, not a live meter or a new DSP engine.

- Accepted baseline audition: PCM16 mono/stereo WAV, 44.1/48/96 kHz, up to 30 seconds and 12 MiB. Expanded import is a separate pending W05 candidate; no expansion is assumed accepted here.
- A/B playback compares decoded dry/wet PCM with the same format, frame count and shared playhead. The monitor crossfade is 10 ms. RMS matching attenuates the louder path only, with a -80 dBFS RMS floor and 40 dB maximum difference. Display measurements are taken before monitor-only gain.
- Latency compensation is not implemented in the baseline. Do not assert time-aligned plugin output when latency is nonzero.
- Per-channel sample peak is max(abs(x)); RMS is sqrt(sum(x*x)/N); dBFS uses 20*log10(amplitude), with silence represented as null. Full-scale counts are sample-domain counts, not true peak.
- Stereo correlation is the normalized inner product; null for mono or zero-energy channel. Waveform buckets cover contiguous, nonoverlapping source intervals, reporting min/max.
- Spectrum: selected frame offset, default 4096-point FFT; supported sizes 256/512/1024/2048/4096. Periodic Hann window over available samples (rectangular for fewer than three), zero padding, coherent-gain normalization by sum(window). One-sided amplitude doubles interior bins but not DC or Nyquist. Bin frequency k*sampleRate/FFTSize. No claim of continuous spectrum, calibrated transfer function, LUFS, true peak, realtime CPU usage or device telemetry.
- Independent tests use analytic DC/Nyquist/sinusoidal/impulse fixtures and a direct complex DFT oracle for off-bin tones and short windows, plus invalid input and stereo energy checks. Test results and exact SHA must be linked on #10 before acceptance.

Future latency compensation must use verified native latency metadata, compare an impulse through dry and wet paths, specify length/truncation semantics, and preserve unmodified source measurements. Real-time telemetry needs separate permission, device selection, throttling and allocation-free native transport.



---

## Engineering checkpoint source: packages/project-engine/W07-01-RECOVERY.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# W07.01 — Project restore points and corruption recovery

Base: develop ea028141e93bc029cce458f35bc4dababdf4f3f0 plus C1.01 afc529a (track/creator-project-system, fast-forwarded unchanged). Scope: PROJECT-004 (partial: save-time restore points and crash/interrupted-save recovery; no timed autosave) and PROJECT-008 (partial: backup and corruption recovery; no new migrations). Existing V1/V2 formats and validators unchanged; no new project fields or IDs.

Design: `project-recovery.cjs` wraps the C1.01 store (validated, size-bounded, same-directory temp, fsync, rename without unlink fallback). It adds a Windows retry for transient EPERM/EACCES/EBUSY on rename and POSIX directory fsync. Save validates first, keeps the valid on-disk version as a restore point, records the new version as a restore point before the atomic replace (so an interrupted save stays recoverable), then replaces the file. If writing the restore point fails, the save is aborted and the project file is not touched. Open never writes: a damaged, truncated, non-UTF-8 or wrong-schema file returns the valid restore points. If the newest restore point is newer than the file and its content differs, open offers it as an interrupted save. Restore verifies the restore point (schema plus SHA-256 in its name), keeps the current file (valid: as a restore point; damaged: byte copy in quarantine, max 2 MiB), then replaces atomically. Restore points are canonical project bytes, so module, layout and native parameter IDs round-trip unchanged.

Storage and retention: `<userData>/recovery-v1/<sha256(project path)>/`. Each project keeps the 10 newest restore points and the 2 newest quarantined files. At most 32 project folders are kept; the least recently written are pruned. Pruning unlinks only regular files matching the app's own name patterns and removes folders with non-recursive rmdir, so foreign files and anything outside the root are never deleted. Recovery folders that are links are refused.

IPC: `project:save` and `project:open` keep their dialog-only paths. `project:open` now returns `{status:'ok',project,newerRevision?}` or `{status:'recovery',error,revisions}`. New `project:revisions()` takes no arguments. New `project:restore(id)` takes only a restore-point ID that must match `^\d{15}-[0-9a-f]{64}$`, for the project selected in the last dialog. The renderer never supplies a path.

Evidence: `tests/project-recovery.test.cjs` (truncated, invalid JSON, wrong schema version, invalid UTF-8, empty file, failed rename, failed temp write, failed restore-point write, transient and permanent Windows-style EPERM, corrupt and altered restore points, revision, quarantine and folder retention, path escape IDs, linked recovery folder). `qa/recovery.cjs` is a real Electron run: create, save twice, quit, truncate, relaunch, open, restore with identical IDs, a simulated interrupted save with an orphan temp file, then relaunch again. It runs in the desktop-qa workflow after the designer acceptance.

Limitations: there is no timed autosave or restore point before AI or destructive in-app edits yet. Restore points are not taken for edits outside Save. There is no hostile-filesystem race protection beyond C1.01. No power-loss guarantee on Windows (directories cannot be fsynced there). Retention is count-based, not size-based: projects are capped at 1 MB and quarantined files at 2 MiB, so the worst case is about 32 × (10 × 1 MB + 2 × 2 MiB). Restore points contain the project only; there are no assets in the current schema. No V claims.



---

## Engineering checkpoint source: packages/template-engine/LICENSE-TEMPLATES.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# Bundled template license

The bundled template content in `packages/template-engine/templates/` (manifests, parameter
defaults and layouts) is dedicated to the public domain under
[CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/).

Plugins and projects you build from these templates are yours. You may use, modify and sell
them without attribution or restriction from the template authors.

This dedication covers only the bundled template content. It does not license the CHIPDIP
application, its source code, its native DSP engine or any third-party SDK; those keep their
own terms.



---

## Engineering checkpoint source: qa/A2-01-DESKTOP-QA-REPAIR.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# A2.01 — desktop QA correction, owner workflow review required
Base ea028141e93bc029cce458f35bc4dababdf4f3f0; parent d5bbaf23910a0be46b554ec9747c4c341d7285e1. V4 AI-001/002/005/008, UI-001/002/014, PROJECT-002/009, QA-004. No workflow or production renderer edits. Actual direct Ollama only, no provider substitution. Windows failure 147225932275 PowerShell parser for mixed shell; Linux 147225932689 15s timeout and earlier port conflict, causality unresolved. Test observes real terminal result with bounded 500s deadline (provider 240s x up to two attempts); fail on error. Use generated ID (not predetermined gain-1), create layout after applying draft, strict exact module count/order/values/input tone, initial -6dB render, real Home key changes bound value then exact -12 numeric edit, check restored native measurement after relaunch. Keep all original assertions/tolerances except invalid fixed ID and unreliable range-step assumption, strengthen exact -12 and real native initial/restored audio. Existing designer untouched. This does not fix service startup and CI workflow remains known red until reviewed. Required separate authorization: repair ONLY existing A2 service setup with explicit OS shell steps, pinned/local-only Ollama, readiness and model checks; do not weaken original QA or add macOS runs. No new V claims.



---

## Engineering checkpoint source: qa/A6-01-SYNCHRONIZED-AB.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# A6.01 synchronized PCM monitor
Base ea028141e93bc029cce458f35bc4dababdf4f3f0. Original native WAV path preserved. Two sample-aligned Web Audio buffer sources scheduled on one clock, 10 ms complementary linear ramps; during ramp further switches ignored. RMS match attenuates louder rendered PCM to quieter level, no boost; silence disables match. RMS is not perceptual LUFS; processing latency not compensated; raw preview/export data unchanged. Individual dry/wet player controls remain raw. Tests cover actual PCM, mono/stereo rates, malformed input, real Electron import and buttons, OfflineAudioContext sample-level oracle (<2e-5), adjacent jump bound for fixture (<.01), match error <1e-12, 0.501 PCM LSB tolerance. No physical hardware or all-signal click-free claim. CI pending. AUDIO-001 P->P; no new V. No workflow edits.



---

## Engineering checkpoint source: qa/offline-test/LINUX_ISOLATION.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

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


---

## Engineering checkpoint source: qa/offline-test/WINDOWS_ISOLATION.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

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


---

## Engineering checkpoint source: qa/production/R4-01-ARTIFACT-EVIDENCE.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# R4.01 — Offline artifact byte verification
Base ea028141e93bc029cce458f35bc4dababdf4f3f0; V4 planning 03ecf86eccf4490524ab7e9d8bd182dd22c40a85, EXPORT_PIPELINE.md, TEST_PLAN.md, SECURITY.md. DIST-003 P -> P; QA-009/DIST-004/005 B -> B. Supplement existing resource-integrity.cjs: verify a selected unsigned archive or installer against an independently supplied exact candidate digest and byte count. No package creation, installation, SDK resolver change, signing, update mechanism, networking or release. Streaming 64 KiB buffer, 8 GiB upper bound (implementation decision, not approved installer target size), regular file checks and pre/post identity checks. Expected record is data only; hash matches do not authenticate origin. No bundle recursion or executable loading. Trusted local QA paths only, not renderer IPC; parent symlinks/hostile filesystem races are not completely excluded. On Windows file symlink test may exercise junction instead; report limitation. Six synthetic Node tests discovered via existing test glob; actual CI pending. No real installer retained or verified. No V claims.



---

## Engineering checkpoint source: qa/production/R4-02-STANDALONE-ARCHIVE.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# R4.02 — Owned standalone unsigned archive smoke
Base ea028141e93bc029cce458f35bc4dababdf4f3f0; parent R4.01 f247e6d4fd319f378a07fe53d97ae2ad40ee14a6; V4 EXPORT_PIPELINE.md/TEST_PLAN.md/REQUIREMENTS.md. Independent development packaging test only. Existing exportSource generates one stereo gain executable, Release, physical audio OFF. Build in temporary directory; package executable + original generated manifest + exact checked-out SHA, target, sizes, hashes, CMake version and build/configure log hashes. Reuse R4.01 verifyArtifact, reject a one-byte tamper, delete build/source/staging, extract owned ZIP into relocated temporary directory, independently compare member bytes, run native --self-test from unrelated cwd and measure -6 dB within 0.002 dB (printed RMS precision). No external artifact imports, signing, publication, workflow edits or persistent package output. CI logs archive/member digests, but archive is intentionally removed and not retained. No full desktop installer, GUI, physical audio, network isolation, clean system install/uninstall, reproducibility across builds or license/SBOM acceptance. A4/A5 own desktop packaging and platform evidence; no manual dispatch by this lane. DIST-003 P -> P; EXPORT-006/010 P -> P; QA-009/DIST-004/005 B -> B. CI pending, no V claim.



---

## Engineering checkpoint source: qa/production/R4-03-WINDOWS-INSTALLER.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# R4.03 — Windows-only unsigned physical-test installer

Owner authorization: dedicated Windows-only packaging workflow on track/production-distribution. Source pinned to accepted develop ea028141e93bc029cce458f35bc4dababdf4f3f0; distribution parent bc95c15888b08784e58a6f27236c8519cfe5f470. The workflow's own commit identifies the packaging recipe, not the application source. Existing workflows and test thresholds remain byte-identical; ordinary branch regression workflows still run with their existing scope. No macOS manual dispatch, signing, publishing, external hosting or paid-resource provisioning.

The dedicated job uses the existing Windows runner, Node 22, npm lockfile, native build, complete existing npm test suite and electron-builder NSIS target. It verifies the packaged application's x64 PE machine field (the NSIS bootstrap itself may be x86), installer NotSigned status, exact byte count and SHA-256, and retains EXE plus evidence privately for seven days. Tests must pass before upload. No production release, clean-install/uninstall, physical-device or DAW acceptance is implied. Artifact is intended for the owner's private physical test. The source pin must be changed only by reviewed authorization for a subsequent accepted draft. Do not merge the dedicated workflow into develop without V5 review.

Pin update (2026-12-12, W08): the owner explicitly approved, in their own words relayed by the coordinator, moving the source pin from ea028141e93bc029cce458f35bc4dababdf4f3f0 to the merged Phase 1 integration code (c62d0c0 or later). On track/phase1-windows-integration only, CHIPDIP_SOURCE_SHA and the checkout ref now name 1edc275df489095f060da7c6a0c4164884d29b4b: the merge of production-distribution, A1, A2, A3, A6, W05 and W07 on develop ea02814. The trigger also lists track/phase1-windows-integration. The workflow commit that carries this pin is a later commit; it identifies the recipe, not the application source. develop is unchanged. Still unsigned, development-only and unpublished.



---

## Engineering checkpoint source: tests/fixtures/bc09/historical/README.md

Source: `252eda07cbe7ae0979ed7c1d4d2a6835623a989c`.

# Historical native state fixtures
Capture from exact, immutable exporter checkouts: V1 b32a9c5 (accepted develop), V2 5a10106 (foundation scratch), V3 32aac3a (EQ scratch). The read-only historical capture workflow builds original generated code and calls the actual CLAP state.save, VST3 IComponent::getState and AUv2 ClassInfo API. It emits original bytes (including complete AU binary plist), SHA-256, exact commit, identity, subtype and host API; the output must agree with independent ABI expectations. Do not check in fabricated bytes. On successful capture, review the artifact/log provenance, check in the nine raw blobs and their manifest, then make migration hosts read and hash-check those files. V2/V3 scratch captures are not claims of released production builds. This directory currently contains no captured blobs until the runner executes. No workflow writes repository contents.

The migration generator verifies every checked-in SHA-256 and source pin. On integration, develop, main, or with CHIPDIP_REQUIRE_HISTORICAL=1, missing blobs are fatal. Scratch runs explicitly report synthetic-only status. AU migration reads the complete original ClassInfo plist; native processor payload is also compared against the independent serializer. The VST3 captured binary is the actual VST3 export inside the AU bundle, and the manifest must record its AU-export identity accurately.



# Part IV — Current GitHub engineering assignments and later contracts


---

## GitHub task #8: Windows consolidation and physical acceptance

Source: https://github.com/godthefather1952/chipdip/issues/8

State at retrieval: open.

- [x] Confirm expanded source 8f05be25dd49b2b7370c2a79d87051f3cefb49cd: 19 workflows / 52 successful jobs, one owner-deferred AUv2 job.
- [x] Verify [expanded Windows installer](https://github.com/godthefather1952/chipdip/actions/runs/49014449829/artifacts/16633569324), recipe c2a2a81a08c72aa9b84a4052c2f7697afdd31040: 20 workflows / 53 successful jobs, one deferred AUv2 job.
- [x] Independently hash downloaded ZIP and EXE; manifest, source, recipe and size match. ZIP d0239633efef48520c8b55044a48f16a7b8f84dcb2357da5694bb8f8856a9a81; EXE 80f01878e7abb7adf74d34032be429ba92af353012506302b0b485dd0fb72361. Expires 2026-12-19.
- [x] Update [evidence](https://github.com/godthefather1952/chipdip/blob/track/phase1-evidence-8f05be2/docs/phase1-evidence-ledger.md) and [DAW test guide](https://github.com/godthefather1952/chipdip/blob/track/phase1-evidence-8f05be2/docs/daw-acceptance-script.md), evidence commit 615650b.
- [ ] Record actual Windows installation and FL Studio acceptance; no promotion until separately approved.

Prior fallback run 49003801657 preserved. Unsigned private development build. Main/develop unchanged.


---

## GitHub task #9: Creator Beta | integrate the editor, graph, audio and export

Source: https://github.com/godthefather1952/chipdip/issues/9

State at retrieval: open.

- [ ] Repair A8 hit testing and A10 vector failures (isolated candidates committed; CI pending):
  - A8 [985e44b](https://github.com/godthefather1952/chipdip/commit/985e44b32fe71d6371eaf60d873884d2ad15c03a), [desktop QA](https://github.com/godthefather1952/chipdip/actions/runs/49016265507). CSS containment and two-width add/remove tests; original DSP-051 scenario preserved.
  - A10 [63be6dd](https://github.com/godthefather1952/chipdip/commit/63be6dd06adc9f21bcadedfa3b7904563b6d20f3), [regression](https://github.com/godthefather1952/chipdip/actions/runs/49016148150), [VST3 export](https://github.com/godthefather1952/chipdip/actions/runs/49016148115). Exact nine-parameter fixture header, zero-band unity reference instead of unsupported scalar Stage. No production algorithm or tolerance changed. Windows build-cancel failure in historical run also needs recheck.
- [ ] Combine A9/A12 with legacy-compatible delay after repairs verified; inspect shared native/desktop contracts.
- [ ] Persist W02 graph and compare preview with exported audio; 8ecb31f already ancestor of c621135.
- [ ] Wire W04 validated proposals and integrate W06 independent CC0 template copies with layout v3.
- [ ] Complete device, MIDI, history, UI and Code Studio workflows.
- [ ] Audit all 107 Phase 2 rows against integrated Windows evidence.

Expanded fallback source 8f05be2; [continuation](https://github.com/godthefather1952/chipdip/blob/track/phase1-evidence-8f05be2/docs/phase1-continuation.md). Reuse #6 for catalog history. No workflow edits in repairs, no macOS runs, no develop/main promotion. Candidates not accepted until relevant jobs actually pass.


---

## GitHub task #10: Intelligence | reference safety, measurements and DSP acceptance

Source: https://github.com/godthefather1952/chipdip/issues/10

State at retrieval: open.

- [ ] Combine consent policy and owned impulse profiles with tested creator source
- [ ] Verify SEC-009 before HOST-005. Keep external execution disabled until approved
- [ ] Test measurement repeatability, preset provenance and retrieval
- [ ] Evaluate matching on held-out fixtures and independently hosted exports
- [ ] Verify all 60 permanent DSP IDs. Audit 77 Phase 3 rows including optional exclusions

Track exact commits, run URLs, failed and skipped checks. Separate platform deferrals from verified results. Keep main and develop unchanged.


---

## GitHub task #11: Wave AD–AO | Intelligence Lab + Canva/Figma-style native designer

Source: https://github.com/godthefather1952/chipdip/issues/11

State at retrieval: open.

Owner-authorized dedicated engineering wave (2026-12-13). Extends #10 (Intelligence) and #9 (Creator), not a replacement for those acceptance ledgers. Goal: authorized reference audio/visual analysis → independently implemented editable DSP + original GUI → measured comparison → native offline export.

Baseline: Windows wave 2 252eda07 (19/19 scoped workflows), intelligence 1e352080/d86d4efd/d9d098db, designer ada6b74e/73c57fa1/24caf966/7cc23a3a. Verify exact heads and ancestry before work. Existing security gates, DSP IDs, automation, saved-project compatibility, no paid services, no main/develop changes without accepted integration. Ownership may be reassigned flexibly; serialize edits to shared contracts and use isolated branches. No unauthorized binaries, private audio uploads, proprietary extraction, license bypass, or claim of exact reconstruction.

Intelligence: AD secure hosting; AE parameter discovery/sweeps; AF profiling; AG reconstruction; AH matching.
Visual: AI layout schema; AJ assets/type; AK controls; AL meters; AM screenshot-to-layout; AN grouping/styles/components; AO native parity.
AD, AE fixture-only, AF analytic fixtures, AH offline, AI schema and AO baseline tests may begin concurrently. AG/AM offline prototypes may start against existing validated schemas; production integration depends on prerequisite contracts. No arbitrary binary execution until hostile owned-fixture containment evidence and approval. Every child issue must show implementation SHA, exact test run URLs, limits and remaining gates; do not count issue creation as code or passing CI. Use one consolidated CI run per compatible integration checkpoint; don't rerun green jobs unnecessarily. Windows MVP first; platform deferrals explicit. No final release before physical DAW acceptance.

## Child task checklist
- [ ] #12 — AD Secure external hosting
- [ ] #13 — AE Parameter discovery and sweeps
- [ ] #14 — AF Audio profiling
- [ ] #15 — AG AI reconstruction
- [ ] #16 — AH Accuracy scoring
- [ ] #17 — AI Layout schema
- [ ] #18 — AJ Assets and typography
- [ ] #19 — AK Advanced controls
- [ ] #20 — AL Live displays
- [ ] #21 — AM Screenshot-to-interface
- [ ] #22 — AN Groups and styles
- [ ] #23 — AO Native parity


---

## GitHub task #12: AD — Secure external plugin hosting

Source: https://github.com/godthefather1952/chipdip/issues/12

State at retrieval: open.

Parent wave #11.

**Priority / readiness:** P0 — security foundation; start now.

**Implementation scope:** Extend the existing trusted host and I1 reference-policy contract. Implement isolated worker lifecycle, verified binary identity/consent, bounded IPC, watchdog, crash containment, per-OS filesystem/network/process/resource restrictions and cleanup. Windows first, Linux test path; macOS deferred explicitly.

**Dependencies / reuse:** #10; d86d4efd; SEC-009 before HOST-005.

**Acceptance:** No arbitrary external binary execution until hostile owned-fixture tests demonstrate filesystem/network denial, child process containment, CPU/RAM caps, timeout, crash recovery and fail-closed consent. Report exact per-OS evidence; no sandbox claim from process separation alone.

**Execution:** use isolated track branch from verified relevant checkpoint; coordinate shared schema/native files, preserve existing tests, use exact commit + workflow/job evidence, no duplicate CI, no paid resources or release/promotion without existing gates. Task remains open until relevant acceptance is demonstrated.


---

## GitHub task #13: AE — Automated DSP parameter discovery and sweeps

Source: https://github.com/godthefather1952/chipdip/issues/13

State at retrieval: open.

Parent wave #11.

**Priority / readiness:** P0 — fixture-only work start now.

**Implementation scope:** Enumerate documented host parameter IDs, units, normalized ranges/defaults, flags and program metadata; build bounded deterministic sweep planner with reset/warmup/repeat, stepped and continuous handling, cancellation and stable manifests. Use only owned fixtures until AD passes.

**Dependencies / reuse:** #10; AD for external execution.

**Acceptance:** Golden fixtures with continuous/stepped/read-only/hidden parameters; validate bounds and stable IDs, independent oracle for parameter-response mapping, repeatability and cancellation. No state extraction or license bypass.

**Execution:** use isolated track branch from verified relevant checkpoint; coordinate shared schema/native files, preserve existing tests, use exact commit + workflow/job evidence, no duplicate CI, no paid resources or release/promotion without existing gates. Task remains open until relevant acceptance is demonstrated.


---

## GitHub task #14: AF — Advanced audio behavior profiling

Source: https://github.com/godthefather1952/chipdip/issues/14

State at retrieval: open.

Parent wave #11.

**Priority / readiness:** P0 — analytic fixtures start now.

**Implementation scope:** Extend existing owned impulse profile to frequency/phase/group delay, latency, tail, stereo crossfeed, gain curves, compression attack/release, harmonic distortion, modulation rate and time variation. Include sampling limits, provenance and repeat statistics.

**Dependencies / reuse:** #10; 1e352080; AE for automated acquisition; AD for external plugins.

**Acceptance:** Independent analytic oracles for EQ, compressor, clipper, delay and modulation at multiple sample rates/block sizes; reject clipped, silent or invalid captures; report uncertainty and distinguish observations from inference.

**Execution:** use isolated track branch from verified relevant checkpoint; coordinate shared schema/native files, preserve existing tests, use exact commit + workflow/job evidence, no duplicate CI, no paid resources or release/promotion without existing gates. Task remains open until relevant acceptance is demonstrated.


---

## GitHub task #15: AG — AI multi-stage DSP reconstruction

Source: https://github.com/godthefather1952/chipdip/issues/15

State at retrieval: open.

Parent wave #11.

**Priority / readiness:** P1 — offline prototype can start.

**Implementation scope:** Use measured feature vectors to propose bounded, editable chains from approved DSP registry; fit topology and parameters using local deterministic optimization and optional local OpenCode/Ollama structured proposals; retain manual review and confidence/limitations.

**Dependencies / reuse:** AF/AH; AD only for external references; #10.

**Acceptance:** Recover known held-out synthetic gain+EQ+dynamics chains within declared error targets, compare to dry and simple-fit baselines, enforce stable registry IDs, validate malformed proposals and export candidate with no provider dependency.

**Execution:** use isolated track branch from verified relevant checkpoint; coordinate shared schema/native files, preserve existing tests, use exact commit + workflow/job evidence, no duplicate CI, no paid resources or release/promotion without existing gates. Task remains open until relevant acceptance is demonstrated.


---

## GitHub task #16: AH — Reference sound matching and accuracy scoring

Source: https://github.com/godthefather1952/chipdip/issues/16

State at retrieval: open.

Parent wave #11.

**Priority / readiness:** P0 — offline start now.

**Implementation scope:** Extend owned-gain-fit and owned-match into common bounded metrics and reproducible optimization: latency alignment, relative RMS/L2, spectral deviation, transient/envelope error and held-out evaluation. Preserve raw audio and explicit provenance.

**Dependencies / reuse:** #10; d9d098db; AF for richer measurements.

**Acceptance:** Separate training and held-out inputs by content hash; reject invalid/silent inputs, synthetic golden and deliberately wrong fits; demonstrate improvement over dry baseline, report limitations and scores per metric; validate native export independently.

**Execution:** use isolated track branch from verified relevant checkpoint; coordinate shared schema/native files, preserve existing tests, use exact commit + workflow/job evidence, no duplicate CI, no paid resources or release/promotion without existing gates. Task remains open until relevant acceptance is demonstrated.


---

## GitHub task #17: AI — Expanded visual layout schema

Source: https://github.com/godthefather1952/chipdip/issues/17

State at retrieval: open.

Parent wave #11.

**Priority / readiness:** P0 — shared contract foundation; start now.

**Implementation scope:** Design next version of canonical layout schema with stable element IDs distinct from parameter bindings, decorative elements, bounded styles, optional groups and asset references. Define migration from v1–3, deterministic serialization, export capability negotiation; preserve automation IDs.

**Dependencies / reuse:** #9; 73c57fa1; prerequisite for AJ/AK/AL/AN.

**Acceptance:** Round-trip legacy fixtures byte/semantic compatibility, malformed/oversized schema rejection, unique IDs and bound controls, layout-only DSP invariance, explicit unsupported-native-feature warnings; approve contract before consumers depend on new fields.

**Execution:** use isolated track branch from verified relevant checkpoint; coordinate shared schema/native files, preserve existing tests, use exact commit + workflow/job evidence, no duplicate CI, no paid resources or release/promotion without existing gates. Task remains open until relevant acceptance is demonstrated.


---

## GitHub task #18: AJ — PNG/SVG assets and custom typography

Source: https://github.com/godthefather1952/chipdip/issues/18

State at retrieval: open.

Parent wave #11.

**Priority / readiness:** P1 — isolated asset prototype now.

**Implementation scope:** Implement project-local asset manifest, hashes, size/dimension limits, raster decoding, safe SVG subset or rasterization, licensed fonts and deterministic fallbacks. No remote loads, embedded scripts, external references or unsafe path traversal. Support backgrounds and decorative image/text elements.

**Dependencies / reuse:** AI layout contract; AO native export; #9.

**Acceptance:** Test malicious SVG/path traversal/oversize rejection, missing asset fallback, save/reopen and portable packaging, offline native render evidence; no copyrighted asset redistribution without rights.

**Execution:** use isolated track branch from verified relevant checkpoint; coordinate shared schema/native files, preserve existing tests, use exact commit + workflow/job evidence, no duplicate CI, no paid resources or release/promotion without existing gates. Task remains open until relevant acceptance is demonstrated.


---

## GitHub task #19: AK — Advanced knobs, buttons, switches and faders

Source: https://github.com/godthefather1952/chipdip/issues/19

State at retrieval: open.

Parent wave #11.

**Priority / readiness:** P1 — component geometry prototype now.

**Implementation scope:** Expand reusable original controls with style variants, rotary arc, horizontal/vertical faders, switches/toggles and buttons only where parameter semantics support them. Keyboard accessibility, hover/focus states and bounded gesture mapping.

**Dependencies / reuse:** AI; AO; 7cc23a3a; #9.

**Acceptance:** Verify pointer and keyboard gestures, stepped/continuous semantics, automation/state round-trip, no DSP changes from visual edits, native host interaction at multiple scales.

**Execution:** use isolated track branch from verified relevant checkpoint; coordinate shared schema/native files, preserve existing tests, use exact commit + workflow/job evidence, no duplicate CI, no paid resources or release/promotion without existing gates. Task remains open until relevant acceptance is demonstrated.


---

## GitHub task #20: AL — Live meters, waveform and spectrum components

Source: https://github.com/godthefather1952/chipdip/issues/20

State at retrieval: open.

Parent wave #11.

**Priority / readiness:** P1 — offline components can start.

**Implementation scope:** Build original meter/waveform/spectrum components using existing measurement oracles. Define bounded throttled telemetry from native DSP with no callback allocations, locks or UI work; separate offline and live readouts.

**Dependencies / reuse:** AI; existing W05 measurement work; AO; #9.

**Acceptance:** Calibrated peak/RMS and FFT fixtures; stereo and silence cases, bounded update rate, no RT allocations and stress test; native host rendering and accurate labels; no simulated data presented as live.

**Execution:** use isolated track branch from verified relevant checkpoint; coordinate shared schema/native files, preserve existing tests, use exact commit + workflow/job evidence, no duplicate CI, no paid resources or release/promotion without existing gates. Task remains open until relevant acceptance is demonstrated.


---

## GitHub task #21: AM — AI screenshot-to-editable-interface generation

Source: https://github.com/godthefather1952/chipdip/issues/21

State at retrieval: open.

Parent wave #11.

**Priority / readiness:** P1 — offline layout prototype now.

**Implementation scope:** Accept user-authorized screenshot, derive normalized geometry and semantic candidates via local vision or manual annotation fallback, produce bounded validated layout with original styling and explicit unknown bindings. User reviews before applying; no external upload by default.

**Dependencies / reuse:** AI, AJ, AK, AN for full fidelity; local model capability gate; #9.

**Acceptance:** Synthetic screenshot/annotation corpus with bounding-box overlap and binding accuracy metrics, reject unknown controls and unsafe assets, preserve original project on rejection, test editable output and native capability warnings. No claim of pixel-perfect or proprietary graphic cloning.

**Execution:** use isolated track branch from verified relevant checkpoint; coordinate shared schema/native files, preserve existing tests, use exact commit + workflow/job evidence, no duplicate CI, no paid resources or release/promotion without existing gates. Task remains open until relevant acceptance is demonstrated.


---

## GitHub task #22: AN — Persistent groups, styling and reusable components

Source: https://github.com/godthefather1952/chipdip/issues/22

State at retrieval: open.

Parent wave #11.

**Priority / readiness:** P1 — editor prototype now.

**Implementation scope:** Add nested bounded groups, names, transforms within supported geometry, style tokens, reusable component presets and instance overrides. Integrate layers, selection, undo/redo, copy/paste, persistence and validation; avoid cycles and ambiguous bindings.

**Dependencies / reuse:** AI; AJ/AK as applicable; AO; #9.

**Acceptance:** Round-trip nested groups and component variants, undo/redo and migration, reject cycles and invalid refs, no accidental parameter ID changes, native flattening or supported representation tested.

**Execution:** use isolated track branch from verified relevant checkpoint; coordinate shared schema/native files, preserve existing tests, use exact commit + workflow/job evidence, no duplicate CI, no paid resources or release/promotion without existing gates. Task remains open until relevant acceptance is demonstrated.


---

## GitHub task #23: AO — Native visual export parity and DAW verification

Source: https://github.com/godthefather1952/chipdip/issues/23

State at retrieval: open.

Parent wave #11.

**Priority / readiness:** P0 — existing-control baseline start now.

**Implementation scope:** Build canonical export capability matrix and screenshot/geometry/gesture comparison for desktop vs generated native CLAP/VST3/standalone Windows first. Extend adapters as new elements stabilize; use explicit fallback or reject unsupported exports, never silently omit.

**Dependencies / reuse:** #8 #9; AI/AJ/AK/AL/AN for expanded parity.

**Acceptance:** Existing knob/fader baseline plus each new element golden render, scaled host interaction, bound parameter automation/state, offline standalone/plugin execution, no DSP changes; physical FL Studio acceptance recorded separately; AU/macOS deferred explicitly.

**Execution:** use isolated track branch from verified relevant checkpoint; coordinate shared schema/native files, preserve existing tests, use exact commit + workflow/job evidence, no duplicate CI, no paid resources or release/promotion without existing gates. Task remains open until relevant acceptance is demonstrated.


---

## Later checkpoint source: packages/project-engine/W01-01-LAYOUT.md

Source: `73c57fa1a212a9b53d39f4fc61e22ce351147f8f`.

# W01.01 — Published layout capability contract
Baseline: consolidated Windows candidate 252eda0. Existing project-engine layout.cjs is the canonical validator; export-engine/layout.cjs is the native planner. This contract describes their current behavior, not a new schema or proof of full host parity.

- Layout versions 1 and 2 use fixed 96×100 control boxes. V1: one value binding per module, up to 16 controls, width 320–1200, height 240–800. V2 project layout versions 2/3: up to 96 unique parameter bindings, width 320–1200, height 240–1200. V3 has explicit integer w/h: knob 48–400 by 48–400; slider 24–400 by 64–800. Coordinates are integer, whole control within artboard. Background/accent are canonical lowercase #RRGGBB.
- Stable control identity is [moduleId,key] (legacy key=value); parameter IDs resolve from the registry/format. Only knob and slider with real bindings are supported. Duplicate bindings are rejected; duplication may explicitly rebind to a free parameter. Labels are plain bounded strings (1–40 chars after trim, no control characters).
- Paint order follows controls array. V3 true hidden/locked flags persist; hidden controls are omitted with a native preflight warning and not auto-added. Locked is an editor interaction flag. V1/2 hide/lock are view-only. Group selection/move, align/distribute, marquee, keyboard, zoom are editor operations. Persistent groups, multiple artboards, rotation, image/SVG assets, arbitrary fonts, per-control style fields and live meters are not supported; no silent omission.
- V2/V3 export planner appends unbound parameters as native knobs using bounded placement. It may expand the native canvas to fit; saved geometry stays unchanged. Native export is not an exact screenshot. Current Windows CLAP/VST3 and Linux native hosts have knob/slider coverage; macOS not established in this wave.
- Consumers must use validated data-only transactions and native capability checks. AI proposes supported controls, never HTML/SVG/C++; components may vary size and global theme using canonical fields only. Use layoutPlan to inspect exported geometry and warnings. Project state and automation IDs cannot change from layout-only operations.
- Any new persistent grouping or new control kinds/style fields needs schema and native-owner review before allocation. Preserve legacy fixtures and measure DSP before/after layout changes.



---

## Later checkpoint source: packages/project-engine/W05-01-MEASUREMENT.md

Source: `4a6346bba783087a1086f0d06c64dab883fb10d3`.

# W05.01 — Offline Audio Playground measurement protocol

Baseline: consolidated Windows alpha d795381. This contract describes the existing offline analyzer and its independent verification, not a live meter or a new DSP engine.

- Accepted baseline audition: PCM16 mono/stereo WAV, 44.1/48/96 kHz, up to 30 seconds and 12 MiB. Expanded import is a separate pending W05 candidate; no expansion is assumed accepted here.
- A/B playback compares decoded dry/wet PCM with the same format, frame count and shared playhead. The monitor crossfade is 10 ms. RMS matching attenuates the louder path only, with a -80 dBFS RMS floor and 40 dB maximum difference. Display measurements are taken before monitor-only gain.
- Latency compensation is not implemented in the baseline. Do not assert time-aligned plugin output when latency is nonzero.
- Per-channel sample peak is max(abs(x)); RMS is sqrt(sum(x*x)/N); dBFS uses 20*log10(amplitude), with silence represented as null. Full-scale counts are sample-domain counts, not true peak.
- Stereo correlation is the normalized inner product; null for mono or zero-energy channel. Waveform buckets cover contiguous, nonoverlapping source intervals, reporting min/max.
- Spectrum: selected frame offset, default 4096-point FFT; supported sizes 256/512/1024/2048/4096. Periodic Hann window over available samples (rectangular for fewer than three), zero padding, coherent-gain normalization by sum(window). One-sided amplitude doubles interior bins but not DC or Nyquist. Bin frequency k*sampleRate/FFTSize. No claim of continuous spectrum, calibrated transfer function, LUFS, true peak, realtime CPU usage or device telemetry.
- Independent tests use analytic DC/Nyquist/sinusoidal/impulse fixtures and a direct complex DFT oracle for off-bin tones and short windows, plus invalid input and stereo energy checks. Test results and exact SHA must be linked on #10 before acceptance.

Future latency compensation must use verified native latency metadata, compare an impulse through dry and wet paths, specify length/truncation semantics, and preserve unmodified source measurements. Real-time telemetry needs separate permission, device selection, throttling and allocation-free native transport.

## Expanded monitor candidate
Native expanded render reports prepared BlockChain latencyFrames; legacy stages report zero compensation latency (intentional echo is not host latency). Monitor aligns dry [0,N-L) with wet [L,N), recomputes RMS matching over that common interval, and leaves raw audio and pre-monitor measurements unchanged. Clips with unavailable/invalid/excessive latency explicitly remain uncompensated. Native render does not flush a tail. Loop is session-local, shared-clock, minimum 20 ms; hard loop boundaries may click. No persistence of imported paths/audio or live device claim. Save/reopen transport state remains outstanding.



---

# End of consolidated master plan
