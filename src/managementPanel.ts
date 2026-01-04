import * as vscode from 'vscode';

export class ManagementPanel {
    private panel: vscode.WebviewPanel | undefined;
    private context: vscode.ExtensionContext;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    public show() {
        const config = vscode.workspace.getConfiguration('cliproxy');
        const serverUrl = config.get<string>('serverUrl', 'http://localhost:8317');

        if (this.panel) {
            this.panel.reveal(vscode.ViewColumn.One);
        } else {
            this.panel = vscode.window.createWebviewPanel(
                'cliproxyManagement',
                'CLI Proxy Management',
                vscode.ViewColumn.One,
                {
                    enableScripts: true,
                    retainContextWhenHidden: true,
                    localResourceRoots: []
                }
            );

            this.panel.webview.html = this.getWebviewContent(serverUrl);

            this.panel.onDidDispose(
                () => {
                    this.panel = undefined;
                },
                null,
                this.context.subscriptions
            );

            // Handle messages from the webview
            this.panel.webview.onDidReceiveMessage(
                message => {
                    switch (message.type) {
                        case 'error':
                            vscode.window.showErrorMessage(message.text);
                            break;
                        case 'info':
                            vscode.window.showInformationMessage(message.text);
                            break;
                    }
                },
                null,
                this.context.subscriptions
            );
        }
    }

    private getWebviewContent(serverUrl: string): string {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CLI Proxy Management</title>
    <style>
        body, html {
            margin: 0;
            padding: 0;
            height: 100%;
            overflow: hidden;
        }
        #management-frame {
            width: 100%;
            height: 100%;
            border: none;
        }
        .loading {
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100%;
            font-family: var(--vscode-font-family);
            color: var(--vscode-foreground);
        }
        .error {
            padding: 20px;
            font-family: var(--vscode-font-family);
            color: var(--vscode-errorForeground);
        }
    </style>
</head>
<body>
    <div class="loading" id="loading">Loading CLI Proxy Management...</div>
    <iframe
        id="management-frame"
        src="${serverUrl}/management.html"
        style="display: none;"
    ></iframe>

    <script>
        const vscode = acquireVsCodeApi();
        const iframe = document.getElementById('management-frame');
        const loading = document.getElementById('loading');

        iframe.onload = function() {
            loading.style.display = 'none';
            iframe.style.display = 'block';
        };

        iframe.onerror = function() {
            loading.innerHTML = '<div class="error">Failed to load management interface. Please check if CLI Proxy server is running at ${serverUrl}</div>';
        };

        // Check if iframe loaded successfully after timeout
        setTimeout(() => {
            if (iframe.style.display === 'none') {
                loading.innerHTML = '<div class="error">Failed to connect to CLI Proxy server at ${serverUrl}<br><br>Please ensure:<br>1. Server is running<br>2. URL is correct in settings<br>3. Management key is configured</div>';
            }
        }, 5000);
    </script>
</body>
</html>`;
    }

    public dispose() {
        if (this.panel) {
            this.panel.dispose();
        }
    }
}
