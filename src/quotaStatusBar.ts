import * as vscode from 'vscode';
import axios from 'axios';
import { QuotaManager } from './quotaManager';
import { ModelFilter } from './modelFilter';
import { ProxyType, StatusBarFormat, ModelQuota } from './types';
import { t, I18n } from './i18n';

export class QuotaStatusBar {
    private statusBarItem: vscode.StatusBarItem;
    private context: vscode.ExtensionContext;
    private refreshTimer: NodeJS.Timeout | undefined;
    private currentProxyType: ProxyType = 'ant';
    private notifiedDepletedQuotas: Set<string> = new Set(); // 记录已通知的耗尽配额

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

    // 获取配额的彩色圆点（支持自定义阈值）
    private getQuotaIndicator(percentage: number, config?: vscode.WorkspaceConfiguration): string {
        const warningThreshold = config?.get<number>('warningThreshold') ?? 50;
        const criticalThreshold = config?.get<number>('criticalThreshold') ?? 20;

        if (percentage <= criticalThreshold) return '🔴';  // 红色：危险
        if (percentage <= warningThreshold) return '🟡';   // 黄色：警告
        return '🟢';  // 绿色：健康
    }

    // 格式化单个模型的状态栏文本
    private formatStatusBarText(label: string, percentage: number, format: StatusBarFormat, config?: vscode.WorkspaceConfiguration): string {
        const dot = this.getQuotaIndicator(percentage, config);
        const pct = `${Math.floor(percentage)}%`;

        switch (format) {
            case StatusBarFormat.ICON:
                // 仅图标模式：返回空字符串，由 updateStatusBar 统一处理
                return '';
            case StatusBarFormat.DOT:
                // 仅状态球模式
                return dot;
            case StatusBarFormat.PERCENT:
                // 仅数字模式
                return pct;
            case StatusBarFormat.COMPACT:
                // 状态球 + 数字
                return `${dot} ${pct}`;
            case StatusBarFormat.NAME_PERCENT:
                // 模型名 + 数字（无状态球）
                return `${label}: ${pct}`;
            case StatusBarFormat.STANDARD:
            default:
                // 状态球 + 模型名 + 数字（默认）
                return `${dot} ${label}: ${pct}`;
        }
    }

