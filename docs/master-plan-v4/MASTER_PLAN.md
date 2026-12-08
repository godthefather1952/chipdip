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
