<p align="center">
  <img src="media/ariadne.png" alt="Ariadne logo" width="200"/>
</p>

# Ariadne: Review AI Agent Code Changes

Review what your coding agent wrote one step at a time, in the order the code runs.

Your agent (Claude Code, GitHub Copilot agent mode, Codex, Cursor or any other) leaves a small `.ariadne.json` file next to its changes. Ariadne turns that file into a walkthrough inside VS Code. Each step jumps to the line, shows the agent's note beside it, and opens a diff against your base branch when the file changed. You tick steps off as you review them, and the path map shows how each step calls the next.

Ariadne was called Pathfinder until version 0.4.0.

![Ariadne in action](media/ariadne-demo.gif)

## How it works

1. **Teach your agent the format.** Add the [Ariadne agent skill](agent-skills/ariadne-path/SKILL.md) to your repo, or paste the short instruction below into `CLAUDE.md` or `AGENTS.md`.
2. **Let it work.** When the agent finishes a feature or ticket, it writes `<ticket>.ariadne.json` in the repo root, listing the lines that matter in the order they run, with a note on each.
3. **Walk the path.** Ariadne notices the new file and asks if you want to review it. Step through with `Cmd+Alt+Down` (`Ctrl+Alt+Down` on Windows and Linux), or tick each step and move on with `Cmd+Alt+Enter` (`Ctrl+Alt+Enter`).
4. **Send feedback.** Comment on any step, then **Copy Feedback for Agent** and paste it into the agent's chat. When the agent updates the file, Ariadne reloads it and keeps your ticks on the steps that didn't change.

## Why a path instead of a diff

A diff shows every changed line, file by file in alphabetical order. A reviewer has to rebuild the flow in their head. An Ariadne path starts at the entry point and follows the code from there:

- It can include unchanged lines marked as context, so you see the code that explains the change as well as the change itself.
- The path map uses your language server's call hierarchy to label whether each step calls the next one or returns to it.
- Everything happens in your editor, so go to definition, hover and your tests all work while you review.
- Review progress is saved, and the file can be shared with a teammate or pasted into a pull request as a Mermaid diagram.

## Set up your agent

**Agent skill.** Copy [`agent-skills/ariadne-path`](agent-skills/ariadne-path) into `.claude/skills/` for Claude Code or `.github/skills/` for GitHub Copilot. The agent then writes a path file whenever it finishes a change, or when you ask for one.

**Or a few lines of instructions.** Paste this into your `CLAUDE.md`, `AGENTS.md` or equivalent:

```markdown
When you finish a feature or ticket, write `<ticket>.ariadne.json` in the repo root so I can review it
with the Ariadne VS Code extension. Format: { "label", "summary", "steps": [{ "filePath", "lineNumber",
"codeSnippet", "customLabel", "detail", "kind" }] }. filePath is relative to the repo root, lineNumber is
1-based, codeSnippet is the trimmed text of that line, customLabel is a short note (under 60 characters),
detail explains why the code is there, and kind is "new", "changed", "context" or "test". Order the steps in
the order the code runs, starting at the entry point, and include only the lines a reviewer needs to
understand the change. If the change spans several repos, add "repo" (the repo name) to each step.
```

Only `label`, `steps`, `filePath` and `lineNumber` are required:

```json
{
  "label": "PROJ-123 Token refresh",
  "summary": "Expired access tokens are now refreshed once before the request is retried.",
  "steps": [
    {
      "filePath": "src/api/client.ts",
      "lineNumber": 42,
      "codeSnippet": "if (res.status === 401 && !retried) {",
      "customLabel": "Catch the 401",
      "kind": "changed",
      "detail": "Only retries once, so a revoked refresh token cannot loop."
    }
  ]
}
```

The file can also hold an array of paths, or `{ "paths": [...] }`.

## Watch the tour

