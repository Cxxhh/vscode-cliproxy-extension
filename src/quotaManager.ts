import * as vscode from 'vscode';
import axios from 'axios';
import { ConfigManager } from './configManager';
import { ModelFilter } from './modelFilter';
import { AuthFile, QuotaInfo, AuthFileType, ModelQuota, FileQuotaDetail } from './types';

export class QuotaManager {
    private quotaData: QuotaInfo[] = [];
    private modelQuotas: ModelQuota[] = [];  // 新增：按模型聚合的配额数据
    private quotaUpdateEmitter: vscode.EventEmitter<QuotaInfo[]>;
    private modelQuotaUpdateEmitter: vscode.EventEmitter<ModelQuota[]>;  // 新增：模型配额更新事件
    public readonly onQuotaUpdate: vscode.Event<QuotaInfo[]>;
    public readonly onModelQuotaUpdate: vscode.Event<ModelQuota[]>;  // 新增

    constructor(
        private configManager: ConfigManager,
        private modelFilter: ModelFilter
    ) {
        this.quotaUpdateEmitter = new vscode.EventEmitter<QuotaInfo[]>();
        this.onQuotaUpdate = this.quotaUpdateEmitter.event;
        this.modelQuotaUpdateEmitter = new vscode.EventEmitter<ModelQuota[]>();
        this.onModelQuotaUpdate = this.modelQuotaUpdateEmitter.event;
    }

    public async refreshQuotas(): Promise<QuotaInfo[]> {
        try {
            const config = this.configManager.getConfig();
            const { serverUrl, managementKey } = config;

            console.log('[QuotaManager] Starting refresh, serverUrl:', serverUrl, 'has managementKey:', !!managementKey);

            if (!managementKey) {
                console.warn('[QuotaManager] No managementKey configured');
                this.quotaData = [];
                this.modelQuotas = [];
                this.quotaUpdateEmitter.fire(this.quotaData);
                this.modelQuotaUpdateEmitter.fire(this.modelQuotas);
                return this.quotaData;
            }

            console.log('[QuotaManager] Fetching auth files...');
            const authFiles = await this.fetchAuthFiles();
            console.log('[QuotaManager] Received auth files:', authFiles.length, authFiles);

            // 存储所有模型的配额数据，用于聚合
            const modelDataMap = new Map<string, {
                percentages: number[];
                files: string[];
                fileDetails: FileQuotaDetail[];
            }>();

            for (const file of authFiles) {
                const authIndex = (file as any).authIndex;

                if (!authIndex) {
                    console.warn(`[QuotaManager] Skipping file ${file.name}: missing authIndex`);
                    continue;
                }

                console.log(`[QuotaManager] Processing file ${file.name}, type: ${file.type}, authIndex: ${authIndex}`);

                if (file.type === 'ANTIGRAVITY_CONFIG') {
                    // 获取所有模型的配额
                    const models = await this.fetchAntigravityQuotaAllModels(serverUrl, managementKey, file.name, authIndex);
                    if (models) {
                        for (const [modelId, quota] of Object.entries(models)) {
                            if (!modelDataMap.has(modelId)) {
                                modelDataMap.set(modelId, { percentages: [], files: [], fileDetails: [] });
                            }
                            const data = modelDataMap.get(modelId)!;
                            data.percentages.push(quota.percentage);
                            data.files.push(file.name);
                            data.fileDetails.push({
                                fileName: file.name,
                                displayName: file.displayName,
                                percentage: quota.percentage
                            });
                        }
                    }
                } else if (file.type === 'CODEX_CONFIG') {
                    // Codex 按文件处理（暂不聚合）
                    const quota = await this.fetchCodexQuota(serverUrl, managementKey, file.name, authIndex);
                    if (quota) {
                        const modelId = 'codex';
                        if (!modelDataMap.has(modelId)) {
                            modelDataMap.set(modelId, { percentages: [], files: [], fileDetails: [] });
                        }
                        const data = modelDataMap.get(modelId)!;
                        data.percentages.push(quota.percentage);
                        data.files.push(file.name);
                        data.fileDetails.push({
                            fileName: file.name,
                            displayName: file.displayName,
                            percentage: quota.percentage
                        });
                    }
                } else if (file.type === 'GEMINI_CLI_CONFIG') {
                    // Gemini CLI 按文件处理（暂不聚合）
                    const quota = await this.fetchGeminiQuota(serverUrl, managementKey, file.name, authIndex);
                    if (quota) {
                        const modelId = 'gemini-cli';
                        if (!modelDataMap.has(modelId)) {
                            modelDataMap.set(modelId, { percentages: [], files: [], fileDetails: [] });
                        }
                        const data = modelDataMap.get(modelId)!;
                        data.percentages.push(quota.percentage);
                        data.files.push(file.name);
                        data.fileDetails.push({
                            fileName: file.name,
                            displayName: file.displayName,
                            percentage: quota.percentage
                        });
                    }
                }
            }

            // 聚合模型配额数据
            this.modelQuotas = [];
            for (const [modelId, data] of modelDataMap.entries()) {
                // 计算平均配额
                const avgPercentage = Math.round(
                    data.percentages.reduce((sum, p) => sum + p, 0) / data.percentages.length
                );

                this.modelQuotas.push({
                    modelId,
                    displayName: this.getModelDisplayName(modelId),
                    percentage: avgPercentage,
                    fileCount: data.files.length,
                    sourceFiles: data.files,
                    fileQuotaDetails: data.fileDetails,
                    enabled: this.modelFilter.isModelEnabled(modelId)
                });
            }

            console.log('[QuotaManager] Aggregated model quotas:', this.modelQuotas);

            // 如果没有任何模型被启用，自动启用所有模型
            if (this.modelFilter.getEnabledModels().length === 0 && this.modelQuotas.length > 0) {
                console.log('[QuotaManager] Auto-enabling all models');
                this.modelFilter.setEnabledModels(this.modelQuotas.map(q => q.modelId));
            }

            // 更新 enabled 状态
            this.modelQuotas.forEach(q => {
                q.enabled = this.modelFilter.isModelEnabled(q.modelId);
            });

            // 发送更新事件
            this.modelQuotaUpdateEmitter.fire(this.modelQuotas);

            // 保持向后兼容：同时维护旧的 quotaData
            this.quotaData = this.modelQuotas.map(mq => ({
                fileName: mq.modelId,
                displayName: mq.displayName,
                type: 'ANTIGRAVITY_CONFIG',
                percentage: mq.percentage,
                enabled: mq.enabled
            }));
            this.quotaUpdateEmitter.fire(this.quotaData);

            return this.quotaData;
        } catch (error) {
            console.error('[QuotaManager] Error refreshing quotas:', error);
            if (error instanceof Error) {
                console.error('[QuotaManager] Error stack:', error.stack);
            }
            this.quotaData = [];
            this.modelQuotas = [];
            this.quotaUpdateEmitter.fire(this.quotaData);
            this.modelQuotaUpdateEmitter.fire(this.modelQuotas);
            return this.quotaData;
        }
    }

