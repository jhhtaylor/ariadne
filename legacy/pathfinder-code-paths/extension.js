// The last release of jhhtaylor.pathfinder-code-paths. The extension now lives on as jhhtaylor.ariadne,
// which cannot read the code paths this ID saved, so this release hands them over: it offers to install
// Ariadne, then passes each workspace's saved paths to it the next time that workspace opens.
// It contributes no commands or views, so it never clashes with Ariadne's.
const vscode = require('vscode');

const NEW_ID = 'jhhtaylor.ariadne';
const OLD_ID = 'jhhtaylor.pathfinder-code-paths';

function waitForExtension(id, ms = 60000) {
    if (vscode.extensions.getExtension(id)) {
        return Promise.resolve(true);
    }
    return new Promise(resolve => {
        const done = found => { sub.dispose(); clearTimeout(timer); resolve(found); };
        const sub = vscode.extensions.onDidChange(() => vscode.extensions.getExtension(id) && done(true));
        const timer = setTimeout(() => done(false), ms);
    });
}

async function handOver(context, saved, oneBased) {
    await vscode.extensions.getExtension(NEW_ID).activate();
    const moved = await vscode.commands.executeCommand('ariadne.adoptSavedPaths', saved, oneBased);
    await context.workspaceState.update('handedOverToAriadne', true);
    return moved;
}

async function offerUninstall(context, lead) {
    await context.globalState.update('uninstallOffered', true);
    const choice = await vscode.window.showInformationMessage(
        `${lead} Ariadne takes over from here. Any other workspace with saved code paths moves them across the first time you open it, so keep Pathfinder installed until then.`,
        'Uninstall Pathfinder'
    );
    if (choice) {
        await vscode.commands.executeCommand('workbench.extensions.uninstallExtension', OLD_ID);
    }
}

async function activate(context) {
    const saved = context.workspaceState.get('pathfinder.codePaths', []);
    const oneBased = context.workspaceState.get('pathfinder.lineNumbers1Based', false);
    const pending = saved.length > 0 && !context.workspaceState.get('handedOverToAriadne', false);
    const count = `${saved.length} saved code path${saved.length === 1 ? '' : 's'}`;

    if (!vscode.extensions.getExtension(NEW_ID)) {
        const choice = await vscode.window.showInformationMessage(
            pending
                ? `Pathfinder is now Ariadne, published as a new extension. Install it and the ${count} in this workspace come with you.`
                : 'Pathfinder is now Ariadne, published as a new extension. Install it to keep getting updates.',
            'Install Ariadne'
        );
        if (choice !== 'Install Ariadne') {
            return;
        }
        await vscode.commands.executeCommand('workbench.extensions.installExtension', NEW_ID);
        if (!(await waitForExtension(NEW_ID))) {
            vscode.window.showWarningMessage('Ariadne is installing. Reload the window and your code paths will move across.');
            return;
        }
    }

    if (pending) {
        const moved = await handOver(context, saved, oneBased);
        await offerUninstall(context, `Moved ${moved} of the ${count} in this workspace to Ariadne.`);
    } else if (!context.globalState.get('uninstallOffered', false)) {
        await offerUninstall(context, 'Ariadne is installed.');
    }
}

module.exports = { activate, deactivate() {} };
