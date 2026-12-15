# CHIPDIP — Planning package V4
**Baseline: December 6, 2026.** Product scope preserved; implementation sequence simplified. This is a downloadable planning proposal, not a change to the GitHub repository.

## Start here
1. Read [MASTER_PLAN.md](MASTER_PLAN.md) for the full vision, boundaries and tracks.
2. Read [SIMPLIFIED_EXECUTION_PLAN.md](SIMPLIFIED_EXECUTION_PLAN.md) for what to build next. Use this as the daily engineering brief.
3. Consult [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) for the verified baseline and known failures.
4. Use [REQUIREMENTS.md](REQUIREMENTS.md) as the indexed source of permanent requirement IDs, and the linked domain specifications for acceptance criteria.
5. Follow [ENGINEERING_RULES.md](ENGINEERING_RULES.md), [SECURITY.md](SECURITY.md) and [TEST_PLAN.md](TEST_PLAN.md) before changing code.

## Document ownership
- Product: MASTER_PLAN, REQUIREMENTS, SIMPLIFIED_EXECUTION_PLAN.
- Mutable evidence: DEVELOPMENT_STATUS; update with exact commit, CI run, scope and date, not unsupported percentages.
- Design: ARCHITECTURE, PROJECT_SYSTEM, AI_AGENTS, DSP_LIBRARY, UI_DESIGNER, CODE_STUDIO, AUDIO_PLAYGROUND, INTELLIGENCE_LAB, TEMPLATES, EXPORT_PIPELINE.
- Release gates: SECURITY, TEST_PLAN, ENGINEERING_RULES.
- End-of-development additions: COMMERCIAL_AND_EXTENSIBILITY.

The existing repo's AGENTS.md, ARCHITECTURE.md, MASTER_PLAN.md and SECURITY.md remain authoritative until this proposal is reviewed and merged. Reconcile rather than blindly overwrite. No user secrets, private audio or proprietary plugin assets belong in Git. Commercial tools are intentionally last, not dropped. Proposed capabilities beyond the previously approved product are identified as optional or late-phase. No work is authorized in the background by this package.
