import * as vscode from 'vscode';
import { ConfigManager } from './configManager';
import { QuotaManager } from './quotaManager';
import { ModelFilter } from './modelFilter';
import { ConnectionStatus, TreeItemType } from './types';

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
                    'Configuration',
                    TreeItemType.Configuration,
                    vscode.TreeItemCollapsibleState.Expanded,
                    undefined,
                    'configuration',
                    new vscode.ThemeIcon('gear')
                ),
                new CliProxyTreeItem(
                    'Connection',
                    TreeItemType.Connection,
                    vscode.TreeItemCollapsibleState.Expanded,
                    undefined,
                    'connection',
                    new vscode.ThemeIcon('plug')
                ),
                new CliProxyTreeItem(
                    'Auth Files',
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
            `Server URL: ${config.serverUrl}`,
            TreeItemType.ConfigurationItem,
            vscode.TreeItemCollapsibleState.None,
            {
                command: 'cliproxy.sidebar.editServerUrl',
                title: 'Edit Server URL'
            },
            'config-serverUrl',
            new vscode.ThemeIcon('globe')
        ));

        // Management Key item
        const keyDisplay = config.managementKey ? '*'.repeat(8) : 'Not configured';
        items.push(new CliProxyTreeItem(
            `Management Key: ${keyDisplay}`,
            TreeItemType.ConfigurationItem,
            vscode.TreeItemCollapsibleState.None,
            {
                command: 'cliproxy.sidebar.editManagementKey',
                title: 'Edit Management Key'
            },
            'config-managementKey',
            new vscode.ThemeIcon('key')
        ));

        return items;
    }

    private buildConnectionNode(): CliProxyTreeItem[] {
        const items: CliProxyTreeItem[] = [];

        // Status item
        let statusText = '';
        let statusIcon = '';
        switch (this.connectionStatus) {
            case ConnectionStatus.Disconnected:
                statusText = 'Status: Disconnected';
                statusIcon = 'circle-slash';
                break;
            case ConnectionStatus.Connecting:
                statusText = 'Status: Connecting...';
                statusIcon = 'loading~spin';
                break;
            case ConnectionStatus.Connected:
                statusText = 'Status: Connected';
                statusIcon = 'check';
                break;
            case ConnectionStatus.Error:
                statusText = 'Status: Error';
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
                'Disconnect',
                TreeItemType.ConnectionItem,
                vscode.TreeItemCollapsibleState.None,
                {
                    command: 'cliproxy.sidebar.disconnect',
                    title: 'Disconnect'
                },
                'connection-disconnect',
                new vscode.ThemeIcon('debug-disconnect')
            ));

            // Open Management Panel button
            items.push(new CliProxyTreeItem(
                'Open Management Panel',
                TreeItemType.ConnectionItem,
                vscode.TreeItemCollapsibleState.None,
                {
                    command: 'cliproxy.openManagement',
                    title: 'Open Management Panel'
                },
                'connection-open',
                new vscode.ThemeIcon('globe')
            ));
        } else {
            items.push(new CliProxyTreeItem(
                'Connect',
                TreeItemType.ConnectionItem,
                vscode.TreeItemCollapsibleState.None,
                {
                    command: 'cliproxy.sidebar.connect',
                    title: 'Connect'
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
                'No auth files found',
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
            vscode.window.showErrorMessage(`Configuration invalid: ${validation.errors.join(', ')}`);
            return;
        }

        this.connectionStatus = ConnectionStatus.Connecting;
        this.refresh();

        try {
            await this.quotaManager.fetchAuthFiles();
            await this.quotaManager.refreshQuotas();

            this.connectionStatus = ConnectionStatus.Connected;
            vscode.window.showInformationMessage('Connected to CLI Proxy server successfully');

            // Auto-open ManagementPanel
            vscode.commands.executeCommand('cliproxy.openManagement');
        } catch (error) {
            this.connectionStatus = ConnectionStatus.Error;
            vscode.window.showErrorMessage(`Failed to connect: ${error}`);
        } finally {
            this.refresh();
        }
    }

    public disconnect(): void {
        this.connectionStatus = ConnectionStatus.Disconnected;
        vscode.window.showInformationMessage('Disconnected from CLI Proxy server');
        this.refresh();
    }

    public async editServerUrl(): Promise<void> {
        const config = this.configManager.getConfig();
        const newUrl = await vscode.window.showInputBox({
            prompt: 'Enter CLI Proxy Server URL',
            value: config.serverUrl,
            validateInput: (value) => {
                if (!value || value.trim() === '') {
                    return 'Server URL is required';
                }
                if (!value.startsWith('http://') && !value.startsWith('https://')) {
                    return 'URL must start with http:// or https://';
                }
                return null;
            }
        });

        if (newUrl) {
            await this.configManager.updateConfig('serverUrl', newUrl.trim());
            vscode.window.showInformationMessage('Server URL updated');
        }
    }

    public async editManagementKey(): Promise<void> {
        const newKey = await vscode.window.showInputBox({
            prompt: 'Enter Management Key',
            password: true,
            validateInput: (value) => {
                if (!value || value.trim() === '') {
                    return 'Management Key is required';
                }
                return null;
            }
        });

        if (newKey) {
            await this.configManager.updateConfig('managementKey', newKey.trim());
            vscode.window.showInformationMessage('Management Key updated');
        }
    }

    public toggleAuthFile(fileName: string): void {
        this.modelFilter.toggleModel(fileName);
        this.refresh();
    }

    public dispose(): void {
        this._onDidChangeTreeData.dispose();
    }
}
