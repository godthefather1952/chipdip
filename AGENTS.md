# Engineering rules
- Ship working vertical slices; clearly label unsupported capabilities.
- Maintain versioned unified project schema and shared native DSP implementation.
- No allocation, file/network access or blocking locks in real-time audio callbacks.
- Test independent DSP modules, sample rates, block sizes, silence, finite values and state restoration.
- OpenCode is the planned primary AI orchestrator. Restrict tools to authorized workspace; separate credentials and untrusted builds. Never send private audio or analysis without user consent.
- Never expose private data, API keys or signing certificates in Git.
- Reference analysis uses documented host APIs and input/output measurements; mark inferences explicitly.
- Exported plugins must not require CHIPDIP or an online AI service for normal operation.
- No release until tests and actual DAW compatibility checks pass.

## Parallel integration (v3)
Read MASTER_PLAN.md and SECURITY.md before choosing work. Do not block independent creation, AI, intelligence or build tooling on incomplete external-plugin sandboxing. Use disjoint ownership and track branches for concurrent writers; inspect current develop head and CI before integration, use an expected-head lease, and preserve all existing tests. Green CI should lead to substantive code, not repeated status reports. Separate routine test CI from manual installer acceptance. Document actual execution capability and do not claim parallel agents exist unless they have been started.
