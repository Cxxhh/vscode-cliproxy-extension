import * as vscode from 'vscode';

// Language type
export type Language = 'en' | 'zh-CN';

// Translation structure
interface Translations {
    // Commands
    'command.openManagement': string;
    'command.refreshQuota': string;
    'command.openSettings': string;
    'command.setupWizard': string;
    'command.cycleProxyType': string;
    'command.selectModels': string;
    'command.switchLanguage': string;

    // Setup Wizard
    'setup.serverUrl.prompt': string;
    'setup.serverUrl.placeholder': string;
    'setup.serverUrl.required': string;
    'setup.serverUrl.invalid': string;
    'setup.managementKey.prompt': string;
    'setup.managementKey.placeholder': string;
    'setup.managementKey.required': string;
    'setup.success': string;
    'setup.failed': string;

    // Sidebar
    'sidebar.configuration': string;
    'sidebar.connection': string;
    'sidebar.authFiles': string;
    'sidebar.serverUrl': string;
    'sidebar.managementKey': string;
    'sidebar.notConfigured': string;
    'sidebar.status': string;
    'sidebar.disconnected': string;
    'sidebar.connecting': string;
    'sidebar.connected': string;
    'sidebar.error': string;
    'sidebar.connect': string;
    'sidebar.disconnect': string;
    'sidebar.openManagement': string;
    'sidebar.noAuthFiles': string;
    'sidebar.editServerUrl': string;
    'sidebar.editManagementKey': string;
    'sidebar.configInvalid': string;
    'sidebar.connectSuccess': string;
    'sidebar.connectFailed': string;
    'sidebar.disconnectSuccess': string;
    'sidebar.serverUrlUpdated': string;
    'sidebar.managementKeyUpdated': string;
    'sidebar.proxyType': string;
    'sidebar.switchProxyType': string;

    // Status Bar
    'statusbar.cliProxy': string;
    'statusbar.noData': string;
    'statusbar.clickToSelect': string;
    'statusbar.switchedToProxy': string;
    'statusbar.modelQuotas': string;
    'statusbar.clickToSelectModels': string;
    'statusbar.cycleProxyType': string;
    'statusbar.selectModelsPlaceholder': string;
    'statusbar.noQuotaData': string;
    'statusbar.connectFirst': string;
    'statusbar.average': string;
    'statusbar.authFile': string;
    'statusbar.quota': string;
    'statusbar.progress': string;

    // Quota Notifications
    'notification.quotaDepleted': string;
    'notification.quotaDepletedDetail': string;
    'notification.quotaLow': string;
    'notification.quotaLowDetail': string;

    // Quota Status Bar - Errors
    'error.connectionRefused': string;
    'error.connectionRefusedDetail': string;
    'error.authFailed': string;
    'error.authFailedDetail': string;
    'error.notFound': string;
    'error.notFoundDetail': string;
    'error.timeout': string;
    'error.timeoutDetail': string;
    'error.fetchQuotaFailed': string;
    'error.unknown': string;

    // Common
    'common.openSettings': string;
    'common.viewLogs': string;
    'common.refreshed': string;
    'common.files': string;
    'common.file': string;

    // Proxy Types
    'proxy.antigravity': string;
    'proxy.codex': string;
    'proxy.claudecode': string;
    'proxy.current': string;
    'proxy.switchTo': string;

    // Language
    'language.current': string;
    'language.switchTo': string;
    'language.chinese': string;
    'language.english': string;
    'language.switched': string;

    // AI Commit
    'aiCommit.command': string;
    'aiCommit.configure': string;
    'aiCommit.configIncomplete': string;
    'aiCommit.noChangesStaged': string;
    'aiCommit.generatingMessage': string;
    'aiCommit.success': string;
    'aiCommit.failed': string;
    'aiCommit.invalidApiKey': string;
    'aiCommit.rateLimitExceeded': string;
    'aiCommit.serverError': string;
    'aiCommit.serviceUnavailable': string;
    'aiCommit.gettingRepo': string;
    'aiCommit.gettingStagedChanges': string;
    'aiCommit.analyzingChanges': string;
    'aiCommit.analyzingWithContext': string;
    'aiCommit.promptFileCreated': string;

