# AGENTS.md

## Quality Gate

Before finishing any code, package metadata, baseline or behavior-affecting
change, run:

```bash
pnpm run ok  # => build + typecheck + lint:fix + test
```

`pnpm run qa` is the same without `--fix`. CI runs `pnpm run qa:ci`: only
the build, typecheck and lint. `test` runs the pixel baseline
comparison, the offline route check and the chunk check against the built
`dist/index.html`. They need Chromium once: `pnpm exec playwright install
chromium`.

For documentation-only changes, do not run the full gate by default.

## Project Overview

Mosslight is one browser game in a single root package, not a workspace:

- `src/` - strict TypeScript modules (see `README.md` for where things live).
- `index.html`, `style.css` - the source page; it only runs through Vite.
- `tools/` - Node scripts for the pixel baseline, route and chunk checks.
- `baseline/reference/` - committed reference captures.

## Ground Rules

- **Keep the double-click launch.** `pnpm run build` must produce one
  self-contained `dist/index.html` that opens from a file with networking off.
- Keep the 480 × 270 canvas, code-drawn art (no image assets, system fonts,
  no network dependencies) and the keyboard controls.
- **No game engine.** The hand-built pixel renderer is part of the project's
  character.
- **Pixel-identical unless the change says otherwise.** The baseline stays at
  0 differing pixels. Run `pnpm run baseline:update` only after an intended
  visual change, and commit the new references with that change.
- Modules share nothing through globals; `window.mosslight` exists only for
  the checks in `tools/`.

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
- CI runs no browser checks, so `pnpm run ok` locally is the only pixel,
  route and chunk check: run it once before every PR. While iterating, run
  just the part you need (`baseline:compare`, `route:check`, `chunks:check`).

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

- Keep committed docs self-contained. A reader should not need private plans,
  local notes, or another repository to understand the rationale.
- When controls, commands or checks change, update `README.md`.
