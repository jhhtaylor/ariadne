import * as vscode from 'vscode';
import * as path from 'path';
import { CodePath, PathStep } from './models/CodePath';

// Just the slice of the built-in Git extension API this file uses.
interface GitRepository {
    rootUri: vscode.Uri;
    getMergeBase(ref1: string, ref2: string): Promise<string | undefined>;
    diffWith(ref: string, path: string): Promise<string>;
    show(ref: string, path: string): Promise<string>;
}
interface GitAPI {
    getRepository(uri: vscode.Uri): GitRepository | null;
    toGitUri(uri: vscode.Uri, ref: string): vscode.Uri;
}

export type StepView = 'auto' | 'diff' | 'editor';
type FileChange = 'added' | 'modified' | 'unchanged';

const DEFAULT_BASE_CANDIDATES = ['origin/main', 'origin/master', 'main', 'master'];

export function stepView(): StepView {
    return vscode.workspace.getConfiguration('ariadne').get<StepView>('stepView', 'auto');
}

export function opensInPreview(asDiff: boolean, invert = false): boolean {
    const setting = vscode.workspace.getConfiguration('ariadne').get<string>('previewTabs', 'diffs');
    const preview = setting === 'all' || (setting === 'diffs' && asDiff);
    return invert ? !preview : preview;
}

async function getGitApi(): Promise<GitAPI | undefined> {
    const extension = vscode.extensions.getExtension<{ getAPI(version: 1): GitAPI }>('vscode.git');
    if (!extension) {
        return undefined;
    }
    const exports = extension.isActive ? extension.exports : await extension.activate();
    return exports.getAPI(1);
}

async function resolveBase(repo: GitRepository): Promise<string | undefined> {
    const configured = vscode.workspace.getConfiguration('ariadne').get<string>('diffBase', '').trim();
    const candidates = configured ? [configured] : DEFAULT_BASE_CANDIDATES;
    for (const ref of candidates) {
        try {
            const base = await repo.getMergeBase('HEAD', ref);
            if (base) {
                return base;
            }
        } catch { /* ref does not exist, try the next one */ }
    }
    return configured ? undefined : 'HEAD';
}

async function gitContext(uri: vscode.Uri, warn: boolean) {
    const git = await getGitApi();
    const repo = git?.getRepository(uri);
    if (!git || !repo) {
        if (warn) {
            vscode.window.showWarningMessage('Open Changes needs the file to be inside a Git repository.');
        }
        return undefined;
    }
    const base = await resolveBase(repo);
    if (!base) {
        if (warn) {
            vscode.window.showWarningMessage('Could not find the "ariadne.diffBase" ref in this repository.');
        }
        return undefined;
    }
    return { git, repo, base };
}

async function fileChange(repo: GitRepository, base: string, uri: vscode.Uri): Promise<FileChange> {
    let patch = '';
    try {
        patch = await repo.diffWith(base, uri.fsPath);
    } catch { /* treat as no diff and check whether the file exists at the base */ }
    if (patch.includes('\nnew file mode')) {
        return 'added';
    }
    if (patch.trim()) {
        return 'modified';
    }
    // Untracked files have no diff, so tell them apart from unchanged ones by looking at the base.
    try {
        await repo.show(base, uri.fsPath);
        return 'unchanged';
    } catch {
        return 'added';
    }
}

// A diff of a brand new or untouched file says nothing the file itself doesn't, and context steps are there for unchanged code.
export async function stepOpensAsDiff(step: PathStep): Promise<boolean> {
    const view = stepView();
    if (view !== 'auto') {
        return view === 'diff';
    }
    if (step.kind === 'context' || !step.resourceUri) {
        return false;
    }
    const ctx = await gitContext(step.resourceUri, false);
    return !!ctx && await fileChange(ctx.repo, ctx.base, step.resourceUri) === 'modified';
}

// Returns the diff's modified-side editor, or undefined when no diff could be opened.
export async function openStepChanges(
    step: PathStep,
    options: { viewColumn?: vscode.ViewColumn; warn?: boolean; preview?: boolean } = {}
): Promise<vscode.TextEditor | undefined> {
    const uri = step.resourceUri;
    if (!uri) {
        return undefined;
    }
    const ctx = await gitContext(uri, options.warn ?? true);
    if (!ctx) {
        return undefined;
    }

    const line = Math.max(0, (step.lineNumber ?? 1) - 1);
    const label = ctx.base === 'HEAD' ? 'HEAD' : ctx.base.slice(0, 7);
    await vscode.commands.executeCommand(
        'vscode.diff',
        ctx.git.toGitUri(uri, ctx.base),
        uri,
        `${path.basename(uri.fsPath)} (${label} ↔ Working Tree)`,
        { selection: new vscode.Range(line, 0, line, 0), viewColumn: options.viewColumn, preview: options.preview ?? opensInPreview(true) }
    );
    const active = vscode.window.activeTextEditor;
    return active?.document.uri.toString() === uri.toString() ? active : undefined;
}

// Every file the path changes, in one scrolling diff, ordered by each file's first step.
export async function openPathChanges(codePath: CodePath) {
    const uris = new Map<string, vscode.Uri>();
    for (const step of codePath.steps) {
        if (step.resourceUri && !uris.has(step.resourceUri.toString())) {
            uris.set(step.resourceUri.toString(), step.resourceUri);
        }
    }
    const resources: [vscode.Uri, vscode.Uri | undefined, vscode.Uri][] = [];
    for (const uri of uris.values()) {
        const ctx = await gitContext(uri, false);
        if (!ctx) {
            continue;
        }
        const change = await fileChange(ctx.repo, ctx.base, uri);
        if (change !== 'unchanged') {
            resources.push([uri, change === 'added' ? undefined : ctx.git.toGitUri(uri, ctx.base), uri]);
        }
    }
    if (resources.length === 0) {
        vscode.window.showInformationMessage(`No files in "${codePath.label}" have changed since the base branch.`);
        return;
    }
    await vscode.commands.executeCommand('vscode.changes', `${codePath.label} (Changes)`, resources);
}
