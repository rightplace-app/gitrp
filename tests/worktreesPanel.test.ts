import { expect, it, vi } from "vitest";
import { removalText, removeWorktree, type GitWorktree } from "../page/git-page/WorktreesPanel";

const tree = (over: Partial<GitWorktree> = {}): GitWorktree => ({ name: "fix", path: "/h/fix", branch: "chat/fix", valid: true, locked: false, lockReason: null, changedFiles: 0, untrackedFiles: 0, ...over });

it("says what is lost and what stays", () => {
  expect(removalText(tree())).toBe("The folder /h/fix is deleted, with any files git ignores in it. The branch chat/fix and its commits stay.");
  expect(removalText(tree({ changedFiles: 1, untrackedFiles: 1, locked: true, lockReason: "RightPlace Agent Chat: Fix" }))).toBe("It is in use: RightPlace Agent Chat: Fix. 2 files in /h/fix are not committed and will be lost. The branch chat/fix and its commits stay.");
  expect(removalText(tree({ valid: false, branch: null }))).toContain("already gone");
});

it("forces only uncommitted work and puts the lock back when removing fails", async () => {
  const run = vi.fn(async (command: string, _args?: Record<string, unknown>) => { if (command === "cmd_git_remove_worktree") throw new Error("in use"); });
  await expect(removeWorktree({ folderPath: "/r" }, tree({ locked: true, lockReason: "why" }), run as never)).rejects.toThrow("in use");
  expect(run.mock.calls).toEqual([
    ["cmd_git_lock_worktree", { folderPath: "/r", name: "fix" }],
    ["cmd_git_remove_worktree", { folderPath: "/r", name: "fix", force: false }],
    ["cmd_git_lock_worktree", { folderPath: "/r", name: "fix", reason: "why" }],
  ]);
  const ok = vi.fn(async () => {});
  await removeWorktree({}, tree({ untrackedFiles: 1 }), ok as never);
  expect(ok.mock.calls).toEqual([["cmd_git_remove_worktree", { name: "fix", force: true }]]);
});
