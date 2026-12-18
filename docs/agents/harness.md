# Harness config

Read by the harness SDLC skills (`implement`, `verify`, `review-gate`, `commit`, `pr`, `implement-loop`, `release`). Keep each value to one line; point at a file for anything longer.

## Repo

- Base branch: `main`
- Branch name: `<type>/<slug>`
- Commit style: `type(scope): imperative summary (#issue)`; scopes: `game`, `analytics`, `learning`, `pwa`, `i18n`, `ui` (history before 2026-12-18 uses plain summaries; do not copy it)
- Writing rules: none

## Tracker

- Kind: GitHub Issues
- Team or project: `SamsonNegedu/sudoku-frontend` (the `origin` URL still uses the old name, `grid-logic-frontend`)
- States: open and closed only, no In Progress or In Review; closing is human
- Triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix` (only `ready-for-agent` and `wontfix` exist; ask before creating the others)
- Implement loop methodology: default

## Specs and domain docs

The glossary and ADRs do not exist yet; create them at these paths when first needed.

- Specs: `docs/specs/<feature>.md` (criteria `AC-n`, tickets cite them)
- Glossary: `GLOSSARY.md` at the root; ADRs: `docs/adr/`

## Commands

Run from the repo root, after `npm ci` if `node_modules` is missing. Results below were observed on 2026-12-18 at `2a6601b`; update a line when its check is repaired.

- Format: `npx prettier --write <files>` (124 files under `src` are unformatted, so touching one can reformat all of it)
- Lint: `npx eslint <files>`; add no new errors (baseline for `npm run lint`: 10 errors, 3 warnings)
- Typecheck or build: `npm run build` (bundles only, does not check types)
- Typecheck: broken, not a gate. `npm run type-check` passes without checking any file (root `tsconfig.json` has `files: []`); `tsconfig.app.json` uses options TypeScript 5.2.2 does not know, and has type errors under 5.9
- Unit tests (one file): `npx vitest run --maxWorkers=2 <file>`; broken, not a gate. `src/test/setup.ts` is missing, and 6 tests in `analyticsStore.test.ts` fail once it is stubbed
- Full local CI: `npm run build`, plus the lint rule above on touched files
- Heavy-command limits: `--maxWorkers=2` for vitest

## Worktrees and servers

- Issue worktree: `git worktree add` under `.claude/worktrees/<issue>`, then `npm ci` in it
- Dev server: `npm run dev -- --port {port} --strictPort`; the default port 5173 may belong to another project, so check what it serves before using it
- Second server for a worktree: the same command through the harness `dev-server.sh`

## Verify

- UI: the URL `dev-server.sh` prints, routes `/game`, `/analytics`, `/videos`, `/videos/<videoId>`; browser order Claude in Chrome, Playwright MCP, no screenshot script
- Test account: none needed, the app has no login
- Special data or scratch env: none; state is in browser storage (`sudoku-game-store`, `sudoku-analytics-storage`, `sudoku-theme-store`), and the dev service worker can serve stale files
- API or CLI: none, the app has no backend

## Review and ship

- Review record: harness default
- Extra review lanes: the `react` skill from `stack-react` for `src/**/*.tsx`
- PR screenshots host: `pr-assets` orphan branch
- CI on PRs: no (local full CI is the gate)

## Project skills

- none
