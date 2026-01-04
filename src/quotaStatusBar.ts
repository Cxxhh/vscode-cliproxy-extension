import * as vscode from 'vscode';
import axios from 'axios';

interface QuotaData {
    antigravity: { name: string; percentage: number }[];
    codex: { name: string; percentage: number }[];
    gemini: { name: string; percentage: number }[];
}

export class QuotaStatusBar {
    private statusBarItem: vscode.StatusBarItem;
    private context: vscode.ExtensionContext;
    private refreshTimer: NodeJS.Timeout | undefined;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
        this.statusBarItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right,
            100
        );
        this.statusBarItem.command = 'cliproxy.openManagement';
        context.subscriptions.push(this.statusBarItem);

        const config = vscode.workspace.getConfiguration('cliproxy');
        if (config.get<boolean>('showStatusBar', true)) {
            this.statusBarItem.show();
        }
    }

    public async refresh() {
        try {
            const config = vscode.workspace.getConfiguration('cliproxy');
            const serverUrl = config.get<string>('serverUrl', 'http://localhost:8317');
            const managementKey = config.get<string>('managementKey', '');

            if (!managementKey) {
                this.statusBarItem.text = '$(warning) CLI Proxy: No API Key';
                this.statusBarItem.tooltip = 'Click to configure management key';
                return;
            }

            const quotaData = await this.fetchQuotaData(serverUrl, managementKey);
            this.updateStatusBar(quotaData);
        } catch (error) {
            this.statusBarItem.text = '$(error) CLI Proxy: Error';
            this.statusBarItem.tooltip = `Failed to fetch quota: ${error}`;
        }
    }

    private async fetchQuotaData(serverUrl: string, managementKey: string): Promise<QuotaData> {
        const result: QuotaData = {
            antigravity: [],
            codex: [],
            gemini: []
        };

        try {
            // Fetch auth files list
            const listResponse = await axios.get(`${serverUrl}/v0/management/authfiles`, {
                headers: { 'X-Management-Key': managementKey },
                timeout: 8000
            });

            const files = listResponse.data?.files || [];

            // Group files by type
            const antigravityFiles = files.filter((f: any) => f.type === 'ANTIGRAVITY_CONFIG');
            const codexFiles = files.filter((f: any) => f.type === 'CODEX_CONFIG');
            const geminiFiles = files.filter((f: any) => f.type === 'GEMINI_CLI_CONFIG');

            // Fetch Antigravity quotas
            for (const file of antigravityFiles.slice(0, 3)) {
                const quota = await this.fetchAntigravityQuota(serverUrl, managementKey, file.name);
                if (quota) {
                    result.antigravity.push(quota);
                }
            }

            // Fetch Codex quotas
            for (const file of codexFiles.slice(0, 3)) {
                const quota = await this.fetchCodexQuota(serverUrl, managementKey, file.name);
                if (quota) {
                    result.codex.push(quota);
                }
            }

            // Fetch Gemini quotas
            for (const file of geminiFiles.slice(0, 3)) {
                const quota = await this.fetchGeminiQuota(serverUrl, managementKey, file.name);
                if (quota) {
                    result.gemini.push(quota);
                }
            }
        } catch (error) {
            console.error('Error fetching quota data:', error);
        }

        return result;
    }

    private async fetchAntigravityQuota(
        serverUrl: string,
        managementKey: string,
        fileName: string
    ): Promise<{ name: string; percentage: number } | null> {
        try {
            const response = await axios.post(
                `${serverUrl}/v0/management/api-call`,
                {
                    url: 'https://daily-cloudcode-pa.googleapis.com/v1internal:fetchAvailableModels',
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ model_id: 'gemini-1.5-pro-002' }),
                    fileName: fileName
                },
                {
                    headers: { 'X-Management-Key': managementKey },
                    timeout: 8000
                }
            );

            const models = response.data?.models;
            if (models && models['gemini-1.5-pro-002']) {
                const quotaInfo = models['gemini-1.5-pro-002'].quotaInfo;
                const percentage = Math.round((quotaInfo?.remainingFraction || 0) * 100);
                return { name: fileName.split('.')[0], percentage };
            }
        } catch (error) {
            console.error(`Error fetching Antigravity quota for ${fileName}:`, error);
        }
        return null;
    }

    private async fetchCodexQuota(
        serverUrl: string,
        managementKey: string,
        fileName: string
    ): Promise<{ name: string; percentage: number } | null> {
        try {
            const response = await axios.post(
                `${serverUrl}/v0/management/api-call`,
                {
                    url: 'https://chatgpt.com/backend-api/wham/usage',
                    method: 'GET',
                    headers: {},
                    body: '',
                    fileName: fileName
                },
                {
                    headers: { 'X-Management-Key': managementKey },
                    timeout: 8000
                }
            );

            const usage = response.data;
            if (usage && usage.rate_limits) {
                const limits = usage.rate_limits;
                const used = limits.gpt4_omni_text?.usage_count || 0;
                const total = limits.gpt4_omni_text?.rate_limit || 1;
                const percentage = Math.round(((total - used) / total) * 100);
                return { name: fileName.split('.')[0], percentage };
            }
        } catch (error) {
            console.error(`Error fetching Codex quota for ${fileName}:`, error);
        }
        return null;
    }

    private async fetchGeminiQuota(
        serverUrl: string,
        managementKey: string,
        fileName: string
    ): Promise<{ name: string; percentage: number } | null> {
        try {
            const response = await axios.post(
                `${serverUrl}/v0/management/api-call`,
                {
                    url: 'https://cloudcode-pa.googleapis.com/v1internal:retrieveUserQuota',
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: '{}',
                    fileName: fileName
                },
                {
                    headers: { 'X-Management-Key': managementKey },
                    timeout: 8000
                }
            );

            const quota = response.data?.quota_info;
            if (quota) {
                const percentage = Math.round((quota.remaining_fraction || 0) * 100);
                return { name: fileName.split('.')[0], percentage };
            }
        } catch (error) {
            console.error(`Error fetching Gemini quota for ${fileName}:`, error);
        }
        return null;
    }

    private updateStatusBar(quotaData: QuotaData) {
        const parts: string[] = [];

        // Get average percentage for each type
        if (quotaData.antigravity.length > 0) {
            const avg = Math.round(
                quotaData.antigravity.reduce((sum, q) => sum + q.percentage, 0) /
                quotaData.antigravity.length
            );
            parts.push(`Claude: ${avg}%`);
        }

        if (quotaData.codex.length > 0) {
            const avg = Math.round(
                quotaData.codex.reduce((sum, q) => sum + q.percentage, 0) /
                quotaData.codex.length
            );
            parts.push(`GPT: ${avg}%`);
        }

        if (quotaData.gemini.length > 0) {
            const avg = Math.round(
                quotaData.gemini.reduce((sum, q) => sum + q.percentage, 0) /
                quotaData.gemini.length
            );
            parts.push(`Gemini: ${avg}%`);
        }

        if (parts.length === 0) {
            this.statusBarItem.text = '$(cloud) CLI Proxy';
            this.statusBarItem.tooltip = 'Click to open management panel';
        } else {
            this.statusBarItem.text = `$(cloud) ${parts.join(' | ')}`;

            // Build detailed tooltip
            let tooltip = 'CLI Proxy Quota\n\n';
            if (quotaData.antigravity.length > 0) {
                tooltip += 'Antigravity (Claude):\n';
                quotaData.antigravity.forEach(q => {
                    tooltip += `  ${q.name}: ${q.percentage}%\n`;
                });
            }
            if (quotaData.codex.length > 0) {
                tooltip += '\nCodex (GPT):\n';
                quotaData.codex.forEach(q => {
                    tooltip += `  ${q.name}: ${q.percentage}%\n`;
                });
            }
            if (quotaData.gemini.length > 0) {
                tooltip += '\nGemini CLI:\n';
                quotaData.gemini.forEach(q => {
                    tooltip += `  ${q.name}: ${q.percentage}%\n`;
                });
            }
            tooltip += '\nClick to open management panel';

            this.statusBarItem.tooltip = tooltip;
        }
    }

    public startAutoRefresh() {
        const config = vscode.workspace.getConfiguration('cliproxy');
        const interval = config.get<number>('refreshInterval', 60) * 1000;

        // Initial refresh
        this.refresh();

        // Setup auto-refresh
        if (this.refreshTimer) {
            clearInterval(this.refreshTimer);
        }
        this.refreshTimer = setInterval(() => {
            this.refresh();
        }, interval);
    }

    public dispose() {
        if (this.refreshTimer) {
            clearInterval(this.refreshTimer);
        }
        this.statusBarItem.dispose();
    }
}
