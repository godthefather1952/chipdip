# Code Studio

Master Plan V4 · planning baseline · 2026-12-06

Support engineers as well as musicians. Generated source is owned/portable subject to dependency and asset licenses. Never equate AI-generated code with trusted code.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Programming environment
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| CODE-001 | Project source tree, editor with syntax highlighting and search | 2 | N | PROJECT-010 | Open/edit allowed source files; reject outside-project paths |
| CODE-002 | Original C++ generation and scoped AI diff editing | 1 | N | AI-010; SEC-006 | Show diff; approve changes; compile isolated source |
| CODE-003 | Autocomplete, symbols, diagnostics and navigation | 2 | N | CODE-001 | Jump to definition and surface compiler diagnostics |
| CODE-004 | Error console and bounded automatic repair | 1 | N | AI-008; EXPORT-002 | Show sanitized build error; approved repair and regression test |
| CODE-005 | Visual debugging and parameter/processing state inspection | 2 | N | GRAPH-001 | Inspect bounded state without real-time interruption |
| CODE-006 | Git/version compare and controlled dependency/SDK management | 2 | N | PROJECT-010; SEC-008 | Pinned dependencies, source diffs and license manifest |
| CODE-007 | Portable source export and generated technical docs | 1 | N | EXPORT-001 | Independent build from exported source and instructions |
| CODE-008 | Custom DSP modules, extension interfaces and test harness | 3 | N | DSP-SYS-010; SEC-006 | Compile known module safely; reject unapproved execution |
