// The Git page's reach into RightPlace (in-app layout). `invoke` keeps the page's former
// command calls readable: git commands become this Applet's `call` method (the git.* rows);
// the rest map to the SDK. Set once by mount().

import type { AppletCtx } from "@rightplace/applet-sdk/v2";

let current: AppletCtx | null = null;

export function setGitCtx(ctx: AppletCtx): void {
  current = ctx;
}

export function gitCtx(): AppletCtx {
  if (!current) throw new Error("git: the page has no ctx yet");
  return current;
}

const camel = (snake: string) => snake.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

export async function invoke<T = unknown>(cmd: string, args: Record<string, unknown> = {}): Promise<T> {
  const ctx = gitCtx();
  switch (cmd) {
    case "cmd_get_resource":
      return (await ctx.sdk.resources!.get(String(args.id ?? ""))) as T;
    case "cmd_update_resource":
      return (await ctx.sdk.resources!.update(String(args.id ?? ""), (args.params ?? {}) as Record<string, unknown>)) as T;
    case "cmd_appcache_get": {
      const value = await ctx.sdk.viewState?.get(`${String(args.namespace)}:${String(args.key)}`);
      return (value ?? null) as T;
    }
    case "cmd_appcache_set":
      await ctx.sdk.viewState?.set(`${String(args.namespace)}:${String(args.key)}`, args.value);
      return null as T;
    case "cmd_github_status":
      return null as T;
    case "cmd_git_init_project":
      return invoke<T>("cmd_git_init_path", { folderPath: args.folderPath });
    case "cmd_git_export_project":
    case "cmd_git_import_project":
      return null as T;
    case "cmd_update_project":
      throw new Error("Moving the project folder is not available here");
    default:
      break;
  }
  if (!cmd.startsWith("cmd_git_")) throw new Error(`${cmd} is not available`);
  const call = (ctx.methods as unknown as Record<string, (p: unknown) => Promise<unknown>>)["@rightplace/git.call"];
  return (await call({ verb: camel(cmd.slice("cmd_git_".length)), args })) as T;
}