    // 生成紧凑进度条（使用 ■ 和 □，在 Windows 字体下宽度更一致）
    private generateCompactProgressBar(percentage: number): string {
        const total = 10;
        const filled = Math.round((percentage / 100) * total);
        const empty = total - filled;
        return '■'.repeat(filled) + '□'.repeat(empty);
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
        const config = vscode.workspace.getConfiguration('cliproxy');

        if (modelQuotas.length === 0) {
            vscode.window.showInformationMessage(t('statusbar.connectFirst'));
            return;
        }

        const items: vscode.QuickPickItem[] = modelQuotas.map(q => ({
            label: `${this.getQuotaIndicator(q.percentage, config)} ${q.displayName}`,
            description: `${q.percentage}% (${q.fileCount} ${t('common.files')})`,
            detail: `Files: ${q.sourceFiles.join(', ')}`,
            picked: this.modelFilter.isModelEnabled(q.modelId)
        }));

        const result = await vscode.window.showQuickPick(items, {
            canPickMany: true,
            placeHolder: t('statusbar.selectModelsPlaceholder')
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
        const config = vscode.workspace.getConfiguration('cliproxy');
        const format = config.get<string>('statusBarFormat', StatusBarFormat.STANDARD) as StatusBarFormat;

        if (enabledModelQuotas.length === 0) {
            this.statusBarItem.text = `$(cloud) ${t('statusbar.cliProxy')}`;
            this.statusBarItem.tooltip = this.generateMarkdownTooltip([], config);
            this.statusBarItem.backgroundColor = undefined;
            this.statusBarItem.color = undefined;
            return;
        }

        // 检查额度耗尽通知
        this.checkQuotaDepletedNotifications(enabledModelQuotas);

        // 仅图标模式：直接显示图标
        if (format === StatusBarFormat.ICON) {
            this.statusBarItem.text = '🚀';
            this.statusBarItem.backgroundColor = undefined;
            this.statusBarItem.tooltip = this.generateMarkdownTooltip(enabledModelQuotas, config);
            return;
        }

        // 计算总平均配额（仅用于背景色警告）
        const totalAvg = Math.round(
            enabledModelQuotas.reduce((sum, q) => sum + q.percentage, 0) / enabledModelQuotas.length
        );

        // 构建状态栏文本：显示每个模型的平均额度
        const quotaParts = enabledModelQuotas.map(q =>
            this.formatStatusBarText(q.displayName, q.percentage, format, config)
        ).filter(Boolean); // 过滤掉空字符串

        // 主显示：每个模型的配额
        if (quotaParts.length > 0) {
            this.statusBarItem.text = quotaParts.join(' | ');
        } else {
            // 仅状态球或仅数字模式时，显示最低的配额
            const lowestQuota = enabledModelQuotas.reduce((min, q) =>
                q.percentage < min.percentage ? q : min
            );
            const dot = this.getQuotaIndicator(lowestQuota.percentage, config);
            this.statusBarItem.text = format === StatusBarFormat.DOT
                ? dot
                : `${Math.floor(lowestQuota.percentage)}%`;
        }

        // 根据平均配额设置背景色（仅在配额很低时显示警告色）
        this.statusBarItem.backgroundColor = this.getQuotaBackgroundColor(totalAvg);
        this.statusBarItem.color = undefined;  // 使用默认前景色

        // 设置详细 Markdown Tooltip
        this.statusBarItem.tooltip = this.generateMarkdownTooltip(enabledModelQuotas, config);
    }

    // 检查额度耗尽并发送通知
    private checkQuotaDepletedNotifications(modelQuotas: ModelQuota[]): void {
        for (const model of modelQuotas) {
            if (model.fileQuotaDetails && model.fileQuotaDetails.length > 0) {
                for (const fileDetail of model.fileQuotaDetails) {
                    const notificationKey = `${fileDetail.fileName}:${model.modelId}`;

                    // 检查额度是否耗尽（0%）
                    if (fileDetail.percentage <= 0) {
                        // 如果还没有通知过，则发送通知
                        if (!this.notifiedDepletedQuotas.has(notificationKey)) {
                            this.notifiedDepletedQuotas.add(notificationKey);
                            vscode.window.showWarningMessage(
                                t('notification.quotaDepletedDetail', fileDetail.displayName, model.displayName)
                            );
                        }
                    } else {
                        // 如果额度恢复了，从已通知列表中移除
                        this.notifiedDepletedQuotas.delete(notificationKey);
                    }
                }
            }
        }
    }

    private getProxyIcon(): string {
        switch (this.currentProxyType) {
            case 'ant': return 'cloud';
            case 'code': return 'code';
            case 'claudecode': return 'symbol-class';
        }
    }

    // 生成 Markdown 格式的 Tooltip（显示每个模型在各个认证文件中的额度详情）
    private generateMarkdownTooltip(modelQuotas: ModelQuota[], config: vscode.WorkspaceConfiguration): vscode.MarkdownString {
        const md = new vscode.MarkdownString();
        md.isTrusted = true;
        md.supportHtml = true;

        if (modelQuotas.length === 0) {
            md.appendMarkdown(`**🚀 ${t('statusbar.cliProxy')}**\n\n`);
            md.appendMarkdown(`*${t('statusbar.noData')}*\n\n`);
            md.appendMarkdown(`💡 ${t('statusbar.clickToSelect')}`);
            return md;
        }

        // 标题行
        md.appendMarkdown(`**🚀 ${t('statusbar.modelQuotas')}**\n\n`);

        // 为每个模型显示其在各个认证文件中的额度详情
        for (const model of modelQuotas) {
            const avgPct = model.percentage ?? 0;
            const avgIcon = this.getQuotaIndicator(avgPct, config);
            const avgBar = this.generateCompactProgressBar(avgPct);

            // 模型标题（显示该模型的平均配额）
            const avgPctDisplay = (Math.floor(avgPct * 100) / 100).toFixed(2);
            md.appendMarkdown(`**${avgIcon} ${model.displayName}** - ${t('statusbar.average')}: ${avgPctDisplay}%\n\n`);

            // 显示该模型在每个认证文件中的配额详情
            if (model.fileQuotaDetails && model.fileQuotaDetails.length > 0) {
                if (model.fileQuotaDetails.length > 1) {
                    // 多个文件：显示表格
                    md.appendMarkdown(`| ${t('statusbar.authFile')} | ${t('statusbar.quota')} | ${t('statusbar.progress')} |\n`);
                    md.appendMarkdown('| :--- | :---: | :--- |\n');

                    for (const fileDetail of model.fileQuotaDetails) {
                        const filePct = fileDetail.percentage ?? 0;
                        const fileIcon = this.getQuotaIndicator(filePct, config);
                        const fileBar = this.generateCompactProgressBar(filePct);
                        const filePctDisplay = (Math.floor(filePct * 100) / 100).toFixed(2);

                        md.appendMarkdown(`| ${fileIcon} ${fileDetail.displayName} | ${filePctDisplay}% | \`${fileBar}\` |\n`);
                    }

                    md.appendMarkdown('\n');
                } else {
                    // 只有一个文件：简单显示
                    const fileDetail = model.fileQuotaDetails[0];
                    const filePct = fileDetail.percentage ?? 0;
                    const fileIcon = this.getQuotaIndicator(filePct, config);
                    const fileBar = this.generateCompactProgressBar(filePct);
                    const filePctDisplay = (Math.floor(filePct * 100) / 100).toFixed(2);

                    md.appendMarkdown(`${fileIcon} **${fileDetail.displayName}**: ${filePctDisplay}%\n\n`);
                    md.appendMarkdown(`${t('statusbar.progress')}: \`${fileBar}\`\n\n`);
                }
            }
        }

        // 底部提示
        md.appendMarkdown('---\n');
        md.appendMarkdown(`*💡 ${t('statusbar.clickToSelectModels')}*\n\n`);
        md.appendMarkdown(`*🔄 ${t('statusbar.cycleProxyType')}*`);

        return md;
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

        // Subscribe to language changes
        const i18n = I18n.getInstance();
        i18n.onLanguageChange(() => {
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
