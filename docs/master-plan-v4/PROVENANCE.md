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
