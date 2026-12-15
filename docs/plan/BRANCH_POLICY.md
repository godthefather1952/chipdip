# Branch policy

One trunk, short-lived branches, one merge queue. This policy applies to new work. The 212 existing branches are grandfathered and triaged in [`MERGE_QUEUE.md`](MERGE_QUEUE.md).

## Branch types

| Prefix | Purpose | Branches from | Merges into | Lifetime |
|---|---|---|---|---|
| `main` | Release / tagged checkpoints | — | — | permanent |
| `develop` | Integration trunk | — | — | permanent |
| `wave/<NN>-<theme>` | Wave integration candidate, e.g. `wave/24-creator-beta` | `develop` | `develop` via PR | days |
| `lane/<wave>/<lane>` | Parallel lane, e.g. `lane/24/dsp` | wave | wave | hours–days |
| `feat/<area>/<slug>` | Feature slice | `develop` or wave | `develop` or wave | short |
| `fix/<area>/<slug>` | Bug fix | `develop` or wave | `develop` or wave | short |
| `dsp/<id>-<slug>` | DSP module work | wave | wave | short |
| `docs/<slug>` | Docs and plan | `develop` | `develop` | short |
| `evidence/<shortsha>` | Immutable CI/evidence snapshot | any commit | **never** | permanent |
| `archive/<yyyy-mm>/<name>` | Retired branches | tag | never | permanent |
| `hotfix/<slug>` | Urgent production fix | `main` | `main` + `develop` | short |

## Naming rules

- Lowercase, hyphen-separated, ASCII.
- State the lane and the outcome: `feat/ui/selection-accessibility`, not `w01-selection-accessibility-scratch`.
- No `scratch`, `integration`, `new`, `final` or dates in active names. Use `evidence/` or `archive/` for snapshots.
- Reference the requirement ID where it maps to one: `dsp/d10-partitioned-convolution`.

## Lifecycle

1. Create from the current trunk (or the active wave), never from another lane.
2. Commit in small, tested increments with `type(scope): summary`.
3. Open a PR early as a draft; link the issue and requirement IDs.
4. Rebase on the trunk before merge; never force-push a shared branch.
5. Merge via PR after the required checks pass.
6. Delete the branch after merge. For unmerged work that must be kept, tag it and move it to `archive/`.

## Protection

`develop` and `main` must be protected once the plan lands:

- Require a pull request and one review.
- Require the CI checks that apply to the change.
- Disallow direct pushes and force pushes.
- Require linear history where practical.

`main` additionally requires a tag and an explicit release approval.

## Retention

| Class | Retention |
|---|---|
| Active `wave/`, `lane/`, `feat/`, `fix/`, `dsp/`, `docs/` | Delete on merge |
| `evidence/*` | Permanent |
| `archive/*` | Permanent |
| Merged branches | Delete after one wave; tag if referenced by an issue |

## Triaging old branches

Use the generated inventory and patch identity before assuming a branch is unique:

```sh
scripts/branch-inventory.sh
git cherry origin/develop origin/track/<old-branch>
git log --oneline origin/develop..origin/track/<old-branch>
```

If every commit has an equivalent on the trunk (`git cherry` shows only `-`), archive the branch. If some are unique, open a wave candidate and cherry-pick or merge them deliberately.
