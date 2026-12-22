/**
 * A view opened on a repository without a Resource: `repository?folder=<path>`, and with
 * `&file=<path in the repository>` the changed file to show first.
 */
export function repositoryView(tabPath: string | undefined): { folder?: string; file?: string } {
  const at = (tabPath ?? "").indexOf("?");
  if (at < 0 || tabPath!.slice(0, at) !== "repository") return {};
  const query = new URLSearchParams(tabPath!.slice(at + 1));
  const folder = query.get("folder") || undefined;
  return folder ? { folder, file: query.get("file") || undefined } : {};
}
