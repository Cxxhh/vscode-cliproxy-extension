import * as vscode from 'vscode';
import { ConfigManager } from './configManager';
import { QuotaManager } from './quotaManager';
import { ModelFilter } from './modelFilter';
import { ConnectionStatus, TreeItemType, ProxyType } from './types';
import { t } from './i18n';
import { AICommitConfig, AICommitConfigKeys } from './ai-commit/config';

class CliProxyTreeItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly itemType: TreeItemType,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly command?: vscode.Command,
        public readonly contextValue?: string,
        public readonly iconPath?: vscode.ThemeIcon
    ) {
        super(label, collapsibleState);
        this.contextValue = contextValue;
        this.command = command;
        this.iconPath = iconPath;
    }
}

export class SidebarProvider implements vscode.TreeDataProvider<CliProxyTreeItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<CliProxyTreeItem | undefined | null | void>;
    readonly onDidChangeTreeData: vscode.Event<CliProxyTreeItem | undefined | null | void>;

    private connectionStatus: ConnectionStatus = ConnectionStatus.Disconnected;

    constructor(
        private context: vscode.ExtensionContext,
        private configManager: ConfigManager,
        private quotaManager: QuotaManager,
        private modelFilter: ModelFilter
    ) {
        this._onDidChangeTreeData = new vscode.EventEmitter<CliProxyTreeItem | undefined | null | void>();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
    }

    getTreeItem(element: CliProxyTreeItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: CliProxyTreeItem): Promise<CliProxyTreeItem[]> {
        if (!element) {
            // Root level
            return [
                new CliProxyTreeItem(
                    t('sidebar.configuration'),
                    TreeItemType.Configuration,
                    vscode.TreeItemCollapsibleState.Expanded,
                    undefined,
                    'configuration',
                    new vscode.ThemeIcon('gear')
                ),
                new CliProxyTreeItem(
                    t('aiCommit.sidebar.title'),
                    TreeItemType.AICommit,
                    vscode.TreeItemCollapsibleState.Expanded,
                    undefined,
                    'aicommit',
                    new vscode.ThemeIcon('git-commit')
                ),
                new CliProxyTreeItem(
                    t('sidebar.connection'),
                    TreeItemType.Connection,
                    vscode.TreeItemCollapsibleState.Expanded,
                    undefined,
                    'connection',
                    new vscode.ThemeIcon('plug')
                ),
                new CliProxyTreeItem(
                    t('sidebar.authFiles'),
                    TreeItemType.AuthFiles,
                    vscode.TreeItemCollapsibleState.Expanded,
                    undefined,
                    'authfiles',
                    new vscode.ThemeIcon('file-directory')
                )
            ];
        }

        if (element.itemType === TreeItemType.Configuration) {
            return this.buildConfigurationNode();
        }

        if (element.itemType === TreeItemType.AICommit) {
            return this.buildAICommitNode();
        }

        if (element.itemType === TreeItemType.Connection) {
            return this.buildConnectionNode();
        }

        if (element.itemType === TreeItemType.AuthFiles) {
            return await this.buildAuthFilesNode();
        }

        return [];
    }

    private buildConfigurationNode(): CliProxyTreeItem[] {
        const config = this.configManager.getConfig();
        const items: CliProxyTreeItem[] = [];

        // Server URL item
        items.push(new CliProxyTreeItem(
            `${t('sidebar.serverUrl')}: ${config.serverUrl}`,
            TreeItemType.ConfigurationItem,
            vscode.TreeItemCollapsibleState.None,
            {
                command: 'cliproxy.sidebar.editServerUrl',
                title: t('sidebar.editServerUrl')
            },
            'config-serverUrl',
            new vscode.ThemeIcon('globe')
        ));

        // Management Key item
        const keyDisplay = config.managementKey ? '*'.repeat(8) : t('sidebar.notConfigured');
        items.push(new CliProxyTreeItem(
            `${t('sidebar.managementKey')}: ${keyDisplay}`,
            TreeItemType.ConfigurationItem,
            vscode.TreeItemCollapsibleState.None,
            {
                command: 'cliproxy.sidebar.editManagementKey',
                title: t('sidebar.editManagementKey')
            },
            'config-managementKey',
            new vscode.ThemeIcon('key')
        ));

        // Proxy Type item
        const currentProxyType = this.getCurrentProxyType();
        const proxyLabel = this.getProxyTypeLabel(currentProxyType);
        items.push(new CliProxyTreeItem(
            `${t('sidebar.proxyType')}: ${proxyLabel}`,
            TreeItemType.ConfigurationItem,
            vscode.TreeItemCollapsibleState.None,
            {
                command: 'cliproxy.sidebar.switchProxyType',
                title: t('sidebar.switchProxyType')
            },
            'config-proxyType',
            this.getProxyTypeIcon(currentProxyType)
        ));

        return items;
    }

    private getCurrentProxyType(): ProxyType {
        return this.context.globalState.get<ProxyType>('proxyType', 'ant');
    }

    private getProxyTypeLabel(type: ProxyType): string {
        switch (type) {
            case 'ant':
                return t('proxy.antigravity');
            case 'code':
                return t('proxy.codex');
            case 'claudecode':
                return t('proxy.claudecode');
        }
    }

    private getProxyTypeIcon(type: ProxyType): vscode.ThemeIcon {
        switch (type) {
            case 'ant':
                return new vscode.ThemeIcon('cloud');
            case 'code':
                return new vscode.ThemeIcon('code');
            case 'claudecode':
                return new vscode.ThemeIcon('symbol-class');
        }
    }

    private buildConnectionNode(): CliProxyTreeItem[] {
        const items: CliProxyTreeItem[] = [];

        // Status item
        let statusText = '';
        let statusIcon = '';
        switch (this.connectionStatus) {
            case ConnectionStatus.Disconnected:
                statusText = `${t('sidebar.status')}: ${t('sidebar.disconnected')}`;
                statusIcon = 'circle-slash';
                break;
            case ConnectionStatus.Connecting:
                statusText = `${t('sidebar.status')}: ${t('sidebar.connecting')}`;
                statusIcon = 'loading~spin';
                break;
            case ConnectionStatus.Connected:
                statusText = `${t('sidebar.status')}: ${t('sidebar.connected')}`;
                statusIcon = 'check';
                break;
            case ConnectionStatus.Error:
                statusText = `${t('sidebar.status')}: ${t('sidebar.error')}`;
                statusIcon = 'error';
                break;
        }

        items.push(new CliProxyTreeItem(
            statusText,
            TreeItemType.ConnectionItem,
            vscode.TreeItemCollapsibleState.None,
            undefined,
            'connection-status',
            new vscode.ThemeIcon(statusIcon)
        ));

        // Connect/Disconnect button
        if (this.connectionStatus === ConnectionStatus.Connected) {
            items.push(new CliProxyTreeItem(
                t('sidebar.disconnect'),
                TreeItemType.ConnectionItem,
                vscode.TreeItemCollapsibleState.None,
                {
                    command: 'cliproxy.sidebar.disconnect',
                    title: t('sidebar.disconnect')
                },
                'connection-disconnect',
                new vscode.ThemeIcon('debug-disconnect')
            ));

            // Open Management Panel button
            items.push(new CliProxyTreeItem(
                t('sidebar.openManagement'),
                TreeItemType.ConnectionItem,
                vscode.TreeItemCollapsibleState.None,
                {
                    command: 'cliproxy.openManagement',
                    title: t('sidebar.openManagement')
                },
                'connection-open',
                new vscode.ThemeIcon('globe')
            ));
        } else {
            items.push(new CliProxyTreeItem(
                t('sidebar.connect'),
                TreeItemType.ConnectionItem,
                vscode.TreeItemCollapsibleState.None,
                {
                    command: 'cliproxy.sidebar.connect',
                    title: t('sidebar.connect')
                },
                'connection-connect',
                new vscode.ThemeIcon('plug')
            ));
        }

        return items;
    }

    private async buildAuthFilesNode(): Promise<CliProxyTreeItem[]> {
        const quotas = this.quotaManager.getQuotas();

        if (quotas.length === 0) {
            return [new CliProxyTreeItem(
                t('sidebar.noAuthFiles'),
                TreeItemType.AuthFile,
                vscode.TreeItemCollapsibleState.None,
                undefined,
                undefined,
                new vscode.ThemeIcon('info')
            )];
        }

        return quotas.map(quota => {
            const isEnabled = this.modelFilter.isModelEnabled(quota.fileName);
            const icon = isEnabled ? 'check' : 'circle-outline';
            const label = `${isEnabled ? '✓' : '○'} ${quota.displayName} (${quota.percentage}%)`;

            return new CliProxyTreeItem(
                label,
                TreeItemType.AuthFile,
                vscode.TreeItemCollapsibleState.None,
                {
                    command: 'cliproxy.sidebar.toggleAuthFile',
                    title: 'Toggle Auth File',
                    arguments: [quota.fileName]
                },
                'authfile',
                new vscode.ThemeIcon(icon)
            );
        });
    }

    public refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    // 新增：设置连接状态（用于自动连接）
    public setConnectionStatus(status: ConnectionStatus): void {
        this.connectionStatus = status;
        this.refresh();
    }

    // 新增：获取当前连接状态
    public getConnectionStatus(): ConnectionStatus {
        return this.connectionStatus;
    }

    public async connect(): Promise<void> {
        const config = this.configManager.getConfig();
        const validation = this.configManager.validateConfig(config);

        if (!validation.valid) {
            vscode.window.showErrorMessage(`${t('sidebar.configInvalid')}: ${validation.errors.join(', ')}`);
            return;
        }

        this.connectionStatus = ConnectionStatus.Connecting;
        this.refresh();

        try {
            await this.quotaManager.fetchAuthFiles();
            await this.quotaManager.refreshQuotas();

            this.connectionStatus = ConnectionStatus.Connected;
            vscode.window.showInformationMessage(t('sidebar.connectSuccess'));

            // Auto-open ManagementPanel
            vscode.commands.executeCommand('cliproxy.openManagement');
        } catch (error) {
            this.connectionStatus = ConnectionStatus.Error;
            vscode.window.showErrorMessage(`${t('sidebar.connectFailed')}: ${error}`);
        } finally {
            this.refresh();
        }
    }

    public disconnect(): void {
        this.connectionStatus = ConnectionStatus.Disconnected;
        vscode.window.showInformationMessage(t('sidebar.disconnectSuccess'));
        this.refresh();
    }

    public async editServerUrl(): Promise<void> {
        const config = this.configManager.getConfig();
        const newUrl = await vscode.window.showInputBox({
            prompt: t('setup.serverUrl.prompt'),
            value: config.serverUrl,
            validateInput: (value) => {
                if (!value || value.trim() === '') {
                    return t('setup.serverUrl.required');
                }
                if (!value.startsWith('http://') && !value.startsWith('https://')) {
                    return t('setup.serverUrl.invalid');
                }
                return null;
            }
        });

        if (newUrl) {
            await this.configManager.updateConfig('serverUrl', newUrl.trim());
            vscode.window.showInformationMessage(t('sidebar.serverUrlUpdated'));
        }
    }

    public async editManagementKey(): Promise<void> {
        const newKey = await vscode.window.showInputBox({
            prompt: t('setup.managementKey.prompt'),
            password: true,
            validateInput: (value) => {
                if (!value || value.trim() === '') {
                    return t('setup.managementKey.required');
                }
                return null;
            }
        });

        if (newKey) {
            await this.configManager.updateConfig('managementKey', newKey.trim());
            vscode.window.showInformationMessage(t('sidebar.managementKeyUpdated'));
        }
    }

    public toggleAuthFile(fileName: string): void {
        this.modelFilter.toggleModel(fileName);
        this.refresh();
    }

    public async switchProxyType(): Promise<void> {
        const proxyTypes: { label: string; value: ProxyType }[] = [
            { label: t('proxy.antigravity'), value: 'ant' },
            { label: t('proxy.codex'), value: 'code' },
            { label: t('proxy.claudecode'), value: 'claudecode' }
        ];

        const currentType = this.getCurrentProxyType();
        const items = proxyTypes.map(pt => ({
            label: pt.value === currentType ? `✓ ${pt.label}` : `  ${pt.label}`,
            value: pt.value,
            picked: pt.value === currentType
        }));

        const selected = await vscode.window.showQuickPick(items, {
            placeHolder: t('sidebar.switchProxyType')
        });

        if (selected && selected.value !== currentType) {
            await this.context.globalState.update('proxyType', selected.value);
            vscode.window.showInformationMessage(`${t('statusbar.switchedToProxy')} ${selected.label.trim()}`);
            this.refresh();
        }
    }

    // AI Commit Configuration Node
    private buildAICommitNode(): CliProxyTreeItem[] {
        const aiConfig = AICommitConfig.getInstance();
        const items: CliProxyTreeItem[] = [];

        // API Key
        const apiKey = aiConfig.getConfig<string>(AICommitConfigKeys.API_KEY, '');
        const keyDisplay = apiKey ? '*'.repeat(8) : t('aiCommit.sidebar.notConfigured');
        items.push(new CliProxyTreeItem(
            `${t('aiCommit.sidebar.apiKey')}: ${keyDisplay}`,
            TreeItemType.AICommitItem,
            vscode.TreeItemCollapsibleState.None,
            {
                command: 'cliproxy.aiCommit.sidebar.editApiKey',
                title: t('aiCommit.sidebar.editApiKey')
            },
            'aicommit-apiKey',
            new vscode.ThemeIcon('key')
        ));

        // Model
        const model = aiConfig.getConfig<string>(AICommitConfigKeys.MODEL, 'gpt-4o');
        items.push(new CliProxyTreeItem(
            `${t('aiCommit.sidebar.model')}: ${model}`,
            TreeItemType.AICommitItem,
            vscode.TreeItemCollapsibleState.None,
            {
                command: 'cliproxy.aiCommit.sidebar.editModel',
                title: t('aiCommit.sidebar.editModel')
            },
            'aicommit-model',
            new vscode.ThemeIcon('symbol-class')
        ));

        // Language
        const language = aiConfig.getConfig<string>(AICommitConfigKeys.LANGUAGE, 'Simplified Chinese');
        items.push(new CliProxyTreeItem(
            `${t('aiCommit.sidebar.language')}: ${language}`,
            TreeItemType.AICommitItem,
            vscode.TreeItemCollapsibleState.None,
            {
                command: 'cliproxy.aiCommit.sidebar.editLanguage',
                title: t('aiCommit.sidebar.editLanguage')
            },
            'aicommit-language',
            new vscode.ThemeIcon('globe')
        ));

        // Temperature
        const temperature = aiConfig.getConfig<number>(AICommitConfigKeys.TEMPERATURE, 0.7);
        items.push(new CliProxyTreeItem(
            `${t('aiCommit.sidebar.temperature')}: ${temperature}`,
            TreeItemType.AICommitItem,
            vscode.TreeItemCollapsibleState.None,
            {
                command: 'cliproxy.aiCommit.sidebar.editTemperature',
                title: t('aiCommit.sidebar.editTemperature')
            },
            'aicommit-temperature',
            new vscode.ThemeIcon('dashboard')
        ));

        // Base URL (optional)
        const baseUrl = aiConfig.getConfig<string>(AICommitConfigKeys.BASE_URL, '');
        const urlDisplay = baseUrl || t('aiCommit.sidebar.notConfigured');
        items.push(new CliProxyTreeItem(
            `${t('aiCommit.sidebar.baseUrl')}: ${urlDisplay}`,
            TreeItemType.AICommitItem,
            vscode.TreeItemCollapsibleState.None,
            {
                command: 'cliproxy.aiCommit.sidebar.editBaseUrl',
                title: t('aiCommit.sidebar.editBaseUrl')
            },
            'aicommit-baseUrl',
            new vscode.ThemeIcon('link')
        ));

        // Prompt File
        items.push(new CliProxyTreeItem(
            t('aiCommit.sidebar.openPromptFile'),
            TreeItemType.AICommitItem,
            vscode.TreeItemCollapsibleState.None,
            {
                command: 'cliproxy.aiCommit.sidebar.openPromptFile',
                title: t('aiCommit.sidebar.openPromptFile')
            },
            'aicommit-promptFile',
            new vscode.ThemeIcon('file-code')
        ));

        return items;
    }

    // AI Commit Edit Methods
    public async editAICommitApiKey(): Promise<void> {
        const config = vscode.workspace.getConfiguration('cliproxy.aiCommit');
        const currentKey = config.get<string>('apiKey', '');

        const newKey = await vscode.window.showInputBox({
            prompt: t('aiCommit.sidebar.editApiKey'),
            password: true,
            value: currentKey,
            placeHolder: 'sk-xxxxxxxxxxxxxxxx'
        });

        if (newKey !== undefined) {
            await config.update('apiKey', newKey.trim(), vscode.ConfigurationTarget.Global);
            vscode.window.showInformationMessage(t('aiCommit.sidebar.apiKeyUpdated'));
            this.refresh();
        }
    }

    public async editAICommitModel(): Promise<void> {
        const config = vscode.workspace.getConfiguration('cliproxy.aiCommit');
        const currentModel = config.get<string>('model', 'gpt-4o');

        const newModel = await vscode.window.showInputBox({
            prompt: t('aiCommit.sidebar.editModel'),
            value: currentModel,
            placeHolder: 'gpt-4o, gpt-4, gpt-3.5-turbo'
        });

        if (newModel) {
            await config.update('model', newModel.trim(), vscode.ConfigurationTarget.Global);
            vscode.window.showInformationMessage(t('aiCommit.sidebar.modelUpdated'));
            this.refresh();
        }
    }

    public async editAICommitLanguage(): Promise<void> {
        const config = vscode.workspace.getConfiguration('cliproxy.aiCommit');

        const languages = [
            { label: '简体中文', value: 'Simplified Chinese' },
            { label: 'English', value: 'English' }
        ];

        const currentLanguage = config.get<string>('language', 'Simplified Chinese');
        const items = languages.map(lang => ({
            label: lang.value === currentLanguage ? `✓ ${lang.label}` : `  ${lang.label}`,
            value: lang.value,
            picked: lang.value === currentLanguage
        }));

        const selected = await vscode.window.showQuickPick(items, {
            placeHolder: t('aiCommit.sidebar.editLanguage')
        });

        if (selected) {
            await config.update('language', selected.value, vscode.ConfigurationTarget.Global);
            vscode.window.showInformationMessage(t('aiCommit.sidebar.languageUpdated'));
            this.refresh();
        }
    }

    public async editAICommitTemperature(): Promise<void> {
        const config = vscode.workspace.getConfiguration('cliproxy.aiCommit');
        const currentTemp = config.get<number>('temperature', 0.7);

        const newTemp = await vscode.window.showInputBox({
            prompt: t('aiCommit.sidebar.editTemperature'),
            value: currentTemp.toString(),
            placeHolder: '0.0 - 2.0',
            validateInput: (value) => {
                const num = parseFloat(value);
                if (isNaN(num) || num < 0 || num > 2) {
                    return 'Temperature must be between 0.0 and 2.0';
                }
                return null;
            }
        });

        if (newTemp) {
            await config.update('temperature', parseFloat(newTemp), vscode.ConfigurationTarget.Global);
            vscode.window.showInformationMessage(t('aiCommit.sidebar.temperatureUpdated'));
            this.refresh();
        }
    }

    public async editAICommitBaseUrl(): Promise<void> {
        const config = vscode.workspace.getConfiguration('cliproxy.aiCommit');
        const currentUrl = config.get<string>('baseUrl', '');

        const newUrl = await vscode.window.showInputBox({
            prompt: t('aiCommit.sidebar.editBaseUrl'),
            value: currentUrl,
            placeHolder: 'https://api.openai.com/v1 (optional)'
        });

        if (newUrl !== undefined) {
            await config.update('baseUrl', newUrl.trim(), vscode.ConfigurationTarget.Global);
            vscode.window.showInformationMessage(t('aiCommit.sidebar.baseUrlUpdated'));
            this.refresh();
        }
    }

    public async openAICommitPromptFile(): Promise<void> {
        try {
            const aiConfig = AICommitConfig.getInstance();
            const promptFilePath = await aiConfig.getPromptFilePath();

            const uri = vscode.Uri.file(promptFilePath);
            const document = await vscode.workspace.openTextDocument(uri);
            await vscode.window.showTextDocument(document);
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to open prompt file: ${error}`);
        }
    }

    public dispose(): void {
        this._onDidChangeTreeData.dispose();
    }
}