    // 新增：获取模型的显示名称
    private getModelDisplayName(modelId: string): string {
        const displayNames: Record<string, string> = {
            'gemini-1.5-pro-002': 'Gemini 1.5 Pro',
            'gemini-1.5-flash-002': 'Gemini 1.5 Flash',
            'gemini-2.0-flash-thinking-exp-01-21': 'Gemini 2.0 Flash (Thinking)',
            'claude-3-5-sonnet': 'Claude 3.5 Sonnet',
            'claude-3-5-haiku': 'Claude 3.5 Haiku',
            'claude-3-opus': 'Claude 3 Opus',
            'gpt-4o': 'GPT-4o',
            'gpt-4': 'GPT-4',
            'codex': 'ChatGPT (Codex)',
            'gemini-cli': 'Gemini CLI'
        };
        return displayNames[modelId] || modelId;
    }

    // 新增：获取模型配额列表
    public getModelQuotas(): ModelQuota[] {
        return this.modelQuotas;
    }

    // 新增：获取已启用的模型配额
    public getEnabledModelQuotas(): ModelQuota[] {
        return this.modelQuotas.filter(q => this.modelFilter.isModelEnabled(q.modelId));
    }

    public getQuotas(): QuotaInfo[] {
        return this.quotaData;
    }

    public getEnabledQuotas(): QuotaInfo[] {
        return this.quotaData.filter(q => this.modelFilter.isModelEnabled(q.fileName));
    }

    public calculateTotalQuota(): number {
        const enabledQuotas = this.getEnabledQuotas();
        if (enabledQuotas.length === 0) {
            return 0;
        }
        const total = enabledQuotas.reduce((sum, q) => sum + q.percentage, 0);
        return Math.round(total / enabledQuotas.length);
    }