[![Trailer and feature tour on YouTube](https://img.youtube.com/vi/xOl4pF0YOAk/maxresdefault.jpg)](https://youtu.be/xOl4pF0YOAk)

The first minute is the trailer, followed by a tour of every feature.

## Features

- **Guided review**: step through a path with keyboard shortcuts, the status bar, or Play mode, which walks through every step on a timer
- **Diffs where they help**: a step whose file changed opens as a diff against your base branch, and the toolbar switches between diffs and the plain editor
- **Open All Changes**: every file a path changed in one scrolling diff, in the order the path visits them
- **Inline notes**: each step's number and note appear at the end of its line, with a hover for details and next and previous links
- **Path map**: a side panel that follows you through the path, showing which function each step sits in and whether it calls, or returns to, the next one
- **Picks up your agent's files**: a new path file asks to be reviewed, and an updated one reloads in place, keeping your ticks and comments
- **Review tracking**: tick off steps as you review them, or tick and move on in one keystroke, and see progress in the sidebar, the path map and the status bar
- **Feedback for your agent**: comment on steps, then copy every comment, with the file, line and code it refers to, as a prompt for the agent
- **Lost steps flagged**: a step whose code has been deleted or rewritten shows a warning instead of silently pointing at the wrong line
- **Step kinds**: mark steps as new, changed, context or test code, each with its own icon and colour
- **Shareable files**: exported files use workspace-relative paths and can span several repositories, so they work on a teammate's machine
- **Copy as Mermaid**: paste a path into a PR description or doc as a diagram
- **Call hierarchy view**: every method in the active file and the workspace methods it calls
- **Your own paths**: right-click any line to add it to a path, for onboarding, debugging or documenting a flow by hand

## Usage

### Call Hierarchy View

The Call Hierarchy panel sits under Code Paths in the Ariadne sidebar and refreshes automatically when you switch files. It shows every method in the active file along with the workspace methods each one calls, up to 3 levels deep by default.

- Click any node to navigate to that method
- Use the depth toggle buttons in the panel toolbar to switch between 3 levels and all levels
- Pressing back after navigating to a child method returns you to the parent method in the original file
- Recursive calls are shown as non-expandable leaf nodes labelled `methodName (recursive)`
- Right-click any node to go to its definition or add it to a code path

### Creating a Code Path

1. Click the `+` icon in the Ariadne sidebar, or
2. Use the command palette: `Ariadne: Create New Code Path`
3. Enter a name for your code path (e.g., "User Authentication Flow")

### Adding Steps to a Path

1. Navigate to the line of code you want to add
2. Right-click in the editor
3. Select `Add to Code Path...`
4. Choose which code path to add it to, or create a new one

Alternatively, use the keyboard shortcut:
- **Mac**: `Cmd+Alt+P`
- **Windows/Linux**: `Ctrl+Alt+P`

### Navigating Through Steps

#### From the Sidebar
Click on any step in the sidebar to jump to that location in your code.

#### Using Keyboard Shortcuts
- **Next Step**: `Cmd+Alt+Down` (Mac) or `Ctrl+Alt+Down` (Windows/Linux)
- **Previous Step**: `Cmd+Alt+Up` (Mac) or `Ctrl+Alt+Up` (Windows/Linux)

### Playing a Code Path

Click the play icon (▶) next to a code path in the sidebar to automatically walk through all steps with a 1.5-second delay between each step.

### Managing Code Paths

- **Rename**: Click the pencil icon next to a code path
- **Delete**: Click the trash icon next to a code path
- **Remove Step**: Click the trash icon next to a specific step
- **Label a Step**: Click the pencil icon next to a step (or right-click → Rename Step...) to append a note to its label, e.g. `Step 1: handler.ts — validate input`. Leave empty to clear.
- **Summary**: Right-click a code path and choose Edit Summary... to describe what it covers and why
- **Copy**: Right-click a step and open the Copy menu for its relative path (with or without the line), absolute path, file name, @ mention, repo name, or **Copy Step With Code**. That last one copies a comment naming the repo, file, line and step note, with the line of code under it. Right-click a code path to copy every step with its code, the list of files it touches, or a Mermaid diagram

### Reviewing a Code Path

While you walk a path, the step you are on is highlighted in the sidebar and shown in the status bar (click it to move on). Every step line in an open editor shows its number and note at the end of the line. Hover over the line for the step's details, the path summary, and links to the previous and next step, the path map, and the file's changes.

Click the map icon next to a code path to open the **Path Map**. It lists the steps grouped by file, names the function each step sits in, and labels how each step connects to the next. Those labels come from the code itself, using the language server's call hierarchy, with a text search as a fallback for languages that lack one:

- **calls**: the next step's function is called from this one
- **returns to**: this step's function was called from the next one
- **same function**: both steps are in the same function
- **then**: no call between them was found

Right-click a step and choose **Set Kind...** to mark it as **New** (code added for this change), **Changed** (existing code modified), **Context** (unchanged code that explains the flow) or **Test**. Kinds show as coloured icons in the sidebar, as tags in the path map, inline notes and hover, and as coloured outlines in Mermaid diagrams.

Tick the checkbox on a step once you have reviewed it, or press `Cmd+Alt+Enter` (`Ctrl+Alt+Enter` on Windows and Linux) to tick the step you are on and go to the next one. The hover has the same **Reviewed, next** link.

To leave feedback, right-click a step and choose **Add Review Comment...**, or use the **Comment** link in its hover. Commented steps say so in the sidebar, the hover and the path map. When you are done, right-click the path and choose **Copy Feedback for Agent**. It copies a prompt listing each comment with its file, line and code, plus any steps that no longer point at their code, ready to paste into the agent's chat. Comments and ticks stay on your machine and are never written to exported files.

If a step's code has been deleted or rewritten, so its `codeSnippet` is nowhere in the file, the step shows a warning icon and "line not found", and going to it tells you it is showing the line where the code used to be.

When a step's file has changed, clicking the step opens a diff against the merge base with your main branch (or `ariadne.diffBase` if set), with the step's line selected. New files, unchanged files and context steps open in the plain editor. The toolbar button in the Code Paths view switches between this, always opening a diff, and always opening the editor. Diffs open in a preview tab, so stepping through a path reuses one tab instead of piling them up, while files you open stay open. The `ariadne.previewTabs` setting changes this, and Cmd+click (Ctrl+click on Windows and Linux) on a step in the path map does the opposite for that click. Right-click a step and choose **Open Changes** for its diff at any time, or right-click a code path and choose **Open All Changes** to scroll through every file it changed in one diff, in the order the path visits them.

### Importing and Exporting

Click the import icon at the top of the Code Paths view. Ariadne lists every `*ariadne*.json` file in the workspace (and older `*pathfinder*.json` files), newest first, so most imports never open a file dialog. Choose **Browse...** to pick a file elsewhere; the dialog opens in the folder of the file you are editing. You can also right-click any `.json` file in the Explorer and choose **Import into Ariadne**.

Ariadne also watches the workspace for path files. When an agent writes a new one, a notification offers to review it, which imports it, opens its path map and goes to the first step. When an agent updates a file you have already imported, it reloads in place. Turn this off with `ariadne.watchPathFiles`.

Re-importing a file replaces paths with the same `id` (or the same label when there is no `id`), so you can import an updated file without getting duplicates. Ticks and comments carry over to every step whose line of code is unchanged. If code has moved since the file was written, each step follows its `codeSnippet` to the line where it now lives.

Export is under the `...` menu. Each step is saved relative to its Git repository, along with the repository's name (taken from its `origin` remote), so a file you share works on someone else's machine. A path can span several repositories: open them together in a multi-root workspace, and on import each step is matched to the workspace folder of the repo it names. Older files with absolute paths are matched to the current workspace when imported.

## Use it in the VS Code Agents window

The Agents window only runs a short list of extensions by default. To turn Ariadne on there, add this to your user settings and reopen the window:

```json
"extensions.supportAgentsWindow": { "jhhtaylor.ariadne": true }
```

## Commands

- `Ariadne: Import Code Paths...` - Import from a workspace file or browse for one
- `Ariadne: Go to Next Step` - Navigate to the next step
- `Ariadne: Go to Previous Step` - Navigate to the previous step
- `Ariadne: Show Path Map` - Open the path map for the current code path
- `Ariadne: Open All Changes` - Diff every file the current code path changed
- `Ariadne: Mark Reviewed and Go to Next Step` - Tick the current step and move on (`Cmd+Alt+Enter` / `Ctrl+Alt+Enter`)
- `Ariadne: Add Review Comment...` - Comment on the current step
- `Ariadne: Copy Feedback for Agent` - Copy every comment on the current path as a prompt for your agent
- `Ariadne: Copy as Mermaid Diagram` - Copy a code path as a Mermaid flowchart
- `Ariadne: Create New Code Path` - Create a new code path
- `Ariadne: Add to Code Path...` - Add current line to a code path
- `Ariadne: Export Code Paths...` - Export all code paths to a JSON file

## Extension Settings

Code paths are saved per workspace.

- `ariadne.stepView`: how a step opens: `auto` (a diff when its file changed, default), `diff` or `editor`
- `ariadne.watchPathFiles`: offer new path files for review and reload updated ones (default `true`)
- `ariadne.previewTabs`: which steps open in a preview tab that the next step reuses: `diffs` (default), `all` or `none`. Cmd+click (Ctrl+click) a step in the path map to do the opposite
- `ariadne.diffBase`: Git ref for diffs; empty uses the merge base with `origin/main`, `origin/master`, `main` or `master`
- `ariadne.showInlineNotes`: show step notes at the end of their lines (default `true`)
- `ariadne.showReviewCheckboxes`: show review checkboxes on steps (default `true`)
- `ariadne.importExportDirectory`: fixed folder for the import and export dialogs
- `ariadne.playDelaySeconds`: delay between steps when playing a path (default `1.5`)
- `ariadne.promptForName`: ask for a name when creating a path (default `false`)
- `ariadne.callHierarchy.excludeExternalPackages`: hide calls into third-party code in the call hierarchy (default `true`)

### Coming from Pathfinder

Ariadne was published as Pathfinder (`jhhtaylor.pathfinder-code-paths`) until 0.4.0. Pathfinder's last update offers to install Ariadne and brings each workspace's saved code paths across the next time you open it. `*.pathfinder.json` files still import. Settings moved from `pathfinder.*` to `ariadne.*`, so copy any you changed across to the new names.

## Call Hierarchy Language Compatibility

The Call Hierarchy view depends on the installed language server extension advertising outgoing call hierarchy support. Languages tested:

| Language | Extension required | Call Hierarchy |
|---|---|---|
| TypeScript / JavaScript | Built-in | ✅ Full tree |
| Go | gopls | ✅ Full tree |
| Java | Language Support for Java (Red Hat) | ✅ Full tree |
| Python | Pylance | ✅ Full tree |
| C / C++ | clangd | ✅ Full tree |
| Rust | rust-analyzer | ⚠️ Works, some known bugs |
| C# | OmniSharp / C# Dev Kit | ✅ Best-effort tree (via definition lookup) |
| Ruby | Solargraph / Ruby LSP | ✅ Best-effort tree (via definition lookup) |
| PHP | Intelephense | ✅ Best-effort tree (via definition lookup) |
| Kotlin | Kotlin Language Server | ✅ Best-effort tree (via definition lookup) |

Languages in the "best-effort" row use definition and implementation lookup to build the call tree. Expansion may be incomplete for calls through dynamic dispatch or lambdas. A banner in the panel indicates this mode.

**Interface / abstract calls**: for all languages, Ariadne prefers the concrete implementation over the interface declaration when building the call tree. Right-clicking a node and choosing **Go to Definition** navigates to the interface or abstract declaration instead. The Code Paths feature works for all languages regardless.

## Requirements

VS Code version 1.99.0 or higher

## Support the creator

<a href="https://www.buymeacoffee.com/jhhtaylor" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" width="217" height="60"></a>

Ariadne is free. If it saves you time, a coffee helps me keep building it.

## Known Issues

If you encounter any problem, please open an [Issue](https://github.com/jhhtaylor/ariadne/issues) on the GitHub repository.

## Release Notes

See [CHANGELOG.md](CHANGELOG.md) for a detailed list of changes and releases.
