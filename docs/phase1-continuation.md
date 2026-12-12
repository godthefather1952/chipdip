# CHIPDIP continuation · 12 December 2026

[Windows #8](https://github.com/godthefather1952/chipdip/issues/8) · [Creator #9](https://github.com/godthefather1952/chipdip/issues/9) · [Intelligence #10](https://github.com/godthefather1952/chipdip/issues/10)

The original specification lives at 03ecf86 under docs/master-plan-v4. The adjacent CSV includes the 107 Phase 2 rows, 77 Phase 3 rows and ten earlier DSP prerequisites. Unverified means further audit is necessary. Preserve the planning status column. Update audit and evidence independently.

- [ ] Verify [installer run](https://github.com/godthefather1952/chipdip/actions/runs/49014449829) on c2a2a81. Source 8f05be2, fallback run 49003801657. Record the two distinct hashes, confirm manifest and require real FL Studio testing.
- [ ] Review track/creator-beta-integration at 5809514. W06 chooser, W04 explicit v2 draft review, I1 consent and I2 owned impulse measurements share the expanded Windows tree. Local Node 187 pass / 1 existing offline skip and native 172 pass. Check Windows QA, run qa/templates.cjs separately (the additional W06 workflow step awaits review). Live AI generation remains v1.
- [ ] Recheck track/repair-a8-hit-target at aab132a and track/repair-a10-eq at 14642e9. Inspect actual Windows designer and VST3 golden output before accepting. Reconcile A9/A12 from ea561a4 with feedback_delay slot 17, A10 slots 10–16 and dynamics slot 18. Trial merge conflicts include native registry, render arguments, block engine and test vectors. Do not accept one side wholesale.
- [ ] Recheck track/creator-graph-persistence at dd84561. Merge the graph envelope through W07 validation and restore paths. Graph runtime and exported parity are separate requirements.
- [ ] Run node --test tests/owned-match.test.cjs. Offline mono low-pass fixture only. Known declared latency and zero initial state. Fifteen exact integer-cutoff cases at five rates. Fit budget 50 evaluations, held-out relative L2 below 1e-8. Verify independent native audio next. No external plugin loading or model training.
