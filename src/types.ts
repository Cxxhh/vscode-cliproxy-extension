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

// 模型配额信息（新增 - 按模型聚合）
export interface ModelQuota {
    modelId: string;          // 模型 ID，如 "gemini-1.5-pro-002"
    displayName: string;      // 显示名称，如 "Gemini 1.5 Pro"
    percentage: number;       // 配额百分比 0-100
    fileCount: number;        // 关联的文件数量
    sourceFiles: string[];    // 来源文件列表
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

// 配置数据
export interface CliProxyConfig {
    serverUrl: string;
    managementKey: string;
    refreshInterval: number;
    showStatusBar: boolean;
}

// TreeView 节点类型
export enum TreeItemType {
    Configuration = 'configuration',
    ConfigurationItem = 'configurationItem',
    Connection = 'connection',
    ConnectionItem = 'connectionItem',
    AuthFiles = 'authfiles',
    AuthFile = 'authfile'
}