    public async fetchAuthFiles(): Promise<AuthFile[]> {
        try {
            const config = this.configManager.getConfig();
            const { serverUrl, managementKey } = config;

            console.log('[QuotaManager] Fetching auth files from:', `${serverUrl}/v0/management/auth-files`);

            const response = await axios.get(`${serverUrl}/v0/management/auth-files`, {
                headers: { 'Authorization': `Bearer ${managementKey}` },
                timeout: 8000
            });

            console.log('[QuotaManager] Auth files response status:', response.status);
            console.log('[QuotaManager] Auth files response data:', response.data);

            const files = response.data?.files || [];
            console.log('[QuotaManager] Parsed files array:', files);

            const result = files.map((file: any) => {
                const authIndex = file.auth_index || file.authIndex;
                const displayName = file.label || file.email || file.name.replace(/\.(json|txt)$/, '');
                console.log(`[QuotaManager] Mapping file: ${file.name}, type: ${file.type}, authIndex: ${authIndex}, displayName: ${displayName}`);

                return {
                    name: file.name,
                    displayName: displayName,
                    type: this.normalizeFileType(file.type),
                    enabled: this.modelFilter.isModelEnabled(file.name),
                    authIndex: authIndex
                };
            });

            console.log('[QuotaManager] Returning mapped files:', result);
            return result;
        } catch (error) {
            console.error('[QuotaManager] Error fetching auth files:', error);
            if (axios.isAxiosError(error)) {
                console.error('[QuotaManager] Axios error details:', {
                    status: error.response?.status,
                    statusText: error.response?.statusText,
                    data: error.response?.data,
                    message: error.message
                });
            }
            throw error;
        }
    }

    private normalizeFileType(type: string): AuthFileType {
        // 将 API 返回的类型标准化
        const normalizedType = type.toLowerCase().replace(/-/g, '_');
        console.log(`[QuotaManager] Normalizing type: "${type}" -> "${normalizedType}"`);

        switch (normalizedType) {
            case 'antigravity':
                return 'ANTIGRAVITY_CONFIG';
            case 'codex':
                return 'CODEX_CONFIG';
            case 'gemini':
            case 'gemini_cli':
                return 'GEMINI_CLI_CONFIG';
            default:
                console.warn(`[QuotaManager] Unknown type "${type}", defaulting to ANTIGRAVITY_CONFIG`);
                return 'ANTIGRAVITY_CONFIG'; // 默认值
        }
    }

