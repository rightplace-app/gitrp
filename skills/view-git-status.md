# View Git Status

Snapshot a git_repo resource's working-tree state — current branch, ahead/behind, staged/unstaged/untracked files. Read-only.

## When to use this skill

- The user asks "what's changed?", "am I behind main?", "what's staged for the next commit?".
- Pre-commit summary before invoking `@rightplace/git.commit`.
- Resource overview when composing project context.

## Steps

2. **Call `@rightplace/git.status`** with `{ folderPath }`. Returns `{ branch, ahead, behind, staged[], unstaged[], untracked[] }` (each list is an array of file entries with `path` + status flags).
3. **Render.** Lead with branch + ahead/behind. Then group changes by section (staged, unstaged, untracked). Use file counts for at-a-glance summary; expand to filenames only when the user asks.
4. **Optional drill-down.** For per-file diff use `git.diff { folderPath, path, staged?: boolean }`. For pre-commit listings, prefer `@rightplace/git.diffCommit` against HEAD.

## Constraints

- `folderPath` must be the working-tree root, not a sub-directory. Sub-paths return empty status.
- The status command does not refresh fetched remotes; ahead/behind reflect the locally-cached refs only.
- `untracked` does not include `.gitignore`d entries — those are intentionally hidden. The git applet does not surface the ignored set; route the user to the local-folder applet's `@rightplace/local-folder.gitIgnoredPaths` if they need it.
