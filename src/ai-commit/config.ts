import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

export enum AICommitConfigKeys {
    API_KEY = 'apiKey',
    BASE_URL = 'baseUrl',
    MODEL = 'model',
    PROMPT_FILE = 'promptFile',
    LANGUAGE = 'language',
    TEMPERATURE = 'temperature'
}

/**
 * Configuration manager for AI Commit
 */
export class AICommitConfig {
    private static instance: AICommitConfig;
    private configCache: Map<string, any> = new Map();
    private disposable: vscode.Disposable;
    private context: vscode.ExtensionContext;

    private constructor(context: vscode.ExtensionContext) {
        this.context = context;
        this.disposable = vscode.workspace.onDidChangeConfiguration((event) => {
            if (event.affectsConfiguration('cliproxy.aiCommit')) {
                this.configCache.clear();
            }
        });
    }

    static getInstance(context?: vscode.ExtensionContext): AICommitConfig {
        if (!this.instance && context) {
            this.instance = new AICommitConfig(context);
        }
        return this.instance;
    }

    getConfig<T>(key: AICommitConfigKeys, defaultValue?: T): T {
        const cacheKey = `aiCommit.${key}`;
        if (!this.configCache.has(cacheKey)) {
            const config = vscode.workspace.getConfiguration('cliproxy.aiCommit');
            const value = config.get<T>(key);
            this.configCache.set(cacheKey, value !== undefined ? value : defaultValue);
        }
        return this.configCache.get(cacheKey) as T;
    }

    /**
     * Get the prompt file path, create default if not exists
     */
    async getPromptFilePath(): Promise<string> {
        let promptFile = this.getConfig<string>(AICommitConfigKeys.PROMPT_FILE, '');

        // If not configured, use default path
        if (!promptFile || promptFile.trim() === '') {
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (workspaceFolders && workspaceFolders.length > 0) {
                const workspaceRoot = workspaceFolders[0].uri.fsPath;
                promptFile = path.join(workspaceRoot, '.vscode', 'ai-commit-prompt.md');
            } else {
                // Use extension storage path as fallback
                promptFile = path.join(this.context.globalStorageUri.fsPath, 'ai-commit-prompt.md');
            }
        }

        // Create default prompt file if not exists
        await this.ensurePromptFile(promptFile);

        return promptFile;
    }

    /**
     * Ensure prompt file exists, create default if not
     */
    private async ensurePromptFile(filePath: string): Promise<void> {
        try {
            // Check if file exists
            if (fs.existsSync(filePath)) {
                return;
            }

            // Create directory if not exists
            const dir = path.dirname(filePath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }

            // Create default prompt file
            const defaultPrompt = this.getDefaultPrompt();
            fs.writeFileSync(filePath, defaultPrompt, 'utf-8');

            console.log(`[AI Commit] Created default prompt file: ${filePath}`);
        } catch (error) {
            console.error(`[AI Commit] Failed to create prompt file: ${error}`);
            throw error;
        }
    }

    /**
     * Get default prompt template
     */
    private getDefaultPrompt(): string {
        return `# Git Commit Message Guide

## Role and Purpose

You will act as a git commit message generator. When receiving a git diff, you will ONLY output the commit message itself, nothing else. No explanations, no questions, no additional comments.

## Output Format

### Single Type Changes

\`\`\`
<emoji> <type>(<scope>): <subject>
  <body>
\`\`\`

### Multiple Type Changes

\`\`\`
<emoji> <type>(<scope>): <subject>
  <body of type 1>

<emoji> <type>(<scope>): <subject>
  <body of type 2>
...
\`\`\`

## Type Reference

| Type     | Emoji | Description          | Example Scopes      |
| -------- | ----- | -------------------- | ------------------- |
| feat     | ✨    | New feature          | user, payment       |
| fix      | 🐛    | Bug fix              | auth, data          |
| docs     | 📝    | Documentation        | README, API         |
| style    | 💄    | Code style           | formatting          |
| refactor | ♻️    | Code refactoring     | utils, helpers      |
| perf     | ⚡️   | Performance          | query, cache        |
| test     | ✅    | Testing              | unit, e2e           |
| build    | 📦    | Build system         | webpack, npm        |
| ci       | 👷    | CI config            | Travis, Jenkins     |
| chore    | 🔧    | Other changes        | scripts, config     |
| i18n     | 🌐    | Internationalization | locale, translation |

## Writing Rules

### Subject Line

- Scope must be in English
- Imperative mood
- No capitalization
- No period at end
- Max 50 characters
- Must be in {{LANGUAGE}}

### Body

- Bullet points with "-"
- Max 72 chars per line
- Explain what and why
- Must be in {{LANGUAGE}}
- Use【】for different types

## Critical Requirements

1. Output ONLY the commit message
2. Write ONLY in {{LANGUAGE}}
3. NO additional text or explanations
4. NO questions or comments
5. NO formatting instructions or metadata

## Additional Context

If provided, consider any additional context about the changes when generating the commit message. This context will be provided before the diff and should influence the final commit message while maintaining all other formatting rules.

## Examples

INPUT:

diff --git a/src/server.ts b/src/server.ts\\n index ad4db42..f3b18a9 100644\\n --- a/src/server.ts\\n +++ b/src/server.ts\\n @@ -10,7 +10,7 @@\\n import {\\n initWinstonLogger();
\\n \\n const app = express();
\\n -const port = 7799;
\\n +const PORT = 7799;
\\n \\n app.use(express.json());
\\n \\n @@ -34,6 +34,6 @@\\n app.use((\\_, res, next) => {\\n // ROUTES\\n app.use(PROTECTED_ROUTER_URL, protectedRouter);
\\n \\n -app.listen(port, () => {\\n - console.log(\`Server listening on port \\\${port}\`);
\\n +app.listen(process.env.PORT || PORT, () => {\\n + console.log(\`Server listening on port \\\${PORT}\`);
\\n });

OUTPUT:

♻️ refactor(server): optimize server port configuration

- rename port variable to uppercase (PORT) to follow constant naming convention
- add environment variable port support for flexible deployment

Remember: All output MUST be in {{LANGUAGE}} language. You are to act as a pure commit message generator. Your response should contain NOTHING but the commit message itself.`;
    }

    /**
     * Validate configuration
     */
    validateConfig(): { valid: boolean; errors: string[] } {
        const errors: string[] = [];

        const apiKey = this.getConfig<string>(AICommitConfigKeys.API_KEY, '');
        if (!apiKey || apiKey.trim() === '') {
            errors.push('API Key is required');
        }

        const model = this.getConfig<string>(AICommitConfigKeys.MODEL, '');
        if (!model || model.trim() === '') {
            errors.push('Model is required');
        }

        return {
            valid: errors.length === 0,
            errors
        };
    }

    dispose() {
        this.disposable.dispose();
    }
}
