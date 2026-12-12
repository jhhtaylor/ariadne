import * as vscode from 'vscode';
import * as path from 'path';
import { PathfinderDataProvider } from './pathfinderDataProvider';
import { parsePathFile } from './pathFile';

const SETTLE_MS = 800;   // agents often write a file in several passes
const BULK_LIMIT = 3;    // more files than this at once is a branch switch or a pull, not an agent

// Notices path files an agent writes or updates. A new path asks to be reviewed; a path that is
// already imported reloads in place, keeping the reviewer's ticks and comments.
export function watchPathFiles(provider: PathfinderDataProvider): vscode.Disposable {
    const watcher = vscode.workspace.createFileSystemWatcher('**/*{ariadne,pathfinder}*.json');
    const pending = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const queue = (uri: vscode.Uri) => {
        if (!vscode.workspace.getConfiguration('ariadne').get<boolean>('watchPathFiles', true)
            || uri.fsPath.split(path.sep).includes('node_modules') || provider.wroteRecently(uri)) {
            return;
        }
        pending.add(uri.toString());
        clearTimeout(timer);
        timer = setTimeout(() => {
            const uris = [...pending].map(u => vscode.Uri.parse(u));
            pending.clear();
            if (uris.length <= BULK_LIMIT) {
                uris.forEach(u => handle(provider, u));
            }
        }, SETTLE_MS);
    };

    return vscode.Disposable.from(
        watcher,
        watcher.onDidCreate(queue),
        watcher.onDidChange(queue),
        { dispose: () => clearTimeout(timer) }
    );
}

async function handle(provider: PathfinderDataProvider, uri: vscode.Uri) {
    let labels: string[];
    let allImported: boolean;
    try {
        const data = parsePathFile(Buffer.from(await vscode.workspace.fs.readFile(uri)).toString('utf8'));
        labels = data.map(p => p.label);
        allImported = data.every(p => provider.findImported(p));
    } catch {
        return;  // half-written, or not a path file at all
    }
    const name = labels.length === 1 ? `"${labels[0]}"` : `${labels.length} code paths`;

    if (allImported) {
        const result = await provider.importFromUri(uri, true);
        if (result) {
            vscode.window.setStatusBarMessage(`$(sync) Ariadne reloaded ${name} from ${path.basename(uri.fsPath)}`, 6000);
        }
        return;
    }

    const choice = await vscode.window.showInformationMessage(
        labels.length === 1
            ? `${name} is ready to review.`
            : `${path.basename(uri.fsPath)} has ${name} ready to review.`,
        'Review', 'Not now'
    );
    if (choice !== 'Review') {
        return;
    }
    const result = await provider.importFromUri(uri, true);
    const first = result?.paths[0];
    if (first) {
        await vscode.commands.executeCommand('ariadne.showPathMap', first.id);
        if (first.steps.length > 0) {
            await vscode.commands.executeCommand('ariadne.goToStep', first.id, 1);
        }
    }
}
