// A commit or a changed file as a context the person drags onto a chat, and
// the host page where a pushed branch becomes a pull request.

const DAY = 86_400;

export interface RepositoryPlace { folderPath?: string; projectId?: string }

const where = (place: RepositoryPlace) => (place.folderPath ? `in ${place.folderPath}` : "in the project's folder");
const git = (place: RepositoryPlace) => (place.folderPath ? `git -C "${place.folderPath}"` : "git");
const reference = (place: RepositoryPlace, type: string, id: string, label: string) =>
  [{ type, id, label, ...(place.projectId ? { projectId: place.projectId } : {}) }];

/** `data-rp-context` of a commit row. */
export function commitContext(place: RepositoryPlace, commit: { hash: string; shortHash: string; message: string }): string {
  const title = `${commit.shortHash} ${commit.message}`.slice(0, 200);
  return JSON.stringify({
    kind: "git.commit", title, refs: reference(place, "commit", commit.hash, title),
    text: `Git commit ${commit.hash} ${where(place)}.\nSee it: \`${git(place)} show ${commit.hash}\``, ttlSeconds: 7 * DAY,
  });
}

/** `data-rp-context` of a changed file: in the working tree, or in the commit `hash`. */
export function fileContext(place: RepositoryPlace, file: { path: string; status: string }, hash?: string): string {
  const see = hash ? `${git(place)} show ${hash} -- "${file.path}"` : file.status === "untracked" ? null : `${git(place)} diff HEAD -- "${file.path}"`;
  return JSON.stringify({
    kind: "git.file", title: file.path.slice(-200), refs: reference(place, "file", hash ? `${hash}:${file.path}` : file.path, file.path.slice(-200)),
    text: [`The file ${file.path} ${where(place)}, ${hash ? `as changed in commit ${hash}` : `${file.status} and not committed`}.`, see && `See the change: \`${see}\``].filter(Boolean).join("\n"),
    ttlSeconds: 7 * DAY,
  });
}

/** Host and repository path of a remote address: https, ssh:// or git@host:path. Credentials are left out. */
function remoteParts(url: string): { host: string; path: string } | null {
  const match = /^(?:https?|ssh|git):\/\/(?:[^@/]*@)?([^/:]+)(?::\d+)?\/(.+)$/.exec(url) ?? /^(?:[^@/\s]+@)([^:/\s]+):(?!\/\/)(.+)$/.exec(url);
  if (!match) return null;
  const path = match[2].replace(/\/+$/, "").replace(/\.git$/, "");
  return /^[\w.~-]+(\/[\w.~-]+)+$/.test(path) ? { host: match[1].toLowerCase(), path } : null;
}

/** The page on the remote's host that makes a pull request from `branch`; null for a host this does not know. */
export function pullRequestPage(remoteUrl: string | null, branch: string | null): { host: string; name: string; url: string } | null {
  const remote = remoteUrl ? remoteParts(remoteUrl.trim()) : null;
  if (!remote || !branch) return null;
  const { host, path } = remote;
  const query = encodeURIComponent(branch);
  if (host === "github.com") return { host, name: "pull request", url: `https://github.com/${path}/compare/${branch.split("/").map(encodeURIComponent).join("/")}?expand=1` };
  if (host === "gitlab.com") return { host, name: "merge request", url: `https://gitlab.com/${path}/-/merge_requests/new?merge_request%5Bsource_branch%5D=${query}` };
  if (host === "bitbucket.org") return { host, name: "pull request", url: `https://bitbucket.org/${path}/pull-requests/new?source=${query}` };
  return null;
}
