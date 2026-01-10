import * as fs from 'fs';
import { AICommitConfig, AICommitConfigKeys } from './config';

/**
 * Get prompt messages for commit generation
 */
export async function getCommitPrompt(): Promise<Array<{ role: string; content: string }>> {
    const config = AICommitConfig.getInstance();
    const language = config.getConfig<string>(AICommitConfigKeys.LANGUAGE, 'Simplified Chinese');

    // Get prompt from file
    const promptFilePath = await config.getPromptFilePath();
    let promptContent = '';

    try {
        promptContent = fs.readFileSync(promptFilePath, 'utf-8');
        // Replace language placeholder
        promptContent = promptContent.replace(/\{\{LANGUAGE\}\}/g, language);
    } catch (error) {
        console.error('[AI Commit] Failed to read prompt file:', error);
        throw new Error('Failed to read prompt file');
    }

    return [
        {
            role: 'system',
            content: promptContent
        }
    ];
}

/**
 * Build commit message generation prompt with diff and context
 */
export async function buildCommitPrompt(
    diff: string,
    additionalContext?: string
): Promise<Array<{ role: string; content: string }>> {
    const messages = await getCommitPrompt();

    if (additionalContext && additionalContext.trim() !== '') {
        messages.push({
            role: 'user',
            content: `Additional context for the changes:\n${additionalContext}`
        });
    }

    messages.push({
        role: 'user',
        content: diff
    });

    return messages;
}
