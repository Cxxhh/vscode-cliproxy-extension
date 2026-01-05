import * as vscode from 'vscode';
import { CliProxyConfig } from './types';

export class ConfigManager {
    private configChangeEmitter: vscode.EventEmitter<CliProxyConfig>;
    public readonly onConfigChange: vscode.Event<CliProxyConfig>;

    constructor(private context: vscode.ExtensionContext) {
        this.configChangeEmitter = new vscode.EventEmitter<CliProxyConfig>();
        this.onConfigChange = this.configChangeEmitter.event;

        this.watchConfigChanges();
    }

    public getConfig(): CliProxyConfig {
        const config = vscode.workspace.getConfiguration('cliproxy');
        return {
            serverUrl: config.get<string>('serverUrl', 'http://localhost:8317'),
            managementKey: config.get<string>('managementKey', ''),
            refreshInterval: config.get<number>('refreshInterval', 60),
            showStatusBar: config.get<boolean>('showStatusBar', true)
        };
    }

    public async updateConfig(key: keyof CliProxyConfig, value: any): Promise<void> {
        const config = vscode.workspace.getConfiguration('cliproxy');
        await config.update(key, value, vscode.ConfigurationTarget.Global);

        this.configChangeEmitter.fire(this.getConfig());
    }

    public async updateMultiple(updates: Partial<CliProxyConfig>): Promise<void> {
        const config = vscode.workspace.getConfiguration('cliproxy');

        for (const [key, value] of Object.entries(updates)) {
            await config.update(key, value, vscode.ConfigurationTarget.Global);
        }

        this.configChangeEmitter.fire(this.getConfig());
    }

    public validateConfig(config: CliProxyConfig): { valid: boolean; errors: string[] } {
        const errors: string[] = [];

        if (!config.serverUrl || config.serverUrl.trim() === '') {
            errors.push('Server URL is required');
        } else if (!config.serverUrl.startsWith('http://') && !config.serverUrl.startsWith('https://')) {
            errors.push('Server URL must start with http:// or https://');
        }

        if (!config.managementKey || config.managementKey.trim() === '') {
            errors.push('Management Key is required');
        }

        if (config.refreshInterval <= 0) {
            errors.push('Refresh interval must be greater than 0');
        }

        return {
            valid: errors.length === 0,
            errors
        };
    }

    private watchConfigChanges(): void {
        vscode.workspace.onDidChangeConfiguration(e => {
            if (e.affectsConfiguration('cliproxy')) {
                const newConfig = this.getConfig();
                this.configChangeEmitter.fire(newConfig);
            }
        });
    }

    public dispose(): void {
        this.configChangeEmitter.dispose();
    }
}
