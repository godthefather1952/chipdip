# CHIPDIP — central contribution plan

This is the single entry point for planning and contribution. Everything else links from here. It replaces the scattered briefs as the place to start; the full product scope remains in the Master Plan V4.

## Read in this order

1. **[ROADMAP.md](ROADMAP.md)** — waves, phases and exit gates.
2. **[STATUS.md](STATUS.md)** — verified snapshot: exact trunk SHA, CI evidence, open gates.
3. **[MERGE_QUEUE.md](MERGE_QUEUE.md)** — the ordered queue of branches waiting to land.
4. **[BRANCH_POLICY.md](BRANCH_POLICY.md)** — branch naming, lifecycle and retention.
5. **[BRANCH_INVENTORY.csv](BRANCH_INVENTORY.csv)** — generated map of every branch (SHA, ahead/behind, status).
6. **[requirements.csv](requirements.csv)** — the 284 permanent requirement IDs exported for tooling.
7. **[OWNERSHIP.md](OWNERSHIP.md)** — lane to scope to owner.
8. **[../../CONTRIBUTING.md](../../CONTRIBUTING.md)** — the day-to-day workflow.

Full scope and acceptance criteria: [`../master-plan-v4/`](../master-plan-v4/).

## Operating model

```
main            release-only, tagged
  ▲
develop         integration trunk (default during alpha)
  ▲
wave/<NN>-...   short-lived integration candidate
  ▲
lane/<wave>/... parallel work lanes
  ▲
feat/ fix/ dsp/ docs/   one logical change
```

One trunk. One merge queue. Tag before deleting.

## Golden rules

- **One trunk.** `develop` is the only integration target during alpha. `main` receives tagged releases only.
- **Short branches.** A branch lives for hours to days. If it is older than a wave, it is either merged or archived.
- **One logical change per branch/PR.** Do not mix lanes.
- **Evidence, not estimates.** Status carries an exact SHA and CI run. No percentages, no DAW claims without a gate.
- **Never delete without a tag.** Archive as `archive/<yyyy-mm>/<name>` and tag the checkpoint.
- **Security first.** No arbitrary plugin execution, no secrets in Git, no paid fallback.

## Repository layout

| Path | Purpose |
|---|---|
| `apps/desktop/` | Electron desktop shell |
| `packages/` | AI, build, export, project, preset, intelligence engines |
| `native/` | Shared C++ DSP, exporters and native format tests |
| `tests/`, `qa/`, `scripts/` | Node tests, desktop QA, tooling |
| `.github/workflows/` | CI matrix and packaging gates |
| `docs/master-plan-v4/` | Canonical product plan and requirements |
| `docs/plan/` | This contribution plan |

## Keeping the plan current

Regenerate the machine-readable views after any branch or plan change:

```sh
scripts/branch-inventory.sh
scripts/export-requirements.sh
```

Then update `STATUS.md` and `MERGE_QUEUE.md` with the exact new evidence. A wave is accepted only when its required checks are green on the exact commit and `STATUS.md` records the SHA and run.