    // 新增：获取 Antigravity 所有模型的配额
    private async fetchAntigravityQuotaAllModels(
        serverUrl: string,
        managementKey: string,
        fileName: string,
        authIndex: string
    ): Promise<Record<string, { percentage: number }> | null> {
        try {
            console.log(`[QuotaManager] Fetching all Antigravity models quota for ${fileName}...`);

            const response = await axios.post(
                `${serverUrl}/v0/management/api-call`,
                {
                    authIndex: authIndex,
                    method: 'POST',
                    url: 'https://daily-cloudcode-pa.googleapis.com/v1internal:fetchAvailableModels',
                    header: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer $TOKEN$',
                        'User-Agent': 'antigravity/1.11.5 windows/amd64'
                    },
                    data: '{}'
                },
                {
                    headers: { 'Authorization': `Bearer ${managementKey}` },
                    timeout: 8000
                }
            );

            const body = typeof response.data.body === 'string'
                ? JSON.parse(response.data.body)
                : response.data.body;

            const models = body?.models;

            if (models && typeof models === 'object') {
                const result: Record<string, { percentage: number }> = {};

                for (const [modelId, modelData] of Object.entries(models)) {
                    if (typeof modelData === 'object' && modelData !== null) {
                        const data = modelData as any;
                        const quotaInfo = data.quotaInfo || data.quota_info;

                        if (quotaInfo) {
                            const remainingFraction = quotaInfo.remainingFraction || quotaInfo.remaining_fraction || 0;
                            const percentage = Math.round(remainingFraction * 100);
                            result[modelId] = { percentage };
                            console.log(`[QuotaManager] Model ${modelId}: ${percentage}%`);
                        }
                    }
                }

                console.log(`[QuotaManager] Successfully got ${Object.keys(result).length} models from ${fileName}`);
                return result;
            } else {
                console.warn(`[QuotaManager] No models data in response for ${fileName}`);
            }
        } catch (error) {
            console.error(`[QuotaManager] Error fetching Antigravity models for ${fileName}:`, error);
        }
        return null;
    }

    private async fetchAntigravityQuota(
        serverUrl: string,
        managementKey: string,
        fileName: string,
        authIndex: string
    ): Promise<{ name: string; percentage: number } | null> {
        try {
            console.log(`[QuotaManager] Fetching Antigravity quota for ${fileName}...`);

            const response = await axios.post(
                `${serverUrl}/v0/management/api-call`,
                {
                    authIndex: authIndex,
                    method: 'POST',
                    url: 'https://daily-cloudcode-pa.googleapis.com/v1internal:fetchAvailableModels',
                    header: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer $TOKEN$',
                        'User-Agent': 'antigravity/1.11.5 windows/amd64'
                    },
                    data: '{}'
                },
                {
                    headers: { 'Authorization': `Bearer ${managementKey}` },
                    timeout: 8000
                }
            );

            console.log(`[QuotaManager] Antigravity API response for ${fileName}:`, response.data);

            const body = typeof response.data.body === 'string'
                ? JSON.parse(response.data.body)
                : response.data.body;

            console.log(`[QuotaManager] Parsed body for ${fileName}:`, body);

            const models = body?.models;
            console.log(`[QuotaManager] Models data for ${fileName}:`, models);

            if (models && Object.keys(models).length > 0) {
                // 获取第一个可用模型的配额信息
                const firstModelKey = Object.keys(models)[0];
                const quotaInfo = models[firstModelKey]?.quotaInfo || models[firstModelKey]?.quota_info;
                if (quotaInfo) {
                    const remainingFraction = quotaInfo.remainingFraction || quotaInfo.remaining_fraction || 0;
                    const percentage = Math.round(remainingFraction * 100);
                    console.log(`[QuotaManager] Antigravity quota for ${fileName}: ${percentage}%`);
                    return { name: fileName.split('.')[0], percentage };
                } else {
                    console.warn(`[QuotaManager] No quotaInfo found for model ${firstModelKey}`);
                }
            } else {
                console.warn(`[QuotaManager] No models data found in response for ${fileName}. Body:`, body);
            }
        } catch (error) {
            console.error(`[QuotaManager] Error fetching Antigravity quota for ${fileName}:`, error);
            if (axios.isAxiosError(error)) {
                console.error(`[QuotaManager] Axios error details:`, {
                    status: error.response?.status,
                    data: error.response?.data,
                    message: error.message
                });
            }
        }
        return null;
    }

    private async fetchCodexQuota(
        serverUrl: string,
        managementKey: string,
        fileName: string,
        authIndex: string
    ): Promise<{ name: string; percentage: number } | null> {
        try {
            const response = await axios.post(
                `${serverUrl}/v0/management/api-call`,
                {
                    authIndex: authIndex,
                    method: 'GET',
                    url: 'https://chatgpt.com/backend-api/wham/usage',
                    header: {},
                    data: ''
                },
                {
                    headers: { 'Authorization': `Bearer ${managementKey}` },
                    timeout: 8000
                }
            );

            const body = typeof response.data.body === 'string'
                ? JSON.parse(response.data.body)
                : response.data.body;
            if (body && body.rate_limits) {
                const limits = body.rate_limits;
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
        fileName: string,
        authIndex: string
    ): Promise<{ name: string; percentage: number } | null> {
        try {
            const response = await axios.post(
                `${serverUrl}/v0/management/api-call`,
                {
                    authIndex: authIndex,
                    method: 'POST',
                    url: 'https://cloudcode-pa.googleapis.com/v1internal:retrieveUserQuota',
                    header: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer $TOKEN$'
                    },
                    data: '{}'
                },
                {
                    headers: { 'Authorization': `Bearer ${managementKey}` },
                    timeout: 8000
                }
            );

            const body = typeof response.data.body === 'string'
                ? JSON.parse(response.data.body)
                : response.data.body;
            const quota = body?.quota_info;
            if (quota) {
                const percentage = Math.round((quota.remaining_fraction || 0) * 100);
                return { name: fileName.split('.')[0], percentage };
            }
        } catch (error) {
            console.error(`Error fetching Gemini quota for ${fileName}:`, error);
        }
        return null;
    }

    public dispose(): void {
        this.quotaUpdateEmitter.dispose();
    }
}
