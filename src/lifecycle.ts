// Git resources are pointers — repository lives at configJson.folderPath
// (or the project's folder when omitted). No on-disk init step the
// applet needs to drive, so resource lifecycle is a no-op. (`git.initPath`
// is invoked from the AddForm when the user picks "init" mode.)
//
// We use the lifecycle hook to seed the bundle-local `projectsAtom`
// (cmd_list_projects). The cp'd ProjectGitPage reads it to resolve
// `projectId → folderPath` for project-scope mounts (no resource).
import type { AppletCtx } from "@rightplace/applet-sdk/v2";
import { loadProjects } from "@rightplace/applet-host-compat/compat/projectAtoms";

export async function registerLifecycle(_ctx: AppletCtx): Promise<void> {
  void loadProjects();
}
