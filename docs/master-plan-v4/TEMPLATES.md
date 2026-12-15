# Plugin creation templates

Master Plan V4 · planning baseline · 2026-12-06

Twenty-five initial target templates, populated only when required DSP, native controls and export capabilities are validated. Templates are not commercial marketing tools; they accelerate creation.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Template system
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| TEMPLATE-001 | Versioned template manifest, original layout, parameter defaults and presets | 2 | N | PROJECT-001; UI-001 | Create a project from template; independent copies and state restore |
| TEMPLATE-002 | Template validation, preview, documentation and user variants | 2 | N | TEMPLATE-001; QA-001 | All shipped templates build, process correct signal and include rights metadata |
| TEMPLATE-003 | Template catalog and search by category | 2 | N | TEMPLATE-001 | Search/select, show supported features and no fake unavailable templates |
## Target catalog
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| TPL-001 | Vocal compressor | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-002 | Vocal pitch correction | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-003 | De-esser | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-004 | Vocal doubler | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-005 | Channel strip | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-006 | Parametric EQ | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-007 | Graphic EQ | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-008 | Mastering limiter | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-009 | Multiband compressor | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-010 | Noise gate | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-011 | Tape saturation | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-012 | Tube saturation | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-013 | Distortion | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-014 | Bitcrusher | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-015 | Stereo widener | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-016 | Transient shaper | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-017 | Chorus | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-018 | Flanger | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-019 | Phaser | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-020 | Delay | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-021 | Plate reverb | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-022 | Convolution reverb | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-023 | Sampler | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-024 | Synthesizer | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
| TPL-025 | MIDI utility | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | Original DSP, editable interface, starter presets, native build and regression fixture |
