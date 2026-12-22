import { describe, expect, it } from "vitest";
import { repositoryView } from "../page/repositoryView";

describe("repositoryView", () => {
  it("reads the folder and the file to show first", () => {
    expect(repositoryView("repository?folder=%2Fwork%2Fa%20b&file=src%2Fwhat%3F%26.ts")).toEqual({ folder: "/work/a b", file: "src/what?&.ts" });
    expect(repositoryView("repository?folder=%2Fwork")).toEqual({ folder: "/work", file: undefined });
  });
  it("is empty for any other view, and for a file without a folder", () => {
    for (const path of [undefined, "", "settings", "panel/git-widget", "repository", "repository?file=a.ts"]) expect(repositoryView(path)).toEqual({});
  });
});
