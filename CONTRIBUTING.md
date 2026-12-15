# Contributing to CHIPDIP

CHIPDIP is a local-first audio plugin creation and measurement studio. We build in small, verifiable slices and integrate through one trunk. This file is the workflow; the plan itself lives in [`docs/plan/`](docs/plan/README.md).

## Start here

1. Read [`docs/plan/README.md`](docs/plan/README.md) — the single entry point to the plan.
2. Read [`AGENTS.md`](AGENTS.md), [`SECURITY.md`](SECURITY.md) and [`docs/master-plan-v4/ENGINEERING_RULES.md`](docs/master-plan-v4/ENGINEERING_RULES.md).
3. Check the current trunk head and CI before choosing work: `git fetch && git log -1 origin/develop`.
4. Pick an item from [`docs/plan/MERGE_QUEUE.md`](docs/plan/MERGE_QUEUE.md) or an open issue with a requirement ID.

## Quick start

Prerequisites: Node.js 22+, CMake 3.20+, C++20 compiler (Visual Studio Build Tools on Windows, Xcode command line tools on macOS).

```sh
npm ci
npm run native:build
npm test
npm start
```

Packaging is a separate manual gate: `npm run package`. CI passing is not a release.

## Trunk and branches

- `main` — release-only, tagged. Never develop directly on it.
- `develop` — the integration trunk and default branch during alpha.
- `wave/<NN>-<theme>` — short-lived integration candidate; branches from `develop`, merges back via PR.
- `lane/<wave>/<lane>` — parallel lane work; branches from the wave and merges into it.
- `feat/<area>/<slug>`, `fix/<area>/<slug>`, `dsp/<id>-<slug>`, `docs/<slug>` — one logical change.
- `evidence/<shortsha>` — immutable CI/evidence snapshot; never merged.
- `archive/<yyyy-mm>/<old-name>` — retired branches; tag first, then delete.

Full rules and examples: [`docs/plan/BRANCH_POLICY.md`](docs/plan/BRANCH_POLICY.md).

## Workflow

```sh
git fetch origin
git switch -c feat/dsp/my-slice origin/develop   # or the active wave branch
# ... implement code + tests ...
npm test
git add -A && git commit -m "feat(dsp): add bounded X with acceptance test"
git push -u origin feat/dsp/my-slice
gh pr create --base develop --fill
```

Merge only after the required checks pass and one review is recorded. Squash or rebase to keep history linear; never force-push a shared branch.

## Commit messages

Use `type(scope): summary` in the imperative mood. Types: `feat`, `fix`, `perf`, `test`, `docs`, `build`, `ci`, `refactor`, `security`. Reference the requirement ID and issue when applicable:

```
feat(dsp): bound D10 convolution latency (DSP-0xx, #24)
```

## Definition of done

A change is done only when all of these hold:

- Implementation is present and matches the referenced requirement ID.
- Tests cover the change, including silence, finite values, sample-rate/block-size edges and state restore where relevant.
- No allocation, file/network access or blocking locks in real-time audio callbacks.
- Security boundaries are respected (see `SECURITY.md`); no arbitrary plugin execution.
- Limitations and unsupported cases are documented.
- CI is green on the exact commit, not a nearby one.

Status `P`/`I` is progress, not completion. Do not claim percentages, DAW compatibility or release readiness without evidence in [`docs/plan/STATUS.md`](docs/plan/STATUS.md).

## Pull requests

- One logical change per PR; keep it reviewable.
- Fill in [`.github/pull_request_template.md`](.github/pull_request_template.md).
- Link the issue and requirement IDs.
- Include exact test/CI evidence.
- Do not include secrets, signing certificates, private audio or proprietary plugin assets.

## Reporting issues

Use the templates in [`.github/ISSUE_TEMPLATE/`](.github/ISSUE_TEMPLATE/). Label lane, phase and status. Security issues go privately to the maintainer, never in a public issue.

## Plan ownership

The roadmap and status are maintained in `docs/plan/`. When a wave is accepted, update `STATUS.md` with the exact SHA and CI run, tag the checkpoint, and move finished branches to `archive/`.
