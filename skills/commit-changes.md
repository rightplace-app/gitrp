# Commit Changes

Stage selected files and create a commit on the current branch. Mutates repo history — `@rightplace/git.commit` ships `defaultEnabled: false` and the agent must request the user's explicit opt-in before invoking.

## When to use this skill

- The user explicitly asks "commit my changes" or "make a commit with message …".
- A workflow has just produced edits the user wants snapshotted.

## Steps

1. **Resolve `folderPath`** from `configJson.rootPath`.
2. **Pre-flight status.** Call `@rightplace/git.status` first; abort if there is nothing staged AND the user did not also ask to stage everything. Surface the file list to the user before mutating anything.
3. **Stage if needed.** Use `@rightplace/git.stageFile` (single) or `@rightplace/git.stageFiles` (batch) with `{ folderPath, paths }`. Avoid blanket "stage everything" without confirmation — re-list files first.
4. **Commit.** Call `@rightplace/git.commit` with `{ folderPath, message }`. Message must be a non-empty string. Returns the new commit metadata.
5. **Confirm.** Re-call `@rightplace/git.status` to show the post-commit state (clean tree expected).

## Constraints

- `@rightplace/git.commit` is `safety:destructive` because it mutates history. Always confirm intent and message text with the user.
- The applet does NOT expose a push verb today — the commit is local. Inform the user if they expect a remote push.
- If staging fails for a path (file removed mid-stage, permission error), surface the failure rather than committing a partial set.
- Empty commits are usually disallowed by the underlying engine; if the user asks for one, surface the error rather than retry.
