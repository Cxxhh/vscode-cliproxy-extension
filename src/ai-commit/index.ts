import * as vscode from 'vscode';
import { AICommitConfig } from './config';
import { getRepo, getDiffStaged } from './git-utils';
import { buildCommitPrompt } from './prompts';
import { generateCommitWithOpenAI } from './openai-client';
import { t } from '../i18n';

/**
 * Main function to generate commit message
 */
export async function generateCommitMessage(arg?: any): Promise<void> {
    return vscode.window.withProgress(
        {
            location: vscode.ProgressLocation.Notification,
            title: t('aiCommit.command'),
            cancellable: false
        },
        async (progress) => {
            try {
                const config = AICommitConfig.getInstance();

                // Validate configuration
                const validation = config.validateConfig();
                if (!validation.valid) {
                    const configure = await vscode.window.showErrorMessage(
                        `${t('aiCommit.configIncomplete')}: ${validation.errors.join(', ')}`,
                        'Configure'
                    );
                    if (configure === 'Configure') {
                        await vscode.commands.executeCommand('cliproxy.aiCommit.configure');
                    }
                    return;
                }

                progress.report({ message: t('aiCommit.gettingRepo') });
                const repo = await getRepo(arg);

                progress.report({ message: t('aiCommit.gettingStagedChanges') });
                const { diff, error } = await getDiffStaged(repo);

                if (error) {
                    throw new Error(`Failed to get staged changes: ${error}`);
                }

                if (!diff || diff === 'No changes staged.') {
                    vscode.window.showWarningMessage(t('aiCommit.noChangesStaged'));
                    return;
                }

                const scmInputBox = repo.inputBox;
                if (!scmInputBox) {
                    throw new Error('Unable to find the SCM input box');
                }

                // Get additional context from existing input
                const additionalContext = scmInputBox.value.trim();

                progress.report({
                    message: additionalContext
                        ? t('aiCommit.analyzingWithContext')
                        : t('aiCommit.analyzingChanges')
                });

                const messages = await buildCommitPrompt(diff, additionalContext);

                progress.report({
                    message: t('aiCommit.generatingMessage')
                });

                const commitMessage = await generateCommitWithOpenAI(messages);

                if (commitMessage) {
                    scmInputBox.value = commitMessage;
                    vscode.window.showInformationMessage(t('aiCommit.success'));
                } else {
                    throw new Error(t('aiCommit.failed'));
                }
            } catch (error: any) {
                console.error('[AI Commit] Error:', error);

                let errorMessage = t('aiCommit.failed');

                if (error.response?.status) {
                    switch (error.response.status) {
                        case 401:
                            errorMessage = t('aiCommit.invalidApiKey');
                            break;
                        case 429:
                            errorMessage = t('aiCommit.rateLimitExceeded');
                            break;
                        case 500:
                            errorMessage = t('aiCommit.serverError');
                            break;
                        case 503:
                            errorMessage = t('aiCommit.serviceUnavailable');
                            break;
                        default:
                            errorMessage = error.message || errorMessage;
                    }
                } else {
                    errorMessage = error.message || errorMessage;
                }

                const retry = await vscode.window.showErrorMessage(
                    errorMessage,
                    'Retry',
                    'Configure'
                );

                if (retry === 'Retry') {
                    await generateCommitMessage(arg);
                } else if (retry === 'Configure') {
                    await vscode.commands.executeCommand('cliproxy.aiCommit.configure');
                }
            }
        }
    );
}

/**
 * Open AI Commit configuration
 */
export async function configureAICommit(): Promise<void> {
    await vscode.commands.executeCommand(
        'workbench.action.openSettings',
        'cliproxy.aiCommit'
    );
}
