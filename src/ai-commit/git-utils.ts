import * as vscode from 'vscode';
import simpleGit from 'simple-git';

/**
 * Get git diff for staged changes
 */
export async function getDiffStaged(repo: any): Promise<{ diff: string; error?: string }> {
    try {
        const git = simpleGit(repo.rootUri.fsPath);

        // Get staged changes
        const diff = await git.diff(['--cached']);

        if (!diff || diff.trim() === '') {
            return { diff: 'No changes staged.', error: undefined };
        }

        return { diff, error: undefined };
    } catch (error: any) {
        return {
            diff: '',
            error: error.message || 'Unknown error'
        };
    }
}

/**
 * Get repository from argument
 */
export async function getRepo(arg?: any): Promise<any> {
    const gitApi = vscode.extensions.getExtension('vscode.git')?.exports.getAPI(1);
    if (!gitApi) {
        throw new Error('Git extension not found');
    }

    if (gitApi.repositories.length === 0) {
        throw new Error('No git repository found');
    }

    if (arg?.rootUri) {
        const resourceUri = arg.rootUri;
        for (const repo of gitApi.repositories) {
            if (resourceUri.fsPath.startsWith(repo.rootUri.fsPath)) {
                return repo;
            }
        }
    }

    return gitApi.repositories[0];
}
