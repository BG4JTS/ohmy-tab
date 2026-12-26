---

name: anti-slop-audit
description: "Two-phase forensic audit and controlled remediation workflow for OhMyTab (Hard-Tool Forensics + AI Semantic Audit). Catches hidden AI-codebase defects that standard linters miss: dead code & bloat (Knip + >400-line modules), fake tests & weak assertions (targeted StrykerJS mutation testing), over-engineering & fragile Zustand state, silent failures & type/lint escapes, runtime resource leaks & MV3 security redlines, and doc-to-code drift. Trigger on anti-slop audit, codebase health audit, mutation audit, dead code audit, AI slop check, 代码体检, 反垃圾代码审计, 深度审计, or 全面排查技术债."
---

# Anti-Slop Audit — OhMyTab Forensic & Controlled Remediation Skill

A strict **two-phase closed-loop audit** combining deterministic hard tools (`Knip`, `StrykerJS`, `hard-scan.mjs`) with 6-dimension AI semantic review. Designed specifically to complement OhMyTab's 10-layer `pnpm gate` without duplicating what Biome, TypeScript, Design Hygiene, or Gate 10 already enforce.

---

## Non-Negotiable Anti-Cheat Redlines

Violation of any rule below invalidates the remediation:

1. **Never delete or skip tests** (`test.skip`, `it.skip`, `describe.skip`) to make failures disappear.
2. **Never weaken assertions** (e.g., replacing `toEqual(...)` with `toBeDefined()` or `toBeTruthy()`).
3. **Never add escape hatches** (`as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `biome-ignore`, `eslint-disable`) to silence errors.
4. **Never relax gate or tool configurations** (`biome.json`, `tsconfig.json`, `knip.json`, `stryker.config.json`, `scripts/*-gate.mjs`) to hide real findings.
5. **Phase 1 is strictly read-only** — only write artifacts under `.audit/`. Do not edit any repository source, test, doc, or config file before explicit user approval.
6. **Phase 2 is strictly scoped** — fix ONLY the Finding IDs explicitly approved by the user.

---

## Execution Modes

Ask or infer the mode from the user's request (default to `full` if unspecified):

- **Full Audit (`full`)**: All 6 dimensions across the entire codebase + `pnpm audit:knip` + Tier 1 `StrykerJS` mutation testing.
- **Scoped Audit (`scoped <path>`)**: Focus hard-scan, Knip triage, and targeted StrykerJS on a single subsystem (e.g., `src/wallpapers/pkg/` or `src/widgets/sandbox/`).
- **Diff Audit (`diff [base]`)**: Focus on files modified since `[base]` (default `main`) — ideal before cutting a release or merging a large feature.

---

## Phase 1 — Read-Only Forensics & Report Generation

> **HARD CONSTRAINT**: Do NOT modify any file outside `.audit/` during Phase 1.

### Step 1.0 — Grounding

Read these two files first (per OhMyTab Repo Wiki protocol):

1. `docs/wiki/INDEX.md`
2. `.agents/skills/anti-slop-audit/references/ohmy-tab-targets.md`

### Step 1.1 — Hard-Tool Forensics

Run deterministic evidence collectors and save raw telemetry under `.audit/`:

1. **Static Hard-Scan**:
   - Full mode: `pnpm audit:slop -- --json .audit/hard-scan.json`
   - Scoped mode: `pnpm audit:slop -- --scope <path> --json .audit/hard-scan.json`
   - Diff mode: `pnpm audit:slop -- --diff <base> --json .audit/hard-scan.json`
2. **Dead Code & Ghost Dependency Scan (Knip)**:
   - Run `pnpm audit:knip` (or `pnpm audit:knip --reporter json > .audit/knip-report.json` if structured output is helpful).
   - Inspect unused files, unused exports, unused types, unused dependencies, and unlisted dependencies.
   - Cross-check any flagged symbol against dynamic WXT/Vite/HTML entrypoints before classifying as a true finding.
3. **Targeted Mutation Testing (StrykerJS)**:
   - Full mode: run `pnpm audit:mutate` (uses Tier 1 core targets in `stryker.config.json`; writes `.audit/stryker-report.json` and `.audit/stryker-report.html`).
   - Scoped / Diff mode: run `pnpm audit:mutate -- -m "<comma-separated-target-globs>"`.
   - If `@stryker-mutator/vitest-runner` encounters an environment or runner error, diagnose the exact error and report it transparently — do NOT skip mutation testing silently; if needed, fall back to `--testRunner command --commandRunner.command "pnpm exec vitest run <matching-test-file>"` for the targeted module.

### Step 1.2 — 6-Dimension AI Semantic Deep Audit

Inspect actual source and test files surfaced by Step 1.1 (never guess from filenames alone) across all 6 dimensions:

1. **Dimension 1 — Dead Code & Bloat**
   - Validate Knip findings (zombie files, dead exports, ghost/unlisted deps).
   - Audit all `> 400`-line files outside Gate 6's `.tsx` scope (`src/**/*.ts`, `packages/widget-sdk/src/**`, `scripts/**`). Separate **logic god-modules** (`P1`) from **pure static data/schema tables** (`P2` or justified note).
   - Check cold-start boundary creep: verify heavy modules are not statically imported by `src/entrypoints/newtab/NewTabApp.tsx` or `src/stores/` outside `scripts/quality-gate.mjs`'s `FORBIDDEN_PRELOADS`.

2. **Dimension 2 — Fake Tests & Cheating**
   - Analyze StrykerJS **Survived** and **NoCoverage** mutants on Tier 1/2 modules: identify boundary conditions, security checks, or error paths where mutating logic still passes all tests.
   - Audit test files flagged with high weak-assertion density (`toBeDefined`, `toBeTruthy`, `not.toThrow`), over-mocking (mocking the unit under test or Valibot/Zustand internals so assertions only test mocks), or smoke-only component renders.
   - Verify `tests/themes.test.ts` WCAG AA contrast matrix has no bypassed combinations or weakened contrast thresholds.

3. **Dimension 3 — Architecture & Over-Engineering**
   - Find single-use abstractions, redundant pass-through wrappers (e.g., `< 20`-line forwarding shells), and duplicated helpers across `src/themes/`, `src/wallpapers/`, `src/widgets/sandbox/`, and `src/utils/`.
   - Audit Zustand usage: un-scoped `useSettingsStore()` calls (violates `AGENTS.md` §2.2), selectors returning fresh objects/arrays without `useShallow`, and fragile cross-slice coupling.

4. **Dimension 4 — Silent Failures & Type/Lint Escapes**
   - Audit every `catch {}`, comment-only `catch`, and `.catch(() => {})` surfaced by `hard-scan.mjs`. Distinguish legitimate cold-start/storage-probe resilience (e.g., `public/boot.js`) from bug-hiding error swallowing in IndexedDB/OPFS (`wallpaper-db.ts`), storage (`debounced-storage.ts`), sandbox RPC (`host-bridge.ts`), importers (`pack-importer.ts`), and OTA (`ota-manager.ts`).
   - Audit every `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `biome-ignore`, `eslint-disable`, and `.skip` / `.only`.

5. **Dimension 5 — Runtime Hazards & MV3 Compliance**
   - Verify teardown/cleanup for:
     - WebGL contexts, textures, framebuffers, shaders, and `requestAnimationFrame` (`src/wallpapers/pkg/scene-renderer.ts`, `LiveCanvasBackdrop.tsx`).
     - `URL.createObjectURL` / `URL.revokeObjectURL` pairing across wallpaper & pack flows.
     - Audio/Video lifecycle (`BgmPlayer.tsx`, `ambient-audio.ts`, `pack-audio-bridge.ts`, `ManagedBackdropVideo.tsx`).
     - Sandbox `postMessage` listener teardown, strict `event.source` / origin / nonce validation, and unmount rejection/cleanup of pending RPC timers (`WidgetSandboxHost.tsx`, `PackSandboxBackdrop.tsx`, `host-bridge.ts`, `use-widget-sandbox-runtime.ts`).
     - `setInterval` / `setTimeout` / `ResizeObserver` / `MutationObserver` / `AbortController` cleanup.
   - Verify security & MV3 dual-profile redlines: no unguarded `eval`, `new Function`, `innerHTML`, `dangerouslySetInnerHTML`, `document.write`, `javascript:` URLs, CSS injection bypasses, telemetry, or unauthorized manifest permissions; verify `__OMT_STORE_BUILD__` cleanly gates JS sandbox paths.

6. **Dimension 6 — Documentation & Implementation Drift**
   - Focus on **semantic drift** beyond Gate 10 (`pnpm audit:wiki`):
     - `AGENTS.md` & `prompts/**` vs actual `package.json` scripts and gate implementations.
     - `README.md`, `README.zh-CN.md`, `PRIVACY.md`, `TERMS.md` vs actual permissions, wallpaper provider count, built-in widget inventory, and shortcuts.
     - `docs/wiki/topics/*.md` prose claims vs current code.
     - Test filenames and `describe` blocks vs what they actually test (including stale version-stamped names like `v02-*`).

### Step 1.3 — Generate `.audit/AUDIT_REPORT.md`

Use `.agents/skills/anti-slop-audit/references/report-template.md` to write `.audit/AUDIT_REPORT.md`:

- Classify every confirmed finding as **P0** (security/data-loss/crash/fake-test on security boundary), **P1** (high-impact reliability/architecture/bloat/dead code/survived core mutants), or **P2** (maintainability/doc drift/minor cleanup).
- Give every finding a unique ID (`SLOP-P0-01`, `SLOP-P1-01`, `SLOP-P2-01`), an unchecked box `- [ ]`, exact `file:line`, concrete evidence, why it matters, proposed fix, and the exact Phase 2 verification command.
- Keep false positives out of P0–P2; list verified-safe exceptions briefly under **Dismissed / Verified Safe** so future audits don't re-investigate them.

### Step 1.4 — HARD STOP & Human Approval Gate

Present a concise summary table of findings (counts by dimension and P0/P1/P2) with a clickable link to `.audit/AUDIT_REPORT.md`, and **STOP**. Ask the user which Finding IDs (or priority tiers, e.g., "all P0 + SLOP-P1-02") they approve for Phase 2.

---

## Phase 2 — Controlled Remediation & Post-Mortem Verification

Only begin Phase 2 after explicit user approval of specific Finding IDs or tiers.

### Step 2.1 — Scoped Remediation

- Fix **only** the approved findings, in priority order (`P0` → `P1` → `P2`).
- Respect all `AGENTS.md` engineering guardrails (atomic Zustand selectors, `--omt-*` tokens, `src/ui/` primitives, `<= 400` lines, Portal overlays, zero telemetry, minimal permissions).
- When fixing survived mutants (Dim 2), add **meaningful behavioral assertions** targeting the uncovered branch or edge case — never over-mock or snapshot-pad.

### Step 2.2 — Anti-Cheat Diff Post-Mortem

Run:

```bash
pnpm audit:slop -- --verify-diff
```
And manually review `git diff` to confirm:

- Net count of escape hatches (`as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`, `biome-ignore`, `eslint-disable`, `.skip`, `.only`) is `<= 0`.
- Zero test assertions weakened or removed without explicit approval.
- Zero linter/compiler/gate configs relaxed.

### Step 2.3 — Hard-Tool Re-Verification ("验尸")

1. **Dead Code Confirmation**: Re-run `pnpm audit:knip` — confirm all approved dead files, exports, and ghost deps are eliminated.
2. **Mutation Kill Confirmation**: Re-run `pnpm audit:mutate -- -m "<remediated-files>"` — record before/after mutation scores and verify targeted survived mutants are now `Killed`.
3. **Wiki Sync (if files, exports, store actions, storage keys, or scripts changed)**:
   - Run `pnpm wiki:sync`.
   - Update affected `docs/wiki/topics/*.md` if module structure or invariants changed.
4. **Full Project Gate**:
   - Run `pnpm gate` (all 10 layers must pass with 0 errors).
   - If sandbox, CSP, or manifest code changed: also run `pnpm build:store && pnpm audit:budget:store`.
   - If UI, CSS, or layout changed: also run `pnpm gate:visual`.

### Step 2.4 — Report Closure

Update `.audit/AUDIT_REPORT.md`:

- Check off `- [x]` every completed Finding ID.
- Fill in the **Phase 2 Closure & Post-Mortem** section with before/after Knip counts, Stryker mutation scores, anti-cheat diff verdict, and gate exit status.
- Deliver a concise summary of what was fixed, verified, and left intentionally untouched.
