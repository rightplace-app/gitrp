import { atom, getDefaultStore } from "jotai";
import { gitCtx } from "../host.js";

/**
 * Bundle-side stand-in for the host's projectAtoms module.
 *
 * The host's atom (apps/rightplace-core/src/stores/projectAtoms.ts) is the
 * canonical list of projects, kept in sync via Tauri events and a debounced
 * invoke pipeline. Bundles only need read access for ported source that does
 * `projects.find(p => p.id === res.projectId)?.folderPath` etc., so this
 * shim exposes a small lazy-loaded list backed by `cmd_list_projects`.
 *
 * `loadProjects()` should be called from each applet's mount.tsx so the
 * atom is populated before consumers read it.
 */

export interface Project {
  id: string;
  name: string;
  slug?: string;
  folderPath: string;
  description?: string;
  isSystem?: boolean;
}

export const projectsAtom = atom<Project[]>([]);
export const activeProjectIdAtom = atom<string | null>(null);

const store = getDefaultStore();

export async function loadProjects(): Promise<Project[]> {
  try {
    const list = ((await gitCtx().sdk.projects?.list()) ?? []) as unknown as Project[];
    store.set(projectsAtom, list);
    return list;
  } catch (e) {
    console.warn("[compat/projectAtoms] cmd_list_projects failed:", e);
    return [];
  }
}
