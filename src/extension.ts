import * as vscode from 'vscode';
import { ManagementPanel } from './managementPanel';
import { QuotaStatusBar } from './quotaStatusBar';

let managementPanel: ManagementPanel | undefined;
let quotaStatusBar: QuotaStatusBar | undefined;

export function activate(context: vscode.ExtensionContext) {
    console.log('CLI Proxy Manager extension is now active');

    // Initialize status bar
    quotaStatusBar = new QuotaStatusBar(context);

    // Register command to open management panel
    const openManagementCommand = vscode.commands.registerCommand(
        'cliproxy.openManagement',
        () => {
            if (!managementPanel) {
                managementPanel = new ManagementPanel(context);
            }
            managementPanel.show();
        }
    );

    // Register command to refresh quota
    const refreshQuotaCommand = vscode.commands.registerCommand(
        'cliproxy.refreshQuota',
        async () => {
            await quotaStatusBar?.refresh();
            vscode.window.showInformationMessage('CLI Proxy quota refreshed');
        }
    );

    // Register command to open settings
    const openSettingsCommand = vscode.commands.registerCommand(
        'cliproxy.openSettings',
        () => {
            vscode.commands.executeCommand(
                'workbench.action.openSettings',
                'cliproxy'
            );
        }
    );

    context.subscriptions.push(
        openManagementCommand,
        refreshQuotaCommand,
        openSettingsCommand
    );

    // Start auto-refresh
    quotaStatusBar.startAutoRefresh();
}

export function deactivate() {
    quotaStatusBar?.dispose();
    managementPanel?.dispose();
}
