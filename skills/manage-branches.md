# Manage Branches

List, create, and switch branches in a git_repo resource. `@rightplace/git.checkoutBranch` is destructive (mutates working tree) — ships `defaultEnabled: false`.

## When to use this skill

- The user asks "what branches exist?", "create a feature branch", "switch to main".
- A workflow needs a new branch before generating commits.

## Steps

1. **Resolve `folderPath`** from `configJson.rootPath`.
2. **List branches.** Call `git.branches { folderPath }`. Returns `{ name, isCurrent, isRemote, upstream? }` rows. Group local vs remote when rendering.
3. **Create.** Call `git.createBranch { folderPath, name, fromRef? }`. The new branch is created but NOT checked out by default — confirm with the user whether to follow up with `@rightplace/git.checkoutBranch`.
4. **Switch.** Call `git.checkoutBranch { folderPath, name }`. Pre-flight `@rightplace/git.status` first — if the working tree is dirty, surface the conflict and let the user stash/commit before retrying. Never auto-discard uncommitted changes.

## Constraints

- `@rightplace/git.checkoutBranch` is `safety:destructive`. Always confirm with the user, especially when `@rightplace/git.status` shows uncommitted changes.
- The applet does not expose `git.deleteBranch` today — branch deletion happens through the desktop UI.
- Renaming a branch also is not exposed; create + checkout new + (manually) delete old is the workaround.
- Remote branches are listed but not auto-tracked; create local branches via `createBranch { fromRef: "origin/<name>" }` if the user wants a tracking branch.