    // AI Commit Sidebar
    'aiCommit.sidebar.title': string;
    'aiCommit.sidebar.apiKey': string;
    'aiCommit.sidebar.model': string;
    'aiCommit.sidebar.language': string;
    'aiCommit.sidebar.temperature': string;
    'aiCommit.sidebar.baseUrl': string;
    'aiCommit.sidebar.promptFile': string;
    'aiCommit.sidebar.editApiKey': string;
    'aiCommit.sidebar.editModel': string;
    'aiCommit.sidebar.editLanguage': string;
    'aiCommit.sidebar.editTemperature': string;
    'aiCommit.sidebar.editBaseUrl': string;
    'aiCommit.sidebar.editPromptFile': string;
    'aiCommit.sidebar.notConfigured': string;
    'aiCommit.sidebar.apiKeyUpdated': string;
    'aiCommit.sidebar.modelUpdated': string;
    'aiCommit.sidebar.languageUpdated': string;
    'aiCommit.sidebar.temperatureUpdated': string;
    'aiCommit.sidebar.baseUrlUpdated': string;
    'aiCommit.sidebar.promptFileUpdated': string;
    'aiCommit.sidebar.openPromptFile': string;
}

// English translations
const en: Translations = {
    // Commands
    'command.openManagement': 'CLI Proxy: Open Management Panel',
    'command.refreshQuota': 'CLI Proxy: Refresh Quota',
    'command.openSettings': 'CLI Proxy: Open Settings',
    'command.setupWizard': 'CLI Proxy: Setup Configuration Wizard',
    'command.cycleProxyType': 'CLI Proxy: Cycle Proxy Type (Ant → Code → Claude Code)',
    'command.selectModels': 'Select Models to Display',
    'command.switchLanguage': 'CLI Proxy: Switch Language',

    // Setup Wizard
    'setup.serverUrl.prompt': 'Enter CLI Proxy Server URL',
    'setup.serverUrl.placeholder': 'http://localhost:8317',
    'setup.serverUrl.required': 'Server URL is required',
    'setup.serverUrl.invalid': 'Server URL must start with http:// or https://',
    'setup.managementKey.prompt': 'Enter Management Key (password)',
    'setup.managementKey.placeholder': 'Enter your management key',
    'setup.managementKey.required': 'Management Key is required',
    'setup.success': 'CLI Proxy configuration saved successfully!',
    'setup.failed': 'Failed to save configuration',

    // Sidebar
    'sidebar.configuration': 'Configuration',
    'sidebar.connection': 'Connection',
    'sidebar.authFiles': 'Auth Files',
    'sidebar.serverUrl': 'Server URL',
    'sidebar.managementKey': 'Management Key',
    'sidebar.notConfigured': 'Not configured',
    'sidebar.status': 'Status',
    'sidebar.disconnected': 'Disconnected',
    'sidebar.connecting': 'Connecting...',
    'sidebar.connected': 'Connected',
    'sidebar.error': 'Error',
    'sidebar.connect': 'Connect',
    'sidebar.disconnect': 'Disconnect',
    'sidebar.openManagement': 'Open Management Panel',
    'sidebar.noAuthFiles': 'No auth files found',
    'sidebar.editServerUrl': 'Edit Server URL',
    'sidebar.editManagementKey': 'Edit Management Key',
    'sidebar.configInvalid': 'Configuration invalid',
    'sidebar.connectSuccess': 'Connected to CLI Proxy server successfully',
    'sidebar.connectFailed': 'Failed to connect',
    'sidebar.disconnectSuccess': 'Disconnected from CLI Proxy server',
    'sidebar.serverUrlUpdated': 'Server URL updated',
    'sidebar.managementKeyUpdated': 'Management Key updated',
    'sidebar.proxyType': 'Proxy Type',
    'sidebar.switchProxyType': 'Switch Proxy Type',

    // Status Bar
    'statusbar.cliProxy': 'CLI Proxy',
    'statusbar.noData': 'No quota data available',
    'statusbar.clickToSelect': 'Click to select which models to display',
    'statusbar.switchedToProxy': 'Switched to',
    'statusbar.modelQuotas': 'CLI Proxy - Model Quotas',
    'statusbar.clickToSelectModels': 'Click to select which models to display',
    'statusbar.cycleProxyType': 'Use "Cycle Proxy Type" command to switch proxy type',
    'statusbar.selectModelsPlaceholder': 'Select models to display in status bar',
    'statusbar.noQuotaData': 'No quota data available',
    'statusbar.connectFirst': 'Please connect to the server first.',
    'statusbar.average': 'Average',
    'statusbar.authFile': 'Auth File',
    'statusbar.quota': 'Quota',
    'statusbar.progress': 'Progress',

    // Quota Notifications
    'notification.quotaDepleted': 'Quota Depleted',
    'notification.quotaDepletedDetail': '{0} - {1} quota is depleted (0%)',
    'notification.quotaLow': 'Quota Low Warning',
    'notification.quotaLowDetail': '{0} - {1} quota is low ({2}%)',

    // Quota Status Bar - Errors
    'error.connectionRefused': 'Connection refused',
    'error.connectionRefusedDetail': 'Cannot connect to CLI Proxy server. Please check if the server is running.',
    'error.authFailed': 'Authentication failed',
    'error.authFailedDetail': 'Invalid management key. Please check your configuration.',
    'error.notFound': 'Endpoint not found',
    'error.notFoundDetail': 'The server endpoint was not found. Please check your server URL.',
    'error.timeout': 'Request timeout',
    'error.timeoutDetail': 'The server did not respond in time. Please try again.',
    'error.fetchQuotaFailed': 'Failed to fetch quota',
    'error.unknown': 'Unknown error',

    // Common
    'common.openSettings': 'Open Settings',
    'common.viewLogs': 'View Logs',
    'common.refreshed': 'CLI Proxy quota refreshed',
    'common.files': 'files',
    'common.file': 'file',

    // Proxy Types
    'proxy.antigravity': 'Antigravity',
    'proxy.codex': 'Codex',
    'proxy.claudecode': 'Claude Code',
    'proxy.current': 'Current Proxy',
    'proxy.switchTo': 'Switch to',

    // Language
    'language.current': 'Current Language',
    'language.switchTo': 'Switch to',
    'language.chinese': 'Chinese',
    'language.english': 'English',
    'language.switched': 'Language switched to',

    // AI Commit
    'aiCommit.command': 'CLI Proxy: AI Commit',
    'aiCommit.configure': 'CLI Proxy: Configure AI Commit',
    'aiCommit.configIncomplete': 'AI Commit configuration incomplete',
    'aiCommit.noChangesStaged': 'No changes staged for commit',
    'aiCommit.generatingMessage': 'Generating commit message...',
    'aiCommit.success': 'Commit message generated successfully!',
    'aiCommit.failed': 'Failed to generate commit message',
    'aiCommit.invalidApiKey': 'Invalid API key or unauthorized access',
    'aiCommit.rateLimitExceeded': 'Rate limit exceeded. Please try again later',
    'aiCommit.serverError': 'API server error. Please try again later',
    'aiCommit.serviceUnavailable': 'API service temporarily unavailable',
    'aiCommit.gettingRepo': 'Getting repository...',
    'aiCommit.gettingStagedChanges': 'Getting staged changes...',
    'aiCommit.analyzingChanges': 'Analyzing changes...',
    'aiCommit.analyzingWithContext': 'Analyzing changes with context...',
    'aiCommit.promptFileCreated': 'Created default prompt file at',

    // AI Commit Sidebar
    'aiCommit.sidebar.title': 'AI Commit',
    'aiCommit.sidebar.apiKey': 'API Key',
    'aiCommit.sidebar.model': 'Model',
    'aiCommit.sidebar.language': 'Language',
    'aiCommit.sidebar.temperature': 'Temperature',
    'aiCommit.sidebar.baseUrl': 'Base URL',
    'aiCommit.sidebar.promptFile': 'Prompt File',
    'aiCommit.sidebar.editApiKey': 'Edit API Key',
    'aiCommit.sidebar.editModel': 'Edit Model',
    'aiCommit.sidebar.editLanguage': 'Edit Language',
    'aiCommit.sidebar.editTemperature': 'Edit Temperature',
    'aiCommit.sidebar.editBaseUrl': 'Edit Base URL',
    'aiCommit.sidebar.editPromptFile': 'Edit Prompt File',
    'aiCommit.sidebar.notConfigured': 'Not configured',
    'aiCommit.sidebar.apiKeyUpdated': 'API Key updated',
    'aiCommit.sidebar.modelUpdated': 'Model updated',
    'aiCommit.sidebar.languageUpdated': 'Language updated',
    'aiCommit.sidebar.temperatureUpdated': 'Temperature updated',
    'aiCommit.sidebar.baseUrlUpdated': 'Base URL updated',
    'aiCommit.sidebar.promptFileUpdated': 'Prompt File updated',
    'aiCommit.sidebar.openPromptFile': 'Open Prompt File',
};

