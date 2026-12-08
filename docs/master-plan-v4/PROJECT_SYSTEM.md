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
