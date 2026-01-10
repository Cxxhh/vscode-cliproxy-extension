import * as vscode from 'vscode';
import { ManagementPanel } from './managementPanel';
import { QuotaStatusBar } from './quotaStatusBar';
import { ConfigManager } from './configManager';
import { ModelFilter } from './modelFilter';
import { QuotaManager } from './quotaManager';
import { SidebarProvider } from './sidebarProvider';
import { ConnectionStatus } from './types';
import { I18n, t } from './i18n';
import { AICommitConfig } from './ai-commit/config';
import { generateCommitMessage, configureAICommit } from './ai-commit';

let managementPanel: ManagementPanel | undefined;
let quotaStatusBar: QuotaStatusBar | undefined;
let sidebarProvider: SidebarProvider | undefined;
let configManager: ConfigManager | undefined;
let modelFilter: ModelFilter | undefined;
let quotaManager: QuotaManager | undefined;

async function showSetupWizard() {
    const config = vscode.workspace.getConfiguration('cliproxy');

    // Step 1: Ask for server URL
    const serverUrl = await vscode.window.showInputBox({
        prompt: t('setup.serverUrl.prompt'),
        placeHolder: t('setup.serverUrl.placeholder'),
        value: config.get<string>('serverUrl', 'http://localhost:8317'),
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

    if (!serverUrl) {
        return; // User cancelled
    }

    // Step 2: Ask for management key
    const managementKey = await vscode.window.showInputBox({
        prompt: t('setup.managementKey.prompt'),
        placeHolder: t('setup.managementKey.placeholder'),
        password: true,
        validateInput: (value) => {
            if (!value || value.trim() === '') {
                return t('setup.managementKey.required');
            }
            return null;
        }
    });

    if (!managementKey) {
        return; // User cancelled
    }

    // Save configuration
    try {
        await config.update('serverUrl', serverUrl.trim(), vscode.ConfigurationTarget.Global);
        await config.update('managementKey', managementKey.trim(), vscode.ConfigurationTarget.Global);

        vscode.window.showInformationMessage(t('setup.success'));

        // Refresh quota after configuration
        if (quotaStatusBar) {
            await quotaStatusBar.refresh();
        }
    } catch (error) {
        vscode.window.showErrorMessage(`${t('setup.failed')}: ${error}`);
    }
}

export function activate(context: vscode.ExtensionContext) {
    console.log('CLI Proxy Manager extension is now active');

    // 0. Initialize i18n first
    I18n.initialize(context);

    // 0.1 Initialize AI Commit config
    AICommitConfig.getInstance(context);

    // 1. Initialize core managers
    configManager = new ConfigManager(context);
    modelFilter = new ModelFilter(context);
    quotaManager = new QuotaManager(configManager, modelFilter);

    // 2. Initialize UI components
    sidebarProvider = new SidebarProvider(
        context,
        configManager,
        quotaManager,
        modelFilter
    );
    quotaStatusBar = new QuotaStatusBar(
        context,
        quotaManager,
        modelFilter
    );

    // 3. Register TreeView
    const treeView = vscode.window.createTreeView('cliproxy-sidebar', {
        treeDataProvider: sidebarProvider,
        showCollapseAll: true
    });
    context.subscriptions.push(treeView);

    // 4. Register commands
    // Existing commands
    const openManagementCommand = vscode.commands.registerCommand(
        'cliproxy.openManagement',
        () => {
            if (!managementPanel) {
                managementPanel = new ManagementPanel(context);
            }
            managementPanel.show();
        }
    );

    const refreshQuotaCommand = vscode.commands.registerCommand(
        'cliproxy.refreshQuota',
        async () => {
            await quotaStatusBar?.refresh();
            vscode.window.showInformationMessage('CLI Proxy quota refreshed');
        }
    );

    const openSettingsCommand = vscode.commands.registerCommand(
        'cliproxy.openSettings',
        () => {
            vscode.commands.executeCommand(
                'workbench.action.openSettings',
                'cliproxy'
            );
        }
    );

    const showSetupCommand = vscode.commands.registerCommand(
        'cliproxy.showSetup',
        async () => {
            await showSetupWizard();
        }
    );

    const cycleProxyTypeCommand = vscode.commands.registerCommand(
        'cliproxy.cycleProxyType',
        () => {
            quotaStatusBar?.cycleProxyType();
            // Also update sidebar view
            sidebarProvider?.refresh();
        }
    );

    // New sidebar commands
    const editServerUrlCommand = vscode.commands.registerCommand(
        'cliproxy.sidebar.editServerUrl',
        () => {
            sidebarProvider?.editServerUrl();
        }
    );

    const editManagementKeyCommand = vscode.commands.registerCommand(
        'cliproxy.sidebar.editManagementKey',
        () => {
            sidebarProvider?.editManagementKey();
        }
    );

    const connectCommand = vscode.commands.registerCommand(
        'cliproxy.sidebar.connect',
        () => {
            sidebarProvider?.connect();
        }
    );

    const disconnectCommand = vscode.commands.registerCommand(
        'cliproxy.sidebar.disconnect',
        () => {
            sidebarProvider?.disconnect();
        }
    );

    const toggleAuthFileCommand = vscode.commands.registerCommand(
        'cliproxy.sidebar.toggleAuthFile',
        (fileName: string) => {
            sidebarProvider?.toggleAuthFile(fileName);
        }
    );

    const sidebarRefreshCommand = vscode.commands.registerCommand(
        'cliproxy.sidebar.refresh',
        () => {
            sidebarProvider?.refresh();
        }
    );

    // New statusbar commands
    const selectModelsCommand = vscode.commands.registerCommand(
        'cliproxy.statusbar.selectModels',
        () => {
            quotaStatusBar?.showModelPicker();
        }
    );

    // Language switch command
    const switchLanguageCommand = vscode.commands.registerCommand(
        'cliproxy.switchLanguage',
        async () => {
            await I18n.getInstance().switchLanguage();
        }
    );

    // Sidebar proxy switch command
    const sidebarSwitchProxyTypeCommand = vscode.commands.registerCommand(
        'cliproxy.sidebar.switchProxyType',
        async () => {
            await sidebarProvider?.switchProxyType();
            // Also update status bar
            quotaStatusBar?.cycleProxyType();
        }
    );

    // AI Commit commands
    const aiCommitCommand = vscode.commands.registerCommand(
        'cliproxy.aiCommit',
        async (arg) => {
            await generateCommitMessage(arg);
        }
    );

    const aiCommitConfigureCommand = vscode.commands.registerCommand(
        'cliproxy.aiCommit.configure',
        async () => {
            await configureAICommit();
        }
    );

    // AI Commit Sidebar commands
    const aiCommitEditApiKeyCommand = vscode.commands.registerCommand(
        'cliproxy.aiCommit.sidebar.editApiKey',
        () => {
            sidebarProvider?.editAICommitApiKey();
        }
    );

    const aiCommitEditModelCommand = vscode.commands.registerCommand(
        'cliproxy.aiCommit.sidebar.editModel',
        () => {
            sidebarProvider?.editAICommitModel();
        }
    );

    const aiCommitEditLanguageCommand = vscode.commands.registerCommand(
        'cliproxy.aiCommit.sidebar.editLanguage',
        () => {
            sidebarProvider?.editAICommitLanguage();
        }
    );

    const aiCommitEditTemperatureCommand = vscode.commands.registerCommand(
        'cliproxy.aiCommit.sidebar.editTemperature',
        () => {
            sidebarProvider?.editAICommitTemperature();
        }
    );

    const aiCommitEditBaseUrlCommand = vscode.commands.registerCommand(
        'cliproxy.aiCommit.sidebar.editBaseUrl',
        () => {
            sidebarProvider?.editAICommitBaseUrl();
        }
    );

    const aiCommitOpenPromptFileCommand = vscode.commands.registerCommand(
        'cliproxy.aiCommit.sidebar.openPromptFile',
        () => {
            sidebarProvider?.openAICommitPromptFile();
        }
    );

    context.subscriptions.push(
        openManagementCommand,
        refreshQuotaCommand,
        openSettingsCommand,
        showSetupCommand,
        cycleProxyTypeCommand,
        editServerUrlCommand,
        editManagementKeyCommand,
        connectCommand,
        disconnectCommand,
        toggleAuthFileCommand,
        sidebarRefreshCommand,
        selectModelsCommand,
        switchLanguageCommand,
        sidebarSwitchProxyTypeCommand,
        aiCommitCommand,
        aiCommitConfigureCommand,
        aiCommitEditApiKeyCommand,
        aiCommitEditModelCommand,
        aiCommitEditLanguageCommand,
        aiCommitEditTemperatureCommand,
        aiCommitEditBaseUrlCommand,
        aiCommitOpenPromptFileCommand
    );

    // 5. Setup event listeners
    configManager.onConfigChange(() => {
        quotaManager?.refreshQuotas();
        sidebarProvider?.refresh();
    });

    quotaManager.onQuotaUpdate(() => {
        sidebarProvider?.refresh();
    });

    modelFilter.onFilterChange(() => {
        sidebarProvider?.refresh();
    });

    // Listen to language changes
    I18n.getInstance().onLanguageChange(() => {
        sidebarProvider?.refresh();
    });

    // 6. Auto-connect and refresh on startup
    const autoConnect = async () => {
        if (!configManager || !quotaManager || !sidebarProvider) {
            console.warn('[Extension] Managers not initialized, skipping auto-connect');
            return;
        }

        const config = configManager.getConfig();
        const validation = configManager.validateConfig(config);

        if (validation.valid) {
            console.log('[Extension] Auto-connecting to CLI Proxy server...');

            // 设置连接中状态
            sidebarProvider.setConnectionStatus(ConnectionStatus.Connecting);

            try {
                // 静默尝试连接和刷新配额
                await quotaManager.fetchAuthFiles();
                await quotaManager.refreshQuotas();

                // 设置已连接状态
                sidebarProvider.setConnectionStatus(ConnectionStatus.Connected);
                console.log('[Extension] Auto-connected successfully');
            } catch (error) {
                console.warn('[Extension] Auto-connect failed (will retry on next refresh):', error);
                // 设置错误状态
                sidebarProvider.setConnectionStatus(ConnectionStatus.Error);
                // 不显示错误消息，让用户在需要时手动连接或刷新
            }
        } else {
            console.log('[Extension] Configuration not complete, skipping auto-connect');
            console.log('[Extension] Missing:', validation.errors.join(', '));
            // 保持未连接状态
            sidebarProvider.setConnectionStatus(ConnectionStatus.Disconnected);
        }
    };

    // 7. Start auto-refresh (includes initial refresh)
    quotaStatusBar.startAutoRefresh();

    // 8. Auto-connect after a short delay (让 UI 先初始化完成)
    setTimeout(() => {
        autoConnect();
    }, 1000);
}

export function deactivate() {
    quotaStatusBar?.dispose();
    managementPanel?.dispose();
    sidebarProvider?.dispose();
    configManager?.dispose();
    modelFilter?.dispose();
    quotaManager?.dispose();
}
