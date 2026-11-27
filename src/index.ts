// Git bundle entry. Cp'd ProjectGitPage handles both project-level
// (availableAsUtil) and resource-level git tabs — single component,
// propFolderPath toggles scope. Engine commands (cmd_git_*) reached
// directly via invoke() since bundle webview = host webview.

import { createElement } from "react";
import { defineApplet } from "@rightplace/applet-sdk/v2";

import App from "./App.js";
import { registerLifecycle } from "./lifecycle.js";

const APPLET_ID = "@rightplace/git";
const BUNDLE_ID = "rightplace-core-applets";

export const GIT_APPLET_ID = APPLET_ID;

export { default as WidgetPanel } from "./components/WidgetPanel.js";

export const mount = defineApplet({
  id: APPLET_ID,
  bundleId: BUNDLE_ID,
  methods: [],
  entities: [],
  events: [],
  resourceTypes: ["git_repo"],
  lifecycle: registerLifecycle,
  render: ({ ctx, tabPath }) => {
    if (tabPath === "settings" || tabPath === "agent" || tabPath === "automate") return null;
    return createElement(App, { ctx });
  },
}).mount;
