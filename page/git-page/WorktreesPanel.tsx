import { useState } from "react";
import { FolderOpen, GitFork, Lock, Trash2 } from "lucide-react";
import { ConfirmDialog, ScrollArea } from "@rightplace/ui";
import { gitCtx, invoke } from "../host.js";

/** A linked worktree, as git and Core's `git.worktrees` give it. */
export interface GitWorktree {
  name: string;
  path: string;
  branch: string | null;
  /** False when its folder is gone. */
  valid: boolean;
  locked: boolean;
  lockReason: string | null;
  changedFiles: number;
  untrackedFiles: number;
}

const files = (count: number) => `${count} ${count === 1 ? "file" : "files"}`;
export const uncommitted = (w: GitWorktree) => w.changedFiles + w.untrackedFiles;

/** What removing it means, said before it is done. */
export function removalText(w: GitWorktree): string {
  const parts: string[] = [];
  if (w.locked) parts.push(w.lockReason ? `It is in use: ${w.lockReason}.` : "It is locked.");
  if (!w.valid) parts.push("Its folder is already gone; only git's record of it is removed.");
  else if (uncommitted(w)) parts.push(`${files(uncommitted(w))} in ${w.path} ${uncommitted(w) === 1 ? "is" : "are"} not committed and will be lost.`);
  else parts.push(`The folder ${w.path} is deleted, with any files git ignores in it.`);
  parts.push(w.branch ? `The branch ${w.branch} and its commits stay.` : "Branches and commits stay.");
  return parts.join(" ");
}

/** Unlocks and removes it; when that fails the lock is put back. Only uncommitted work needs force. */
export async function removeWorktree(repository: Record<string, unknown>, w: GitWorktree, run: typeof invoke = invoke): Promise<void> {
  const target = { ...repository, name: w.name };
  if (w.locked) await run("cmd_git_lock_worktree", target);
  try {
    await run("cmd_git_remove_worktree", { ...target, force: w.valid && uncommitted(w) > 0 });
  } catch (error) {
    if (w.locked) await run("cmd_git_lock_worktree", { ...target, reason: w.lockReason ?? "locked" }).catch(() => {});
    throw error;
  }
}

export function WorktreesPanel({ worktrees, repository, here, onChanged }: {
  worktrees: GitWorktree[];
  /** How git calls name the repository on this page. */
  repository: Record<string, unknown>;
  /** The folder this page shows. */
  here: string | undefined;
  onChanged: () => void;
}) {
  const [removing, setRemoving] = useState<GitWorktree | null>(null);
  const [error, setError] = useState<string | null>(null);
  const open = (w: GitWorktree) => {
    setError(null);
    const done = gitCtx().sdk.ui?.openAppletModal({ appletId: "@rightplace/git", title: w.name, tabPath: `repository?folder=${encodeURIComponent(w.path)}` });
    void done?.then(onChanged, (cause) => setError(String(cause)));
  };
  const icon = "flex w-6 h-6 shrink-0 items-center justify-center rounded hover:bg-foreground/10";
  return (
    <ScrollArea className="flex-1 min-h-0">
      <div className="page-git__worktrees">
        {error && <p className="page-git__worktrees-error px-2.5 py-2 break-words text-destructive" role="alert">{error}</p>}
        {worktrees.map((w) => {
          const current = here !== undefined && here.replace(/[\\/]+$/, "") === w.path.replace(/[\\/]+$/, "");
          const state = !w.valid ? "Folder is gone" : uncommitted(w) ? `${uncommitted(w)} changed` : "Clean";
          return (
            <div key={w.name} className="page-git__worktree flex items-start gap-2 px-2.5 py-2 border-b-[0.5px] border-foreground/[0.04]"
              data-rp-id={w.name} data-rp-type="git.worktree" data-rp-label={w.name}>
              <GitFork size={13} className="mt-1 shrink-0 opacity-70" />
              <div className="page-git__worktree-text min-w-0 flex-1" title={w.path}>
                <div className="page-git__worktree-name truncate font-medium">{w.name}</div>
                <div className="page-git__worktree-state truncate opacity-70">{[current ? "Shown here" : null, state, w.branch].filter(Boolean).join(" · ")}</div>
                {w.locked && (
                  <div className="page-git__worktree-lock flex min-w-0 items-center gap-1 opacity-70">
                    <Lock size={10} className="shrink-0" /><span className="truncate">{w.lockReason ?? "Locked"}</span>
                  </div>
                )}
              </div>
              {!current && w.valid && <button type="button" className={`page-git__worktree-open ${icon}`} aria-label={`Open ${w.name}`} title="Open" onClick={() => open(w)}><FolderOpen size={13} /></button>}
              {!current && <button type="button" className={`page-git__worktree-remove ${icon}`} aria-label={`Remove ${w.name}`} title="Remove" onClick={() => { setError(null); setRemoving(w); }}><Trash2 size={13} /></button>}
            </div>
          );
        })}
      </div>
      <ConfirmDialog
        open={removing !== null} kind="git.remove-worktree" variant="danger"
        title={removing ? `Remove the worktree ${removing.name}?` : ""} description={removing ? removalText(removing) : ""} confirmLabel="Remove"
        onConfirm={() => {
          const w = removing!;
          setRemoving(null);
          void removeWorktree(repository, w).catch((cause) => setError(cause instanceof Error ? cause.message : String(cause))).then(onChanged);
        }}
        onCancel={() => setRemoving(null)}
      />
    </ScrollArea>
  );
}
