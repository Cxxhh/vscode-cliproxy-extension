import * as vscode from 'vscode';

export class ModelFilter {
    private enabledModels: Set<string>;
    private filterChangeEmitter: vscode.EventEmitter<Set<string>>;
    public readonly onFilterChange: vscode.Event<Set<string>>;

    constructor(private context: vscode.ExtensionContext) {
        this.enabledModels = new Set<string>();
        this.filterChangeEmitter = new vscode.EventEmitter<Set<string>>();
        this.onFilterChange = this.filterChangeEmitter.event;

        this.loadFilter();
    }

    private loadFilter(): void {
        const saved = this.context.globalState.get<string[]>('cliproxy.enabledModels', []);
        this.enabledModels = new Set(saved);
    }

    private saveFilter(): void {
        const models = Array.from(this.enabledModels);
        this.context.globalState.update('cliproxy.enabledModels', models);
        this.filterChangeEmitter.fire(this.enabledModels);
    }

    public enableModel(fileName: string): void {
        this.enabledModels.add(fileName);
        this.saveFilter();
    }

    public disableModel(fileName: string): void {
        this.enabledModels.delete(fileName);
        this.saveFilter();
    }

    public toggleModel(fileName: string): void {
        if (this.enabledModels.has(fileName)) {
            this.disableModel(fileName);
        } else {
            this.enableModel(fileName);
        }
    }

    public isModelEnabled(fileName: string): boolean {
        return this.enabledModels.has(fileName);
    }

    public getEnabledModels(): string[] {
        return Array.from(this.enabledModels);
    }

    public setEnabledModels(models: string[]): void {
        this.enabledModels = new Set(models);
        this.saveFilter();
    }

    public dispose(): void {
        this.filterChangeEmitter.dispose();
    }
}