// Chinese translations
const zhCN: Translations = {
    // Commands
    'command.openManagement': 'CLI Proxy: 打开管理面板',
    'command.refreshQuota': 'CLI Proxy: 刷新配额',
    'command.openSettings': 'CLI Proxy: 打开设置',
    'command.setupWizard': 'CLI Proxy: 配置向导',
    'command.cycleProxyType': 'CLI Proxy: 切换代理类型 (Ant → Code → Claude Code)',
    'command.selectModels': '选择要显示的模型',
    'command.switchLanguage': 'CLI Proxy: 切换语言',

    // Setup Wizard
    'setup.serverUrl.prompt': '请输入 CLI Proxy 服务器地址',
    'setup.serverUrl.placeholder': 'http://localhost:8317',
    'setup.serverUrl.required': '服务器地址不能为空',
    'setup.serverUrl.invalid': '服务器地址必须以 http:// 或 https:// 开头',
    'setup.managementKey.prompt': '请输入管理密钥',
    'setup.managementKey.placeholder': '请输入您的管理密钥',
    'setup.managementKey.required': '管理密钥不能为空',
    'setup.success': 'CLI Proxy 配置保存成功！',
    'setup.failed': '保存配置失败',

    // Sidebar
    'sidebar.configuration': '配置',
    'sidebar.connection': '连接',
    'sidebar.authFiles': '授权文件',
    'sidebar.serverUrl': '服务器地址',
    'sidebar.managementKey': '管理密钥',
    'sidebar.notConfigured': '未配置',
    'sidebar.status': '状态',
    'sidebar.disconnected': '未连接',
    'sidebar.connecting': '连接中...',
    'sidebar.connected': '已连接',
    'sidebar.error': '错误',
    'sidebar.connect': '连接',
    'sidebar.disconnect': '断开连接',
    'sidebar.openManagement': '打开管理面板',
    'sidebar.noAuthFiles': '未找到授权文件',
    'sidebar.editServerUrl': '编辑服务器地址',
    'sidebar.editManagementKey': '编辑管理密钥',
    'sidebar.configInvalid': '配置无效',
    'sidebar.connectSuccess': '成功连接到 CLI Proxy 服务器',
    'sidebar.connectFailed': '连接失败',
    'sidebar.disconnectSuccess': '已断开与 CLI Proxy 服务器的连接',
    'sidebar.serverUrlUpdated': '服务器地址已更新',
    'sidebar.managementKeyUpdated': '管理密钥已更新',
    'sidebar.proxyType': '代理类型',
    'sidebar.switchProxyType': '切换代理类型',

    // Status Bar
    'statusbar.cliProxy': 'CLI Proxy',
    'statusbar.noData': '无配额数据',
    'statusbar.clickToSelect': '点击选择要显示的模型',
    'statusbar.switchedToProxy': '已切换到',
    'statusbar.modelQuotas': 'CLI Proxy - 模型配额',
    'statusbar.clickToSelectModels': '点击选择要显示的模型',
    'statusbar.cycleProxyType': '使用"切换代理类型"命令切换代理类型',
    'statusbar.selectModelsPlaceholder': '选择要在状态栏中显示的模型',
    'statusbar.noQuotaData': '无配额数据可用',
    'statusbar.connectFirst': '请先连接到服务器。',
    'statusbar.average': '平均',
    'statusbar.authFile': '认证文件',
    'statusbar.quota': '配额',
    'statusbar.progress': '进度',

    // Quota Notifications
    'notification.quotaDepleted': '额度已耗尽',
    'notification.quotaDepletedDetail': '{0} - {1} 模型额度已耗尽 (0%)',
    'notification.quotaLow': '额度不足警告',
    'notification.quotaLowDetail': '{0} - {1} 模型额度不足 ({2}%)',

    // Quota Status Bar - Errors
    'error.connectionRefused': '连接被拒绝',
    'error.connectionRefusedDetail': '无法连接到 CLI Proxy 服务器。请检查服务器是否正在运行。',
    'error.authFailed': '认证失败',
    'error.authFailedDetail': '管理密钥无效。请检查您的配置。',
    'error.notFound': '端点未找到',
    'error.notFoundDetail': '未找到服务器端点。请检查您的服务器地址。',
    'error.timeout': '请求超时',
    'error.timeoutDetail': '服务器未及时响应。请重试。',
    'error.fetchQuotaFailed': '获取配额失败',
    'error.unknown': '未知错误',

    // Common
    'common.openSettings': '打开设置',
    'common.viewLogs': '查看日志',
    'common.refreshed': 'CLI Proxy 配额已刷新',
    'common.files': '个文件',
    'common.file': '个文件',

    // Proxy Types
    'proxy.antigravity': 'Antigravity',
    'proxy.codex': 'Codex',
    'proxy.claudecode': 'Claude Code',
    'proxy.current': '当前代理',
    'proxy.switchTo': '切换到',

    // Language
    'language.current': '当前语言',
    'language.switchTo': '切换到',
    'language.chinese': '中文',
    'language.english': 'English',
    'language.switched': '语言已切换为',

    // AI Commit
    'aiCommit.command': 'CLI Proxy: AI 提交',
    'aiCommit.configure': 'CLI Proxy: 配置 AI 提交',
    'aiCommit.configIncomplete': 'AI 提交配置不完整',
    'aiCommit.noChangesStaged': '没有暂存的更改可提交',
    'aiCommit.generatingMessage': '正在生成提交消息...',
    'aiCommit.success': '提交消息生成成功！',
    'aiCommit.failed': '生成提交消息失败',
    'aiCommit.invalidApiKey': 'API 密钥无效或未授权访问',
    'aiCommit.rateLimitExceeded': '请求频率超限。请稍后重试',
    'aiCommit.serverError': 'API 服务器错误。请稍后重试',
    'aiCommit.serviceUnavailable': 'API 服务暂时不可用',
    'aiCommit.gettingRepo': '正在获取仓库信息...',
    'aiCommit.gettingStagedChanges': '正在获取暂存的更改...',
    'aiCommit.analyzingChanges': '正在分析更改...',
    'aiCommit.analyzingWithContext': '正在根据上下文分析更改...',
    'aiCommit.promptFileCreated': '已在以下位置创建默认提示词文件',

    // AI Commit Sidebar
    'aiCommit.sidebar.title': 'AI 提交',
    'aiCommit.sidebar.apiKey': 'API 密钥',
    'aiCommit.sidebar.model': '模型',
    'aiCommit.sidebar.language': '语言',
    'aiCommit.sidebar.temperature': '温度',
    'aiCommit.sidebar.baseUrl': '基础 URL',
    'aiCommit.sidebar.promptFile': '提示词文件',
    'aiCommit.sidebar.editApiKey': '编辑 API 密钥',
    'aiCommit.sidebar.editModel': '编辑模型',
    'aiCommit.sidebar.editLanguage': '编辑语言',
    'aiCommit.sidebar.editTemperature': '编辑温度',
    'aiCommit.sidebar.editBaseUrl': '编辑基础 URL',
    'aiCommit.sidebar.editPromptFile': '编辑提示词文件',
    'aiCommit.sidebar.notConfigured': '未配置',
    'aiCommit.sidebar.apiKeyUpdated': 'API 密钥已更新',
    'aiCommit.sidebar.modelUpdated': '模型已更新',
    'aiCommit.sidebar.languageUpdated': '语言已更新',
    'aiCommit.sidebar.temperatureUpdated': '温度已更新',
    'aiCommit.sidebar.baseUrlUpdated': '基础 URL 已更新',
    'aiCommit.sidebar.promptFileUpdated': '提示词文件已更新',
    'aiCommit.sidebar.openPromptFile': '打开提示词文件',
};

