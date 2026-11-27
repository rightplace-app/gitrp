import { useState, useCallback } from "react";
import { hostInvoke as invoke, hostFolderDialog } from "@rightplace/applet-host-compat/host-invoke";
import { Modal, Button, Input, Label } from "@rightplace/ui";
import { FolderOpen, Loader2, Check, GitBranch, AlertCircle } from "lucide-react";
import { NameEnvironmentRow, type Environment } from "@/components/resource/NameEnvironmentRow";

interface AddGitFormProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  onCreated: (info?: { id: string; resourceType: string; name: string }) => void;
  embedded?: boolean;
}

export default function AddGitForm({
  open,
  onClose,
  projectId,
  onCreated,
  embedded = false,
}: AddGitFormProps) {
  const [name, setName] = useState("");
  const [folderPath, setFolderPath] = useState("");
  const [environment, setEnvironment] = useState<Environment>("none");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasGit, setHasGit] = useState<boolean | null>(null);
  const [initializing, setInitializing] = useState(false);

  const reset = useCallback(() => {
    setName("");
    setFolderPath("");
    setEnvironment("none");
    setError(null);
    setSubmitting(false);
    setHasGit(null);
    setInitializing(false);
  }, []);

  const handleClose = useCallback(() => {
    reset();
    onClose();
  }, [reset, onClose]);

  const handleBrowse = useCallback(async () => {
    let selected: string | string[] | null = null;
    try {
      selected = await hostFolderDialog({ multiple: false });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return;
    }
    if (typeof selected === "string" && selected) {
      setFolderPath(selected);
      setError(null);
      if (!name) {
        const parts = selected.replace(/[/\\]+$/, "").split(/[/\\]/);
        setName(parts[parts.length - 1] || "");
      }
      // Check if .git exists
      try {
        const exists = await invoke<boolean>("cmd_git_check_path", { folderPath: selected });
        setHasGit(exists);
      } catch {
        setHasGit(false);
      }
    }
  }, [name]);

  const handleInitGit = useCallback(async () => {
    if (!folderPath) return;
    setInitializing(true);
    setError(null);
    try {
      await invoke("cmd_git_init_path", { folderPath });
      setHasGit(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setInitializing(false);
    }
  }, [folderPath]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!folderPath) { setError("Please select a folder"); return; }
    if (!trimmedName) { setError("Name is required"); return; }

    setSubmitting(true);
    setError(null);
    try {
      const resource = await invoke<{ id: string }>("cmd_create_resource", {
        params: {
          projectId,
          name: trimmedName,
          resourceType: "git_repo",
          provider: "local",
          environment,
          status: "active",
          configJson: JSON.stringify({ rootPath: folderPath }),
          origin: "core/add_git_repo",
        },
      });
      reset();
      onCreated({ id: resource.id, resourceType: "git_repo", name: trimmedName });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }, [name, folderPath, environment, projectId, reset, onCreated]);

  if (!open) return null;

  const formContent = (
    <form onSubmit={handleSubmit} className={embedded ? "comp-add-git-form flex flex-1 flex-col" : "comp-add-git-form flex h-[460px] flex-col"}>
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
        {/* Folder Path */}
        <div className="space-y-1.5">
          <Label>Repository Folder</Label>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={handleBrowse} className="shrink-0">
              <FolderOpen size={14} />
              Choose Folder
            </Button>
            {folderPath && (
              <span className="truncate opacity-70">{folderPath}</span>
            )}
          </div>
        </div>

        {/* Git status indicator */}
        {folderPath && hasGit !== null && (
          <div className="comp-add-git-form__git-status flex items-center gap-2 rounded-md px-3 py-2"
            style={{ backgroundColor: hasGit ? "rgba(34, 197, 94, 0.1)" : "rgba(234, 179, 8, 0.1)" }}
          >
            {hasGit ? (
              <>
                <GitBranch size={14} className="shrink-0" style={{ color: "rgb(34, 197, 94)" }} />
                <span>Git repository detected</span>
              </>
            ) : (
              <>
                <AlertCircle size={14} className="shrink-0" style={{ color: "rgb(234, 179, 8)" }} />
                <span className="flex-1">No git repository found in this folder</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleInitGit}
                  disabled={initializing}
                  className="shrink-0"
                >
                  {initializing ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <GitBranch size={13} />
                  )}
                  {initializing ? "Initializing..." : "Initialize Git"}
                </Button>
              </>
            )}
          </div>
        )}

        {/* Name + Environment */}
        <NameEnvironmentRow
          name={name}
          onNameChange={setName}
          environment={environment}
          onEnvironmentChange={setEnvironment}
          namePlaceholder="e.g. My App Repo"
        />

        {/* Error */}
        {error && (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-destructive">
            {error}
          </p>
        )}
      </div>

      {/* Footer */}
      <div className="flex gap-2 px-5 py-4">
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={handleClose}
          disabled={submitting}
          className="flex-1"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="lg"
          disabled={submitting || !folderPath}
          className="flex-1"
        >
          {submitting ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Check size={14} />
          )}
          {submitting ? "Creating..." : "Add Git Repo"}
        </Button>
      </div>
    </form>
  );

  if (embedded) return formContent;

  return (
    <Modal open={open} onClose={handleClose}>
      <Modal.Header>Add Git Repository</Modal.Header>
      <Modal.Body>{formContent}</Modal.Body>
    </Modal>
  );
}
