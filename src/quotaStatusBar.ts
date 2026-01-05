import * as vscode from 'vscode';
import axios from 'axios';
import { QuotaManager } from './quotaManager';
import { ModelFilter } from './modelFilter';
import { ProxyType } from './types';

export class QuotaStatusBar {
    private statusBarItem: vscode.StatusBarItem;
    private context: vscode.ExtensionContext;
    private refreshTimer: NodeJS.Timeout | undefined;
    private currentProxyType: ProxyType = 'ant';

    constructor(
        context: vscode.ExtensionContext,
        private quotaManager: QuotaManager,
        private modelFilter: ModelFilter
    ) {
        this.context = context;

        // Load saved proxy type
        this.currentProxyType = context.globalState.get<ProxyType>('proxyType', 'ant');

        this.statusBarItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right,
            100
        );
        this.statusBarItem.command = 'cliproxy.statusbar.selectModels';
        context.subscriptions.push(this.statusBarItem);

        const config = vscode.workspace.getConfiguration('cliproxy');
        if (config.get<boolean>('showStatusBar', true)) {
            this.statusBarItem.show();
        }

        this.subscribeToEvents();
    }

    public async refresh() {
        try {
            console.log('[QuotaStatusBar] Starting refresh...');
            await this.quotaManager.refreshQuotas();
            this.updateStatusBar();
            console.log('[QuotaStatusBar] Refresh completed successfully');
        } catch (error) {
            console.error('[QuotaStatusBar] Refresh failed:', error);

            let errorMessage = 'Unknown error';
            let errorDetails = '';

            if (axios.isAxiosError(error)) {
                if (error.code === 'ECONNREFUSED') {
                    errorMessage = 'Connection refused';
                    errorDetails = 'Cannot connect to CLI Proxy server. Please check if the server is running.';
                } else if (error.response?.status === 401) {
                    errorMessage = 'Authentication failed';
                    errorDetails = 'Invalid management key. Please check your configuration.';
                } else if (error.response?.status === 404) {
                    errorMessage = 'Endpoint not found';
                    errorDetails = 'The server endpoint was not found. Please check your server URL.';
                } else if (error.code === 'ETIMEDOUT') {
                    errorMessage = 'Request timeout';
                    errorDetails = 'The server did not respond in time. Please try again.';
                } else {
                    errorMessage = `HTTP ${error.response?.status || 'Error'}`;
                    errorDetails = error.message;
                }
            } else if (error instanceof Error) {
                errorMessage = error.message;
                errorDetails = error.stack || '';
            }

            this.statusBarItem.text = `$(error) CLI Proxy: ${errorMessage}`;
            this.statusBarItem.tooltip = `Failed to fetch quota\n\nError: ${errorMessage}\n${errorDetails}\n\nClick to select models`;

            vscode.window.showErrorMessage(`CLI Proxy: ${errorMessage}`, 'Open Settings', 'View Logs').then(selection => {
                if (selection === 'Open Settings') {
                    vscode.commands.executeCommand('cliproxy.openSettings');
                } else if (selection === 'View Logs') {
                    vscode.commands.executeCommand('workbench.action.toggleDevTools');
                }
            });
        }
    }

    public cycleProxyType() {
        const types: ProxyType[] = ['ant', 'code', 'claudecode'];
        const currentIndex = types.indexOf(this.currentProxyType);
        this.currentProxyType = types[(currentIndex + 1) % types.length];

        // Save the selection
        this.context.globalState.update('proxyType', this.currentProxyType);

        // Update display
        this.updateStatusBar();

        vscode.window.showInformationMessage(`Switched to ${this.getProxyTypeLabel()} proxy`);
    }

    private getProxyTypeLabel(): string {
        switch (this.currentProxyType) {
            case 'ant': return 'Antigravity';
            case 'code': return 'Codex';
            case 'claudecode': return 'Claude Code';
        }
    }

    // 获取配额的彩色圆点
    private getQuotaIndicator(percentage: number): string {
        if (percentage >= 80) return '🟢';  // 绿色：充足
        if (percentage >= 50) return '🟡';  // 黄色：一般
        if (percentage >= 20) return '🟠';  // 橙色：偏低
        return '🔴';  // 红色：不足
    }

    // 获取配额的背景色（用于关键警告）
    private getQuotaBackgroundColor(percentage: number): vscode.ThemeColor | undefined {
        if (percentage < 20) {
            return new vscode.ThemeColor('statusBarItem.errorBackground');
        } else if (percentage < 50) {
            return new vscode.ThemeColor('statusBarItem.warningBackground');
        }
        return undefined;  // 使用默认颜色
    }

    public async showModelPicker(): Promise<void> {
        const modelQuotas = this.quotaManager.getModelQuotas();

        if (modelQuotas.length === 0) {
            vscode.window.showInformationMessage('No quota data available. Please connect to the server first.');
            return;
        }

        const items: vscode.QuickPickItem[] = modelQuotas.map(q => ({
            label: `${this.getQuotaIndicator(q.percentage)} ${q.displayName}`,
            description: `${q.percentage}% (${q.fileCount} files)`,
            detail: `Files: ${q.sourceFiles.join(', ')}`,
            picked: this.modelFilter.isModelEnabled(q.modelId)
        }));

        const result = await vscode.window.showQuickPick(items, {
            canPickMany: true,
            placeHolder: 'Select models to display in status bar'
        });

        if (result) {
            const selectedIds = result.map(item => {
                // Extract model ID from label (remove emoji)
                const labelWithoutEmoji = item.label.replace(/^[\u{1F000}-\u{1F9FF}]\s+/u, '');
                const quota = modelQuotas.find(q => q.displayName === labelWithoutEmoji);
                return quota?.modelId;
            }).filter(Boolean) as string[];

            this.modelFilter.setEnabledModels(selectedIds);
        }
    }

    private updateStatusBar() {
        const enabledModelQuotas = this.quotaManager.getEnabledModelQuotas();

        if (enabledModelQuotas.length === 0) {
            this.statusBarItem.text = '$(cloud) CLI Proxy';
            this.statusBarItem.tooltip = 'No quota data available\n\nClick to select models';
            this.statusBarItem.backgroundColor = undefined;
            this.statusBarItem.color = undefined;
            return;
        }

        // 计算总平均配额（用于背景色警告）
        const totalAvg = Math.round(
            enabledModelQuotas.reduce((sum, q) => sum + q.percentage, 0) / enabledModelQuotas.length
        );

        // 构建状态栏文本，每个模型都带彩色指示器
        const quotaParts = enabledModelQuotas.map(q =>
            `${this.getQuotaIndicator(q.percentage)}${q.displayName}:${q.percentage}%`
        );

        // 主显示：只显示各模型配额
        this.statusBarItem.text = quotaParts.join(' | ');

        // 根据平均配额设置背景色（仅在配额很低时显示警告色）
        this.statusBarItem.backgroundColor = this.getQuotaBackgroundColor(totalAvg);
        this.statusBarItem.color = undefined;  // 使用默认前景色

        // 构建详细 Tooltip
        let tooltip = `CLI Proxy - Model Quotas\n`;
        tooltip += `Total Average: ${this.getQuotaIndicator(totalAvg)} ${totalAvg}% (${enabledModelQuotas.length} models)\n\n`;
        tooltip += 'Enabled Models:\n';

        enabledModelQuotas.forEach(q => {
            const bar = this.getPercentageBar(q.percentage);
            tooltip += `  ${this.getQuotaIndicator(q.percentage)} ${q.displayName}: ${bar} ${q.percentage}%\n`;
            tooltip += `     Files: ${q.fileCount} (${q.sourceFiles.slice(0, 2).join(', ')}${q.fileCount > 2 ? '...' : ''})\n`;
        });

        tooltip += '\n💡 Click to select which models to display';
        tooltip += '\n🔄 Use "Cycle Proxy Type" command to switch proxy type';

        this.statusBarItem.tooltip = tooltip;
    }

    private getProxyIcon(): string {
        switch (this.currentProxyType) {
            case 'ant': return 'cloud';
            case 'code': return 'code';
            case 'claudecode': return 'symbol-class';
        }
    }

    private getPercentageBar(percentage: number): string {
        const blocks = Math.floor(percentage / 10);
        const filled = '█'.repeat(blocks);
        const empty = '░'.repeat(10 - blocks);
        return filled + empty;
    }

    private subscribeToEvents(): void {
        // Subscribe to quota updates
        this.quotaManager.onQuotaUpdate(() => {
            this.updateStatusBar();
        });

        // Subscribe to model quota updates (新增)
        this.quotaManager.onModelQuotaUpdate(() => {
            this.updateStatusBar();
        });

        // Subscribe to filter changes
        this.modelFilter.onFilterChange(() => {
            this.updateStatusBar();
        });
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
