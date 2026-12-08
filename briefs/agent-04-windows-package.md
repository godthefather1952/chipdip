# AGENT 4 — Windows dev package  [M]

Branch: `track/agent-04-windows-package` from accepted develop **ea02814**.
Ownership: the existing packaging/installer scripts (`packages/build-engine`, `packaged-resources.yml`). Manual workflow dispatch is allowed for this agent; routine gates must not be modified.

## Goal
Using the existing packaging workflow (manual dispatch is fine): build the **unsigned NSIS** installer, then in CI **silent install → launch → load a project → render → uninstall**, with the artifact plus evidence.

## Constraints
- No signing, no certificates, no secrets.
- The artifact and the evidence (install/uninstall logs, render measurement) must both exist as workflow artifacts.
- Uninstall must leave no installer-registered leftovers; assert that.
- Do not change routine gate workflows.

## Done when
The installer artifact exists and the install/launch/render/uninstall evidence exists — link the run IDs.

## Report
Branch, SHA, files changed, workflow run IDs, artifact names, implemented vs verified, open issues. Then stop.