// I18n class
export class I18n {
    private static instance: I18n;
    private currentLanguage: Language;
    private context: vscode.ExtensionContext;
    private translations: Record<Language, Translations> = {
        'en': en,
        'zh-CN': zhCN
    };
    private onLanguageChangeEmitter: vscode.EventEmitter<Language>;
    public readonly onLanguageChange: vscode.Event<Language>;

    private constructor(context: vscode.ExtensionContext) {
        this.context = context;
        this.onLanguageChangeEmitter = new vscode.EventEmitter<Language>();
        this.onLanguageChange = this.onLanguageChangeEmitter.event;

        // Get language from settings or use system default
        const config = vscode.workspace.getConfiguration('cliproxy');
        const savedLang = config.get<Language>('language');

        if (savedLang) {
            this.currentLanguage = savedLang;
        } else {
            // Default to Chinese
            this.currentLanguage = 'zh-CN';
        }

        // Listen for configuration changes
        context.subscriptions.push(
            vscode.workspace.onDidChangeConfiguration(e => {
                if (e.affectsConfiguration('cliproxy.language')) {
                    const newLang = vscode.workspace.getConfiguration('cliproxy').get<Language>('language');
                    if (newLang && newLang !== this.currentLanguage) {
                        this.currentLanguage = newLang;
                        this.onLanguageChangeEmitter.fire(newLang);
                    }
                }
            })
        );
    }

