import OpenAI from 'openai';
import { AICommitConfig, AICommitConfigKeys } from './config';

/**
 * Create OpenAI API client
 */
export function createOpenAIClient(): OpenAI {
    const config = AICommitConfig.getInstance();

    const apiKey = config.getConfig<string>(AICommitConfigKeys.API_KEY, '');
    const baseURL = config.getConfig<string>(AICommitConfigKeys.BASE_URL, '');

    if (!apiKey) {
        throw new Error('OpenAI API Key is not configured');
    }

    const options: any = {
        apiKey: apiKey
    };

    if (baseURL && baseURL.trim() !== '') {
        options.baseURL = baseURL;
    }

    return new OpenAI(options);
}

/**
 * Call OpenAI API to generate commit message
 */
export async function generateCommitWithOpenAI(messages: Array<{ role: string; content: string }>): Promise<string> {
    const config = AICommitConfig.getInstance();
    const openai = createOpenAIClient();

    const model = config.getConfig<string>(AICommitConfigKeys.MODEL, 'gpt-4o');
    const temperature = config.getConfig<number>(AICommitConfigKeys.TEMPERATURE, 0.7);

    try {
        const response = await openai.chat.completions.create({
            model: model,
            messages: messages as any,
            temperature: temperature
        });

        const commitMessage = response.choices[0]?.message?.content;

        if (!commitMessage) {
            throw new Error('No commit message generated');
        }

        return commitMessage.trim();
    } catch (error: any) {
        console.error('[AI Commit] OpenAI API error:', error);
        throw error;
    }
}
