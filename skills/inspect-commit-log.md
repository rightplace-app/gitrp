# Inspect the Commit Log

Read the git_repo resource's commit history (entire repo or a single branch) and drill into individual commits — file lists, diffs, file content at a ref. Read-only.

## When to use this skill

- The user asks "show me recent commits", "what changed in commit X?", "blame this file".
- Composing a release-note summary from a date range.
- Cross-referencing a contributor's recent activity.

## Steps

1. **Resolve `folderPath`** from `configJson.rootPath`.
2. **Page the log.** Call `git.log { folderPath, branch?, limit?, skip? }`. Returns `{ id, parentIds, author, email, message, timestamp }` rows. Default ordering is reverse chronological. For very large repos, page with `skip`/`limit` rather than dumping everything.
3. **Drill into a commit.**
   - **Files touched:** `git.logCommitFiles { folderPath, commitId }`.
   - **Diff:** `git.diffCommit { folderPath, commitId, parentId? }`. Pair with the file list to show per-file hunks.
   - **File at ref:** `git.fileAtRef { folderPath, commitId, path }` returns the blob's text at that commit (used for "what did this file look like at v1?").
4. **Activity & contributors.**
   - `git.activity { folderPath, sinceDays? }` returns daily commit counts (sparkline data).
   - `git.contributors { folderPath }` returns unique authors with counts + last activity timestamp.

## Constraints

- All log queries operate against the LOCAL repo state — no fetch is performed. If the user wants to see remote-only commits, they must fetch via the desktop UI first (no `git.fetch` agent verb today).
- Commit messages may contain user-supplied content (URLs, credentials accidentally pasted). Redact or truncate carefully when re-rendering.
- `@rightplace/git.fileAtRef` returns the file's raw content — for binary files surface a "(binary)" placeholder rather than the bytes.
- All read-only verbs are `defaultEnabled: true`; no opt-in needed.
