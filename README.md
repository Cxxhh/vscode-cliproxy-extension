# CLI Proxy Manager - VSCode Extension

VSCode 扩展，用于管理 CLI Proxy API，提供嵌入式管理界面和实时配额显示。

## 功能特性

### 🌐 嵌入式管理界面
- 在 VSCode 中直接打开 CLI Proxy 管理面板
- 完整的 WebUI 功能，无需切换浏览器
- 支持所有管理操作：配置文件、认证文件、配额查看等

### 📊 实时配额显示
- 在状态栏显示实时配额信息
- 支持三种配额类型：
  - **Antigravity (Claude)** - Google API 配额
  - **Codex (GPT)** - OpenAI API 配额
  - **Gemini CLI** - Google Gemini 配额
- 鼠标悬停查看详细配额信息
- 自动刷新（可配置间隔）

### ⚙️ 灵活配置
- 自定义服务器地址
- 配置管理 API 密钥
- 调整配额刷新间隔
- 控制状态栏显示开关

## 安装

### 从源码安装

1. 克隆或下载此扩展代码
2. 进入扩展目录：
```bash
cd vscode-cliproxy-extension
```

3. 安装依赖：
```bash
npm install
```

4. 编译扩展：
```bash
npm run compile
```

5. 在 VSCode 中按 `F5` 启动调试，或打包安装：
```bash
npm install -g @vscode/vsce
vsce package
code --install-extension cliproxy-manager-0.1.0.vsix
```

## 使用方法

### 1. 配置扩展

首次使用需要配置服务器信息：

1. 打开 VSCode 设置（`Ctrl+,` 或 `Cmd+,`）
2. 搜索 "CLI Proxy"
3. 配置以下选项：
   - **Server URL**: CLI Proxy 服务器地址（默认：`http://localhost:8317`）
   - **Management Key**: 管理 API 密钥（必填）
   - **Refresh Interval**: 配额刷新间隔（秒，默认：60）
   - **Show Status Bar**: 是否显示状态栏（默认：开启）

或直接编辑 `settings.json`：
```json
{
  "cliproxy.serverUrl": "http://localhost:8317",
  "cliproxy.managementKey": "your-management-key-here",
  "cliproxy.refreshInterval": 60,
  "cliproxy.showStatusBar": true
}
```

### 2. 打开管理面板

使用以下任一方式打开管理面板：

- **命令面板**：`Ctrl+Shift+P` / `Cmd+Shift+P` → 输入 "CLI Proxy: Open Management Panel"
- **状态栏**：点击右下角的配额状态栏项
- **命令**：执行 `cliproxy.openManagement`

### 3. 查看配额信息

配额信息会自动显示在 VSCode 右下角状态栏：

- **显示格式**：`☁ Claude: 85% | GPT: 92% | Gemini: 100%`
- **鼠标悬停**：查看每个认证文件的详细配额
- **手动刷新**：命令面板 → "CLI Proxy: Refresh Quota"

### 4. 管理认证文件

在管理面板中可以：
- 查看所有认证文件
- 上传新的认证文件
- 删除不需要的文件
- 查看详细配额信息

## 可用命令

| 命令 | 描述 |
|------|------|
| `CLI Proxy: Open Management Panel` | 打开管理面板 |
| `CLI Proxy: Refresh Quota` | 手动刷新配额 |
| `CLI Proxy: Open Settings` | 打开扩展设置 |

## 配置选项

| 选项 | 类型 | 默认值 | 描述 |
|------|------|--------|------|
| `cliproxy.serverUrl` | string | `http://localhost:8317` | CLI Proxy 服务器地址 |
| `cliproxy.managementKey` | string | `""` | 管理 API 密钥 |
| `cliproxy.refreshInterval` | number | `60` | 配额刷新间隔（秒） |
| `cliproxy.showStatusBar` | boolean | `true` | 是否显示状态栏 |

## 故障排除

### 管理面板无法加载

1. 确认 CLI Proxy 服务器正在运行
2. 检查 `cliproxy.serverUrl` 配置是否正确
3. 验证服务器地址可访问（在浏览器中打开）

### 配额信息不显示

1. 确认已配置 `cliproxy.managementKey`
2. 检查管理密钥是否正确
3. 查看 VSCode 开发者控制台（`Help` → `Toggle Developer Tools`）的错误信息
4. 尝试手动刷新配额

### 状态栏显示错误

- **"No API Key"**: 需要在设置中配置管理密钥
- **"Error"**: 无法连接到服务器或 API 调用失败，检查网络和配置

## 开发

### 项目结构

```
vscode-cliproxy-extension/
├── src/
│   ├── extension.ts          # 扩展主入口
│   ├── managementPanel.ts    # WebView 管理面板
│   └── quotaStatusBar.ts     # 状态栏配额显示
├── package.json              # 扩展清单
├── tsconfig.json             # TypeScript 配置
└── README.md                 # 文档
```

### 编译和调试

```bash
# 安装依赖
npm install

# 编译
npm run compile

# 监听模式（自动重新编译）
npm run watch

# 在 VSCode 中按 F5 启动调试
```

### 打包发布

```bash
# 安装打包工具
npm install -g @vscode/vsce

# 打包
vsce package

# 生成 cliproxy-manager-0.1.0.vsix
```

## 技术栈

- **TypeScript** - 类型安全的开发
- **VSCode Extension API** - WebView、StatusBar 等
- **Axios** - HTTP 请求
- **CLI Proxy Management API** - 配额和认证管理

## 许可证

与 CLI Proxy 主项目保持一致

## 贡献

欢迎提交 Issue 和 Pull Request！

## 相关链接

- [CLI Proxy 主项目](../README.md)
- [配额查询脚本](../get_quota.py)
- [VSCode Extension API](https://code.visualstudio.com/api)
