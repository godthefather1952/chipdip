# AGENT 5 — macOS MVP evidence  [M]  (manual dispatch ONLY — you are the only agent allowed to use macOS)

Branch: `track/agent-05-macos-evidence` from accepted develop **ea02814**.
Ownership: packaging/installer scripts, macOS side only.

## Goal
Build and launch the **unsigned DMG**, and run the **current** macOS VST3 validator/host and designer checks. This is evidence collection, not a feature lane.

## Constraints
- **Never re-enable macOS on the routine gates.** Routine gating stays 18/18 + 48/48 with the auv2 macOS job skipped by design.
- Manual dispatch only. No signing, no notarization, no secrets.
- Do not "fix" a macOS failure by skipping a check — report each failure precisely instead.

## Done when
The checks are green, **or** every failure is reported precisely (exact command, exit code, log excerpt, and whether it is environmental or a real defect) with run IDs.

## Report
Branch, SHA (usually none beyond base), dispatch run IDs, DMG artifact, check-by-check results, implemented vs verified, open issues. Then stop.
