//! `@rightplace/git` methods in Rust (profile `portable-wasm-v1`).
//!
//! A port of the Node sidecar methods in `../src/methods/`. Every Tauri
//! command the sidecar reached with `ctx.invoke(cmd, args)` goes through the
//! `core.invoke` command bridge (desktop-design.md section 23.1) with the same
//! args object; the commands are declared in `applet.json`
//! `portable.commands`.
//!
//! The Zod params schemas of the TypeScript dropped unknown keys before the
//! body ran, so the args here contain only the keys the schema declares.

mod js;

use js::{to_js_string, truthy};
use rp_applet_guest::{Ctx, MethodError};
use serde_json::{json, Map, Value};

const APPLET_ID: &str = "@rightplace/git";

rp_applet_guest::methods! {
    health => health,
    getResourceContext => get_resource_context,
    status => status,
    diff => diff,
    commit => commit,
    log => log,
    logCommitFiles => log_commit_files,
    diffCommit => diff_commit,
    branches => branches,
    createBranch => create_branch,
    checkoutBranch => checkout_branch,
    stageFile => stage_file,
    unstageFile => unstage_file,
    stageFiles => stage_files,
    unstageFiles => unstage_files,
    contributors => contributors,
    activity => activity,
    fileAtRef => file_at_ref,
    fileContent => file_content,
    setRemote => set_remote,
    checkPath => check_path,
    initPath => init_path,
    call => call,
}

type R = Result<Value, MethodError>;

/// Copy the declared keys that are present; a missing required key is the
/// params validation failure the Zod schema raised.
fn pick(params: &Value, required: &[&str], optional: &[&str]) -> Result<Value, MethodError> {
    let object = params.as_object();
    let mut out = Map::new();
    for key in required {
        match object.and_then(|o| o.get(*key)) {
            Some(v) => {
                out.insert((*key).to_owned(), v.clone());
            }
            None => return Err(MethodError::invalid(format!("params.{key} is required"))),
        }
    }
    for key in optional {
        if let Some(v) = object.and_then(|o| o.get(*key)) {
            out.insert((*key).to_owned(), v.clone());
        }
    }
    Ok(Value::Object(out))
}

/// A former Core command, as the git.* row (or resources.get) that runs its code.
fn invoke(ctx: &Ctx, cmd: &str, args: Value) -> R {
    // The Git commands' own code runs behind the git.* rows (git:read / git:write).
    let row = match cmd {
        "cmd_git_status" => "git.status",
        "cmd_git_diff" => "git.diff",
        "cmd_git_commit" => "git.commit",
        "cmd_git_log" => "git.log",
        "cmd_git_log_commit_files" => "git.logCommitFiles",
        "cmd_git_diff_commit" => "git.diffCommit",
        "cmd_git_branches" => "git.branches",
        "cmd_git_create_branch" => "git.createBranch",
        "cmd_git_checkout_branch" => "git.checkoutBranch",
        "cmd_git_stage_file" => "git.stageFile",
        "cmd_git_unstage_file" => "git.unstageFile",
        "cmd_git_stage_files" => "git.stageFiles",
        "cmd_git_unstage_files" => "git.unstageFiles",
        "cmd_git_contributors" => "git.contributors",
        "cmd_git_activity" => "git.activity",
        "cmd_git_file_at_ref" => "git.fileAtRef",
        "cmd_git_file_content" => "git.fileContent",
        "cmd_git_set_remote" => "git.setRemote",
        "cmd_git_check_path" => "git.checkPath",
        "cmd_git_init_path" => "git.initPath",
        "cmd_get_resource" => {
            let id = args.get("id").cloned().unwrap_or(Value::Null);
            return Ok(ctx.op("resources.get", json!({ "id": id }))?);
        }
        other => return Err(MethodError::new(format!("unknown command {other}"))),
    };
    Ok(ctx.op(row, args)?)
}

fn health(ctx: &Ctx, _: Value) -> R {
    let applet = if ctx.applet_id.is_empty() { APPLET_ID.to_owned() } else { ctx.applet_id.clone() };
    Ok(json!({ "ok": true, "appletId": applet, "pid": 0, "nodeVersion": "unknown", "serverTs": rp_applet_guest::now_ms() as i64 }))
}

fn status(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_status", pick(&params, &["projectId"], &["folderPath"])?)
}

fn diff(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_diff", pick(&params, &["projectId", "filePath"], &["folderPath"])?)
}

fn commit(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_commit", pick(&params, &["projectId", "message"], &["folderPath", "paths"])?)
}

fn log(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_log", pick(&params, &["projectId", "skip", "limit"], &["folderPath", "allBranches"])?)
}

fn log_commit_files(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_log_commit_files", pick(&params, &["projectId", "commitHash"], &["folderPath"])?)
}

fn diff_commit(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_diff_commit", pick(&params, &["projectId", "commitHash", "filePath"], &["folderPath"])?)
}

fn branches(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_branches", pick(&params, &["projectId"], &["folderPath"])?)
}

fn create_branch(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_create_branch", pick(&params, &["projectId", "name"], &["folderPath"])?)
}

fn checkout_branch(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_checkout_branch", pick(&params, &["projectId", "name"], &["folderPath"])?)
}

fn stage_file(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_stage_file", pick(&params, &["projectId", "filePath"], &["folderPath"])?)
}

fn unstage_file(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_unstage_file", pick(&params, &["projectId", "filePath"], &["folderPath"])?)
}

fn stage_files(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_stage_files", pick(&params, &["projectId", "filePaths"], &["folderPath"])?)
}

