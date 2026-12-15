# Ownership

Lanes are disjoint scrolls of work. One owner per lane; the owner is the reviewer for that lane's PRs and the integrator for its wave slice.

| Lane | Scope | Paths | Owner |
|---|---|---|---|
| Integration | Trunk, waves, merge queue, releases | `docs/plan/`, `.github/` | @godthefather1952 |
| DSP | Native stages, catalog, quality gates | `native/src/`, `native/tests/`, `packages/project-engine/module-registry.*` | @godthefather1952 |
| Creator / UI | Desktop shell, designer, layout | `apps/desktop/`, `packages/project-engine/`, `packages/preset-engine/` | @godthefather1952 |
| AI | Providers, proposals, local inference | `packages/ai-engine/`, `config/` | @godthefather1952 |
| Build & Export | CLAP, VST3, AUv2, standalone, SDK pinning | `packages/build-engine/`, `packages/export-engine/`, `native/export/` | @godthefather1952 |
| Intelligence | Safe hosting, profiling, matching | `packages/plugin-intelligence/` | @godthefather1952 |
| QA | Tests, desktop QA, CI matrix | `tests/`, `qa/`, `scripts/`, `.github/workflows/` | @godthefather1952 |
| Security | Boundaries, containment, consent | `SECURITY.md`, `packages/build-engine/*integrity*` | @godthefather1952 |

## Rules

- A PR touching more than one lane needs the owners of each lane to review.
- The integration owner is the single merger; lanes do not merge into `develop` directly.
- Ownership is about review responsibility, not exclusive write access.
- Update this file when a lane gains a second maintainer and mirror it in `.github/CODEOWNERS`.
