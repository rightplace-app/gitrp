import { useEffect, useState } from "react";
import type { AppletCtx } from "@rightplace/applet-sdk/v2";
import { invoke } from "./host.js";

import ProjectGitPage from "./git-page/ProjectGitPage";
import { AppletCtxProvider } from "./compat/appletCtx.js";
import { TabParamsProvider } from "./compat/useTabParams.js";
import { loadProjects } from "./compat/projectAtoms.js";
import { setViewStateBackend } from "./compat/useViewState.js";

interface Props {
  ctx: AppletCtx;
}

interface ViewStateApi {
  get?(key: string): Promise<unknown>;
  set?(key: string, value: unknown): Promise<void>;
}

interface ResourceRow {
  id: string;
  projectId: string;
  configJson?: string;
}

/** The folder of a view opened on a repository without a Resource: `repository?folder=<path>`. */
export function repositoryFolder(tabPath: string | undefined): string | undefined {
  const [view, query] = (tabPath ?? "").split("?", 2);
  if (view !== "repository") return undefined;
  return new URLSearchParams(query ?? "").get("folder") || undefined;
}

// Resource-level git tab — renders the cp'd ProjectGitPage with
// resource folderPath piped through. ProjectGitPage handles both
// project- and resource-scoped rendering via propFolderPath.
//
// Project-level usage (availableAsUtil) routes through the same
// component but without propFolderPath — host's tabParams supplies
// projectId.
//
// Note on resource folder resolution:
//   `ctx.resourceFolderPath` from buildAppletCtx reads `configJson.folderPath`.
//   git_repo resources (created by AddForm.tsx) store the path under
//   `configJson.rootPath` instead. We refetch the resource here and read
//   that field directly.
export default function App({ ctx }: Props) {
  const projectId = (ctx as unknown as { projectId?: string }).projectId;
  const openedFolder = repositoryFolder((ctx as unknown as { tabPath?: string }).tabPath);
  const [resourceFolderPath, setResourceFolderPath] = useState<string | undefined>(
    openedFolder ?? (ctx as unknown as { resourceFolderPath?: string }).resourceFolderPath,
  );

  // Bundle's compat useViewState reads via a registered backend; wire
  // it to the SDK's per-applet KV so view state survives reloads.
  useEffect(() => {
    const vs = (ctx.sdk as unknown as { viewState?: ViewStateApi } | undefined)?.viewState;
    if (!vs || typeof vs.get !== "function" || typeof vs.set !== "function") return;
    const dispose = setViewStateBackend({
      get: (key) => vs.get!(key),
      set: (key, value) => vs.set!(key, value),
    });
    return dispose;
  }, [ctx]);

  useEffect(() => {
    void loadProjects();
  }, []);

  // git_repo resources store `rootPath` in configJson; resolve it here
  // since buildAppletCtx only reads `folderPath`. Synthetic project-tool
  // resourceIds (`tool:@rightplace/git:<projectId>`) skip this — they
  // have no real resource row.
  useEffect(() => {
    const rid = ctx.resourceId;
    if (openedFolder || !rid || rid.startsWith("tool:")) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await invoke<ResourceRow | null>("cmd_get_resource", { id: rid });
        if (cancelled || !res?.configJson) return;
        const cfg = JSON.parse(res.configJson) as { rootPath?: string; folderPath?: string };
        const path = cfg.rootPath ?? cfg.folderPath;
        if (path) setResourceFolderPath(path);
      } catch (e) {
        console.warn("[@rightplace/git] resource lookup failed:", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ctx.resourceId, openedFolder]);

  const tabParams: Record<string, string> = {};
  if (projectId) tabParams.projectId = projectId;
  if (ctx.resourceId) tabParams.resourceId = ctx.resourceId;

  return (
    <AppletCtxProvider value={ctx}>
      <TabParamsProvider value={tabParams}>
        <ProjectGitPage
          projectId={projectId || ctx.resourceId}
          folderPath={resourceFolderPath}
        />
      </TabParamsProvider>
    </AppletCtxProvider>
  );
}
