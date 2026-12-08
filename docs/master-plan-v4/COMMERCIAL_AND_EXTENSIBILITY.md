# Phase 5 — commercial tools and optional ecosystem

Master Plan V4 · planning baseline · 2026-12-06

User explicitly placed commercial tools at end of development. These are proposed additions, not a gate for core MVP or proof of current implementation. Public sharing, payment, licensing, marketplace and signing require explicit approval and separate policies.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Commercial tooling
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| COMMERCIAL-001 | Plugin branding and product identity tools | 5 | O | DIST-007; QA-009 | Original brand assets and validated plugin identity |
| COMMERCIAL-002 | Installer customization | 5 | O | DIST-007; QA-009 | Customized approved package installs/uninstalls correctly |
| COMMERCIAL-003 | Product screenshots and box mockups | 5 | O | DIST-007; QA-009 | Export accurate product visuals; no misleading capability claims |
| COMMERCIAL-004 | User manual generation | 5 | O | DIST-007; QA-009 | Manual matches supported features and parameters |
| COMMERCIAL-005 | Preset bank packaging | 5 | O | DIST-007; QA-009 | Authorized presets packaged with version/rights metadata |
| COMMERCIAL-006 | Version and changelog generation | 5 | O | DIST-007; QA-009 | Changes trace to verified releases |
| COMMERCIAL-007 | Optional licensing integration | 5 | O | DIST-007; QA-009 | Consent, privacy and offline policy tested; no bypass |
| COMMERCIAL-008 | Product demonstration audio | 5 | O | DIST-007; QA-009 | Authorized clips and accurate processing disclosure |
| COMMERCIAL-009 | Marketing description generation | 5 | O | DIST-007; QA-009 | Feature claims verified against release |
| COMMERCIAL-010 | Optional distribution/business integrations | 5 | O | DIST-007; QA-009 | Explicit approval, security and payment validation |
## Extensibility
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| SDK-001 | Custom DSP module SDK | 5 | O | QA-009; SEC-006 | Document API, example module and compatibility tests |
| SDK-002 | Custom UI component SDK | 5 | O | QA-009; SEC-006 | Example bound native component and layout validation |
| SDK-003 | Custom AI agent definitions | 5 | O | QA-009; SEC-006 | Bounded capability manifest and permission tests |
| SDK-004 | Additional provider adapter SDK | 5 | O | QA-009; SEC-006 | Contract tests, cost consent and failure behavior |
| SDK-005 | Importable DSP libraries and UI templates | 5 | O | QA-009; SEC-006 | License, version, schema and isolated import checks |
| SDK-006 | Community preset sharing | 5 | O | QA-009; SEC-006 | Opt-in rights, privacy and moderation controls |
| SDK-007 | Extension management and compatibility | 5 | O | QA-009; SEC-006 | Install/disable/update/rollback with permission review |
| SDK-008 | Documented internal extension APIs | 5 | O | QA-009; SEC-006 | Versioned interfaces and migration policy |
| SDK-009 | Optional marketplace infrastructure | 5 | O | QA-009; SEC-006 | Separate approval and legal/security/business design |
## Sequencing boundary
Do not delay portable source, build reproducibility, base branding parameters, native identity, standard installers, licensing compliance, or security until Phase 5. Those are core export/production requirements. Commercial-facing extras are deferred; extensibility may influence core interface design but full ecosystem implementation is optional and last.
