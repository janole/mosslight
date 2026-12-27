# AGENTS.md

## Quality Gate

Before finishing any code, package metadata or behavior-affecting
change, run:

```bash
pnpm run ok  # => build + typecheck + lint:fix
```

`CONTRIBUTING.md` has the setup, the scripts, the test stages and what each
browser check covers.

**No headless browser locally.** The browser checks (`route:check`,
`chunks:check`, `canvases:check`) and the pixel baseline open the built game
in a headless browser, which draws on the CPU, takes every core for minutes
and makes the machine unusable. They refuse to start anywhere but on GitHub's
runners, a change to a check included: try that in its PR's CI run. Don't work
around that, and don't start a headless browser of your own, with Playwright
or otherwise. CI runs the three checks on every PR; don't wait for it, but if
it goes red after a merge, fix it in a follow-up straight away.

For a look, open the built `dist/index.html` in a normal, visible browser,
pose the scene with the `window.mosslight` hooks and take a screenshot. Close
the page when done, as a page left open goes on drawing. Only `pnpm run media`
opens a browser window of its own, for the documentation media and nothing
else. The **pixel baseline** is parked until after a real release: don't run
or update it.

For documentation-only changes, do not run the full gate by default.

## Project Overview

Mosslight is one browser game in a single root package, not a workspace:

- `src/` - strict TypeScript modules (see `docs/ARCHITECTURE.md` for the
  module map).
- `index.html`, `style.css` - the source page; it only runs through Vite.
- `tools/` - Node scripts for the route, chunk and canvas checks, the
  (parked) pixel baseline and the documentation media.
- `baseline/reference/` - committed reference captures (parked).

## Ground Rules

- **Keep the double-click launch.** `pnpm run build` must produce one
  self-contained `dist/index.html` that opens from a file with networking off.
- Keep the 480 × 270 canvas, code-drawn art (no image assets, system fonts,
  no network dependencies) and the keyboard controls.
- **No game engine.** The hand-built pixel renderer is part of the project's
  character.
- Modules share nothing through globals; `window.mosslight` exists only for
  the scripts in `tools/` and for looking at the built game by hand.

## Working Agreement

- Every change lands through a pull request against `main`. Branch from a
  fresh `origin/main`, ideally in a worktree of its own. Hand-made branches
  use the house prefixes (`feat/…`, `fix/…`, `refactor/…`, `chore/…`,
  `docs/…`); an agent workspace keeps the `agent/…` branch it was created
  with. One branch per change: never open a second one for the same work.
- Write the PR body from `.github/PULL_REQUEST_TEMPLATE.md`; `gh pr create
  --body-file` skips the template, so load it deliberately. Open PRs as
  ready, not drafts.
- Agents do the whole loop themselves with plain `gh`, under the owner's
  login: `gh pr create`, then `gh pr merge <n> --squash`. No review or
  approval step, no bot account, and no generic PR skill (such as
  `open-pr`) whose rules would override these.
- Merge with squash once `pnpm run ok` has passed locally; don't wait for CI.
  The squash commit on `main` takes the PR title as its subject and the PR
  body as its message, so name what the change covers in the title and keep
  the body accurate up to the merge. GitHub deletes the head branch on merge;
  `--delete-branch` isn't needed.
- If the branch falls behind `main`, merge `main` into it. Never rebase a
  pushed branch, never force-push, never push to `main` directly.
- Keep mechanical reformatting in its own PR, apart from hand-written changes.
- Check each change in the built game in a browser, not just with the gate.
- Run `pnpm run ok` before every PR, and say in the PR what you looked at in
  the built game. The browser checks run only in CI (see Quality Gate).

## Architecture Guardrails

- Keep modules small and explicit. No speculative abstractions — unless the
  user explicitly asks for one (e.g. "extract this into a primitive", "make
  this reusable"). User intent overrides this default.
- Drawing code asks the palette for a role, never a literal colour.

## Style

- TypeScript strict mode is authoritative.
- Follow the existing ESLint/style rules: Allman braces, sorted single-line
  imports, separate type imports, 4-space indent, double quotes, semicolons
  and trailing commas on multiline.
- Keep the explicit `.ts` import paths; Vite and `allowImportingTsExtensions`
  rely on them.
- Prefer explicit, small functions over speculative abstractions.
- Add a one-liner JSDoc comment (`/** ... */`) to every exported function, type,
  and class — skip only when the name alone is unambiguous (e.g. `isRecord`).
- Keep comments concise and focused on non-obvious intent. Use the
  `clean-comments` skill to prune comments that merely restate the code — it
  keeps intent and TODOs, tightens overstated comments to a concise line,
  treats JSDoc on exports as tooling surface, and flags comments that
  contradict the code as defects to investigate.
- Do not leave dead code (unused functions, unreachable branches). If a helper
  isn't called, remove it.
- Do not rewrite existing code for style. Only touch code that is directly
  required by the task.
- Do **not** remove TODO comments unless they are implemented or fixed.
- Do **not** remove unrelated uncommented code.

## Documentation

Each doc has one audience and one job. Put a fact in exactly one place:

- `README.md` - the front door for players and visitors: hero clip, pitch,
  Play and stage links, controls table, short feature list, how to run it,
  links. Keep it to about one screen of prose plus the controls table. Never
  describe modules in it.
- `CONTRIBUTING.md` - setup, scripts, the quality gate, the browser checks,
  the test stages, the parked baseline and the PR flow.
- `docs/ARCHITECTURE.md` - one line per `src/` module, the frame loop and
  the invariants.
- `docs/STAGES.md` - the world for curious players: the chapter and its
  stages, scenes, hours and weather, moths and glowworms, what restarts when,
  with screenshots.
- The code - rationale and per-module detail live in the module's header
  comment and the one-line JSDoc on its exports, not in a doc.

Per change, update only what it touches (create the file if it doesn't exist
yet):

- A new or changed control: one row in the README controls table, key to a
  short action of a few words.
- A new or changed command or check: `CONTRIBUTING.md`.
- A module added, removed or given a new job: its one line in
  `docs/ARCHITECTURE.md`.
- A new stage, scene, moth or glowworm rule: `docs/STAGES.md`, plus a new
  screenshot when a stage or scene is new or its look changed a lot.

Rewrite instead of appending. When a section grows past its budget, tighten
it rather than adding another paragraph.

`docs/media/` holds documentation screenshots and clips. It is not game art:
it is allowed despite the no-image-assets rule above, and `src/` and
`index.html` never import from it, so it never reaches `dist/index.html`.

Keep committed docs self-contained. A reader should not need private plans,
local notes, or another repository to understand the rationale.
