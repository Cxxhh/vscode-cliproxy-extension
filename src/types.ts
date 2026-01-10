// 认证文件类型
export type AuthFileType = 'ANTIGRAVITY_CONFIG' | 'CODEX_CONFIG' | 'GEMINI_CLI_CONFIG';

// 代理类型
export type ProxyType = 'ant' | 'code' | 'claudecode';

// 认证文件信息
export interface AuthFile {
    name: string;
    displayName: string;
    type: AuthFileType;
    enabled?: boolean;
}

// 文件配额详情
export interface FileQuotaDetail {
    fileName: string;         // 文件名
    displayName: string;      // 文件显示名称
    percentage: number;       // 该文件对此模型的配额百分比
}

// 模型配额信息（新增 - 按模型聚合）
export interface ModelQuota {
    modelId: string;          // 模型 ID，如 "gemini-1.5-pro-002"
    displayName: string;      // 显示名称，如 "Gemini 1.5 Pro"
    percentage: number;       // 配额百分比 0-100（平均值）
    fileCount: number;        // 关联的文件数量
    sourceFiles: string[];    // 来源文件列表
    fileQuotaDetails: FileQuotaDetail[]; // 每个文件的详细配额信息
    enabled: boolean;         // 是否启用
}

// 额度信息（保持向后兼容）
export interface QuotaInfo {
    fileName: string;
    displayName: string;
    type: AuthFileType;
    percentage: number;
    enabled: boolean;
}

// 连接状态
export enum ConnectionStatus {
    Disconnected = 'disconnected',
    Connecting = 'connecting',
    Connected = 'connected',
    Error = 'error'
}

// 状态栏显示格式
export enum StatusBarFormat {
    ICON = 'icon',              // 仅图标 🚀
    DOT = 'dot',                // 仅状态球 🟢
    PERCENT = 'percent',        // 仅数字 75%
    COMPACT = 'compact',        // 状态球 + 数字 🟢 75%
    NAME_PERCENT = 'name_percent', // 模型名 + 数字 Gemini: 75%
    STANDARD = 'standard'       // 状态球 + 模型名 + 数字 🟢 Gemini: 75% (默认)
}

// 配置数据
export interface CliProxyConfig {
    serverUrl: string;
    managementKey: string;
    refreshInterval: number;
    showStatusBar: boolean;
    statusBarFormat?: StatusBarFormat; // 状态栏显示格式
    warningThreshold?: number;   // 警告阈值 (默认 50%)
    criticalThreshold?: number;  // 危险阈值 (默认 20%)
}

// TreeView 节点类型
export enum TreeItemType {
    Configuration = 'configuration',
    ConfigurationItem = 'configurationItem',
    Connection = 'connection',
    ConnectionItem = 'connectionItem',
    AuthFiles = 'authfiles',
    AuthFile = 'authfile',
    Language = 'language',
    LanguageItem = 'languageItem',
    ProxySwitch = 'proxySwitch',
    ProxySwitchItem = 'proxySwitchItem',
    AICommit = 'aicommit',
    AICommitItem = 'aicommitItem'
}
