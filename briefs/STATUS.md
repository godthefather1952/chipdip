# Integrator status table — chipdip v5 (opened 2026-12-08)

Base for every lane: accepted develop **ea02814**.
Routine gate: latest run per each of the 18 required workflows on the exact SHA all green, and **48/48** Linux+Windows jobs pass (auv2 macOS skipped by design). macOS routine gating stays deferred by owner decision; manual dispatch is allowed only for Agent 5.

| # | Deliverable | Size | Branch | SHA | CI | Review | State |
|---|---|---|---|---|---|---|---|
| A1 | OpenCode intent fix | M | `track/lane-1-opencode` (exists) | `056b3a6` | — | — | lane live, intent fix unverified |
| A2 | AI-to-desktop end-to-end | M | `track/agent-02-ai-desktop-e2e` | — | — | — | not started |
| A3 | Offline plugin operation | M | `track/agent-03-offline-plugin` | — | — | — | not started |
| A4 | Windows dev package | M | `track/agent-04-windows-package` | — | — | — | not started |
| A5 | macOS MVP evidence (manual only) | M | `track/agent-05-macos-evidence` | — | — | — | not started |
| A6 | Audio Playground A/B | S-M | `track/agent-06-playground-ab` | — | — | — | not started |
| A7 | GRAPH-002 parallel routing | L | `track/agent-07-graph002` | — | — | — | not started |
| A8 | Catalog utilities fixes B/D/E | M | from `track/catalog-utilities-scratch` @ `d3cc1fc` | `d3cc1fc` | — | A, C done; B, D, E open | lane live, review open |
| A9 | DSP-007 + DSP-008 dynamics | L | `track/agent-09-dynamics` | — | — | — | not started |
| A10 | DSP-011 graphic EQ + DSP-SYS-002 | L | `track/agent-10-graphic-eq` | — | — | — | not started |
| A11 | DSP-032/033/031 delays + rotary | L | `track/agent-11-delays-rotary` | — | — | — | not started |
| A12 | DSP-034/035/036 reverbs | L | `track/agent-12-reverbs` | — | — | — | not started |

## Integration order (integrator only)
A8 → A1 → A2 → A3 → A6 → A4 → A9 → A11 → A12 → A10 → A7. A5 is evidence only.

For each: review the diff and contract against `DSP_LIBRARY.md`, reject deviation, merge-only integration on a `*-integration` branch, run the 18/18 + 48/48 gate on the exact SHA, then fast-forward `develop` only when everything is green. After each promotion update `DEVELOPMENT_STATUS.md` (requirement IDs V/I/P/B/N with evidence links) and the 60-catalog mapping (full/partial/missing/supplementary).

## Open blockers for the integrator
1. RESOLVED 2026-12-08: `DSP_LIBRARY.md` (Master Plan V4, 60 modules + DSP-SYS + GRAPH + Shared module gate) is committed at the repo root on this branch, and `briefs/60-catalog-mapping.md` maps all 60 rows to lanes. Baseline counts: 60 rows, 10 `P`, 50 `N`, 0 `V`.
2. RESOLVED 2026-12-08: full Master Plan V4 committed from the owner's zip — `docs/master-plan-v4/` (19 files) plus root `SIMPLIFIED_EXECUTION_PLAN.md`, `ENGINEERING_RULES.md`, `DEVELOPMENT_STATUS.md`. Repo-root `MASTER_PLAN.md`/`ARCHITECTURE.md`/`SECURITY.md` deliberately left at their live versions; promoting the V4 copies is an owner decision (`docs/master-plan-v4/PROVENANCE.md`).
3. `DEVELOPMENT_STATUS.md` now exists at the repo root (V4 snapshot, baseline `9115d37`); every promotion must update it with requirement IDs V/I/P/B/N and evidence links, and it must reach the current SHA.
4. True parallel subagents are not available in this harness, so each brief is meant to be pasted into its own chat/lane by the owner.