fn unstage_files(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_unstage_files", pick(&params, &["projectId", "filePaths"], &["folderPath"])?)
}

fn contributors(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_contributors", pick(&params, &["projectId"], &["folderPath"])?)
}

fn activity(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_activity", pick(&params, &["projectId"], &["folderPath"])?)
}

fn file_at_ref(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_file_at_ref", pick(&params, &["projectId", "refSpec", "filePath"], &["folderPath"])?)
}

fn file_content(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_file_content", pick(&params, &["projectId", "filePath"], &["folderPath"])?)
}

fn set_remote(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_set_remote", pick(&params, &["projectId", "url"], &["folderPath"])?)
}

fn check_path(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_check_path", pick(&params, &["folderPath"], &[])?)
}

fn init_path(ctx: &Ctx, params: Value) -> R {
    invoke(ctx, "cmd_git_init_path", pick(&params, &["folderPath"], &[])?)
}

/// A JavaScript `number` (a JSON number).
fn count(v: &Value) -> Option<usize> {
    v.as_array().map(Vec::len)
}

fn get_resource_context(ctx: &Ctx, params: Value) -> R {
    let args = pick(&params, &["resourceId"], &[])?;
    let resource_id = args["resourceId"].as_str().unwrap_or_default().to_owned();
    let mut lines: Vec<String> = vec!["# Git Repository".into(), String::new(), format!("- **Resource:** `{resource_id}`")];

    let mut resource_name: Option<String> = None;
    let mut root_path: Value = Value::Null;
    // `cmd_git_status` requires `projectId`: the caller's param, else the Resource row's.
    let mut project_id: Value = params["projectId"].clone();
    // A failed `cmd_get_resource` degrades gracefully (the TS swallowed it).
    if let Ok(row) = invoke(ctx, "cmd_get_resource", json!({ "id": resource_id })) {
        if truthy(&row) {
            if !truthy(&project_id) && truthy(&row["projectId"]) {
                project_id = row["projectId"].clone();
            }
            if truthy(&row["name"]) {
                resource_name = Some(to_js_string(&row["name"]));
            }
            if truthy(&row["configJson"]) {
                // The parse and the property reads share one try block: any
                // failure (bad JSON, `null` config) leaves rootPath unset.
                if let Some(cfg) = row["configJson"].as_str().and_then(|s| serde_json::from_str::<Value>(s).ok()) {
                    if !cfg.is_null() {
                        // `cfg.rootPath ?? cfg.folderPath ?? null`
                        root_path = if !cfg["rootPath"].is_null() { cfg["rootPath"].clone() } else { cfg["folderPath"].clone() };
                    }
                }
            }
        }
    }

    if let Some(name) = &resource_name {
        lines.push(format!("- **Name:** {name}"));
    }
    if truthy(&root_path) {
        lines.push(format!("- **Root path:** `{}`", to_js_string(&root_path)));
    } else {
        lines.push("- **Root path:** _(unresolved)_".into());
    }
    lines.push(String::new());

    if truthy(&root_path) {
        let mut status_args = Map::new();
        if truthy(&project_id) {
            status_args.insert("projectId".into(), project_id.clone());
        }
        status_args.insert("folderPath".into(), root_path.clone());
        match invoke(ctx, "cmd_git_status", Value::Object(status_args)) {
            Ok(status) => {
                if truthy(&status) {
                    if truthy(&status["branch"]) {
                        lines.push(format!("- **Branch:** `{}`", to_js_string(&status["branch"])));
                    }
                    let (ahead, behind) = (&status["ahead"], &status["behind"]);
                    if ahead.is_number() || behind.is_number() {
                        let n = |v: &Value| if v.is_null() { "0".to_owned() } else { to_js_string(v) };
                        lines.push(format!("- **Ahead/Behind:** {} / {}", n(ahead), n(behind)));
                    }
                    lines.push(format!("- **Staged:** {}", count(&status["staged"]).unwrap_or(0)));
                    lines.push(format!("- **Unstaged:** {}", count(&status["unstaged"]).unwrap_or(0)));
                    lines.push(format!("- **Untracked:** {}", count(&status["untracked"]).unwrap_or(0)));
                }
            }
            Err(_) => lines.push("_(unable to read git status)_".into()),
        }
    }

    Ok(json!({ "markdown": format!("{}\n", lines.join("\n")) }))
}

#[cfg(test)]
mod tests;

/// `call { verb, args }`: any git.* row for the page (the same verbs the Git commands have,
/// local ones under git:read / git:write, push / pull / fetch / clone under git:remote).
fn call(ctx: &Ctx, params: Value) -> R {
    const VERBS: &[&str] = &[
        "status", "diff", "log", "logCommitFiles", "diffCommit", "branches", "contributors", "activity", "fileAtRef",
        "fileContent", "checkPath", "ignoredPaths", "tags", "searchLog", "commitPosition", "commit", "createBranch",
        "checkoutBranch", "stageFile", "stageFiles", "unstageFile", "unstageFiles", "setRemote", "createTag", "initPath",
        "push", "pull", "fetch", "clone", "worktrees", "compare", "addWorktree", "removeWorktree", "lockWorktree",
    ];
    let verb = params.get("verb").and_then(Value::as_str).unwrap_or_default();
    if !VERBS.contains(&verb) {
        return Err(MethodError::invalid(format!("unknown git verb {verb}")));
    }
    let args = params.get("args").cloned().unwrap_or_else(|| json!({}));
    Ok(ctx.op(&format!("git.{verb}"), args)?)
}
