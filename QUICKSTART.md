# CLI Proxy Manager - 快速开始

## 5 分钟快速上手

### 步骤 1: 安装依赖

```bash
cd vscode-cliproxy-extension
npm install
```

### 步骤 2: 编译扩展

```bash
npm run compile
```

### 步骤 3: 启动调试

在 VSCode 中：
1. 打开 `vscode-cliproxy-extension` 文件夹
2. 按 `F5` 启动扩展开发主机
3. 在新窗口中配置扩展

### 步骤 4: 配置扩展

在新打开的 VSCode 窗口中：

1. 按 `Ctrl+Shift+P` (Windows/Linux) 或 `Cmd+Shift+P` (Mac)
2. 输入 "Preferences: Open Settings (JSON)"
3. 添加以下配置：

```json
{
  "cliproxy.serverUrl": "http://localhost:8317",
  "cliproxy.managementKey": "你的管理密钥"
}
```

### 步骤 5: 使用扩展

#### 查看配额
- 查看右下角状态栏，自动显示配额信息
- 格式：`☁ Claude: 85% | GPT: 92% | Gemini: 100%`

#### 打开管理面板
- 点击状态栏配额信息，或
- 按 `Ctrl+Shift+P`，输入 "CLI Proxy: Open Management Panel"

#### 刷新配额
- 按 `Ctrl+Shift+P`，输入 "CLI Proxy: Refresh Quota"

## 打包安装（生产环境）

如果要在正式环境使用：

```bash
# 安装打包工具
npm install -g @vscode/vsce

# 打包扩展
vsce package

# 安装扩展
code --install-extension cliproxy-manager-0.1.0.vsix
```

## 常见问题

### Q: 状态栏显示 "No API Key"
A: 在设置中配置 `cliproxy.managementKey`

### Q: 管理面板加载失败
A: 确保 CLI Proxy 服务器正在运行，并且 URL 配置正确

### Q: 配额信息不更新
A: 手动执行 "CLI Proxy: Refresh Quota" 命令，或检查网络连接

## 下一步

- 阅读完整 [README.md](README.md)
- 查看 CLI Proxy [主项目文档](../README.md)
- 自定义刷新间隔和其他选项
