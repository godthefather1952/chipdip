## Summary

<!-- What changed and why. One logical change per PR. -->

## Lane and scope

- Lane: <!-- dsp | creator-ui | ai | build-export | intelligence | qa | security | integration -->
- Wave:
- Requirement IDs:
- Closes issue:

## Evidence

- Exact commit tested:
- Tests run:
  - [ ] `npm test`
  - [ ] `npm run native:build`
  - [ ] desktop QA where UI changed
  - [ ] native export/host test where export changed
- CI run link:
- Known limitations:

## Checklist

- [ ] One logical change; no unrelated edits.
- [ ] Tests cover the change, including edge cases and state restore.
- [ ] No allocation, file/network access or blocking locks in real-time audio callbacks.
- [ ] No secrets, signing certificates, private audio or proprietary plugin assets.
- [ ] Security boundaries respected; no arbitrary plugin execution.
- [ ] Limitations documented; no unsupported claims or percentages.
- [ ] Branch follows `docs/plan/BRANCH_POLICY.md`.
- [ ] Rebased on the trunk; history is clean.

## Rollback

<!-- How to revert safely, if non-trivial. -->
