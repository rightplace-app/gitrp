import { describe, expect, it } from "vitest";
import { commitContext, fileContext, pullRequestPage } from "../page/git-page/gitContext";

describe("pull request page", () => {
  it("is made from every form of address of a known host, without credentials", () => {
    const github = "https://github.com/acme/web/compare/feat/log%20in?expand=1";
    for (const remote of ["https://github.com/acme/web.git", "git@github.com:acme/web.git", "ssh://git@github.com:22/acme/web", "https://user:secret@github.com/acme/web/"]) {
      expect(pullRequestPage(remote, "feat/log in")?.url).toBe(github);
    }
    expect(pullRequestPage("git@gitlab.com:acme/group/web.git", "a/b")).toMatchObject({ name: "merge request", url: "https://gitlab.com/acme/group/web/-/merge_requests/new?merge_request%5Bsource_branch%5D=a%2Fb" });
    expect(pullRequestPage("https://bitbucket.org/acme/web", "x")?.url).toBe("https://bitbucket.org/acme/web/pull-requests/new?source=x");
  });
  it("is not offered for another host, a folder or no branch", () => {
    for (const remote of ["https://git.example.com/acme/web.git", "/srv/git/web.git", "C:\\git\\web", "https://github.com/acme", null]) expect(pullRequestPage(remote, "x")).toBeNull();
    expect(pullRequestPage("git@github.com:acme/web.git", null)).toBeNull();
  });
});

describe("contexts", () => {
  it("name the repository and how to read the item", () => {
    const place = { folderPath: "/work/my repo", projectId: "p1" };
    expect(JSON.parse(commitContext(place, { hash: "abcdef12", shortHash: "abcdef1", message: "Fix it" }))).toMatchObject({
      kind: "git.commit", title: "abcdef1 Fix it", refs: [{ type: "commit", id: "abcdef12", projectId: "p1" }],
      text: "Git commit abcdef12 in /work/my repo.\nSee it: `git -C \"/work/my repo\" show abcdef12`",
    });
    expect(JSON.parse(fileContext(place, { path: "a.ts", status: "modified" })).text).toContain('git -C "/work/my repo" diff HEAD -- "a.ts"');
    expect(JSON.parse(fileContext(place, { path: "n.ts", status: "untracked" })).text).toBe("The file n.ts in /work/my repo, untracked and not committed.");
    expect(JSON.parse(fileContext(place, { path: "a.ts", status: "modified" }, "abc")).text).toContain('show abc -- "a.ts"');
  });
});