    public static initialize(context: vscode.ExtensionContext): void {
        I18n.instance = new I18n(context);
    }

    public static getInstance(): I18n {
        if (!I18n.instance) {
            throw new Error('I18n not initialized. Call I18n.initialize() first.');
        }
        return I18n.instance;
    }

    public t(key: keyof Translations, ...args: any[]): string {
        let text = this.translations[this.currentLanguage][key];

        // Simple placeholder replacement {0}, {1}, etc.
        args.forEach((arg, index) => {
            text = text.replace(`{${index}}`, String(arg));
        });

        return text;
    }

    public getCurrentLanguage(): Language {
        return this.currentLanguage;
    }

    public async switchLanguage(lang?: Language): Promise<void> {
        if (!lang) {
            // Show quick pick
            const items = [
                { label: 'English', value: 'en' as Language },
                { label: '中文', value: 'zh-CN' as Language }
            ];

            const selected = await vscode.window.showQuickPick(items, {
                placeHolder: this.t('language.switchTo')
            });

            if (!selected) {
                return;
            }

            lang = selected.value;
        }

        this.currentLanguage = lang;

        // Save to settings
        const config = vscode.workspace.getConfiguration('cliproxy');
        await config.update('language', lang, vscode.ConfigurationTarget.Global);

        const langName = lang === 'zh-CN' ? this.t('language.chinese') : this.t('language.english');
        vscode.window.showInformationMessage(`${this.t('language.switched')} ${langName}`);

        // Trigger UI refresh
        vscode.commands.executeCommand('cliproxy.sidebar.refresh');
    }
}

// Helper function for easy access
export function t(key: keyof Translations, ...args: any[]): string {
    return I18n.getInstance().t(key, ...args);
}
