// Git: one page drawn two ways by ctx.tabPath (in-app layout): the Git page for a git_repo
// Resource or a project, and the Git side panel ("panel/git-widget").

import { createElement } from "react";
import { defineApplet, type AppletCtx } from "@rightplace/applet-sdk/v2";

import App from "./App.js";
import GitPanel from "./widgets/GitPanel.js";
import { setGitCtx } from "./host.js";
import { setFrameCtx } from "./host-stubs/frame-ctx.js";
import { loadProjects } from "./compat/projectAtoms.js";

const APPLET_ID = "@rightplace/git";

export const GIT_APPLET_ID = APPLET_ID;

export const mount = defineApplet({
  id: APPLET_ID,
  bundleId: APPLET_ID,
  resourceTypes: ["git_repo"],
  render: ({ ctx, tabPath }) => {
    setGitCtx(ctx as AppletCtx);
    setFrameCtx(ctx as AppletCtx);
    void loadProjects();
    if (tabPath === "settings" || tabPath === "agent" || tabPath === "automate") return null;
    if (tabPath === "panel/git-widget") return createElement(GitPanel);
    return createElement(App, { ctx });
  },
}).mount;
