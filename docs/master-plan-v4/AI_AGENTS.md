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
