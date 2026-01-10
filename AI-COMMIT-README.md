# AI Commit Feature - Implementation Guide

## 功能概述 / Overview

已成功将 AI Commit 功能集成到您的 CLI Proxy Manager 插件中。该功能使用 OpenAI API 自动生成符合规范的 Git commit 消息。

The AI Commit feature has been successfully integrated into your CLI Proxy Manager extension. It uses OpenAI API to automatically generate conventional commit messages.

## 主要功能 / Key Features

### 1. 配置管理 / Configuration Management
- ✅ API Key 配置 / API Key configuration
- ✅ 自定义 OpenAI Base URL（可选）/ Custom OpenAI Base URL (optional)
- ✅ 模型选择 / Model selection
- ✅ 自定义 Prompt 文件路径 / Custom prompt file path
- ✅ Commit 消息语言选择 / Commit message language selection
- ✅ Temperature 参数配置 / Temperature parameter configuration

### 2. 自动 Prompt 文件创建 / Auto Prompt File Creation
- 如果未配置或文件不存在，会自动创建默认 prompt 文件
- 默认位置：`.vscode/ai-commit-prompt.md`
- 支持自定义 prompt 模板

If not configured or file doesn't exist, a default prompt file will be automatically created
Default location: `.vscode/ai-commit-prompt.md`
Supports custom prompt templates

### 3. 国际化支持 / i18n Support
- ✅ 中文 / Chinese (简体中文)
- ✅ 英文 / English

## 使用方法 / How to Use

### 步骤 1: 安装依赖 / Step 1: Install Dependencies

```bash
npm install
```

新增的依赖包 / New dependencies:
- `openai`: OpenAI API 客户端
- `simple-git`: Git 操作库

### 步骤 2: 配置 API Key / Step 2: Configure API Key

1. 打开 VSCode 设置 / Open VSCode Settings
2. 搜索 "cliproxy.aiCommit" / Search for "cliproxy.aiCommit"
3. 配置以下项 / Configure the following:
   - **API Key** (必需 / Required): 您的 OpenAI API Key
   - **Model** (可选 / Optional): 默认 `gpt-4o`
   - **Base URL** (可选 / Optional): 自定义 API 基础 URL
   - **Prompt File** (可选 / Optional): 自定义 prompt 文件路径
   - **Language** (可选 / Optional): Commit 消息语言
   - **Temperature** (可选 / Optional): 0-2 之间，默认 0.7

### 步骤 3: 使用 AI Commit / Step 3: Use AI Commit

#### 方法 1: 通过 Git 面板 / Method 1: Via Git Panel
1. 在 Git 面板中暂存您的更改 / Stage your changes in Git panel
2. 点击 Git 面板标题栏的 AI Commit 图标 / Click the AI Commit icon in Git panel title bar
3. 等待生成 commit 消息 / Wait for commit message generation

#### 方法 2: 通过命令面板 / Method 2: Via Command Palette
1. 按 `Ctrl+Shift+P` (Windows/Linux) 或 `Cmd+Shift+P` (Mac)
2. 输入 "CLI Proxy: AI Commit"
3. 回车执行 / Press Enter

#### 方法 3: 提供额外上下文 / Method 3: Provide Additional Context
1. 在 Git commit 输入框中输入一些上下文信息
2. 点击 AI Commit 按钮
3. AI 会根据您的上下文和代码变更生成更准确的 commit 消息

## 配置项说明 / Configuration Details

### `cliproxy.aiCommit.apiKey`
- 类型 / Type: `string`
- 必需 / Required: ✅
- 说明 / Description: OpenAI API Key

### `cliproxy.aiCommit.baseUrl`
- 类型 / Type: `string`
- 必需 / Required: ❌
- 默认值 / Default: `""`
- 说明 / Description: 自定义 API 基础 URL，留空使用官方 API

### `cliproxy.aiCommit.model`
- 类型 / Type: `string`
- 必需 / Required: ❌
- 默认值 / Default: `"gpt-4o"`
- 说明 / Description: OpenAI 模型名称

### `cliproxy.aiCommit.promptFile`
- 类型 / Type: `string`
- 必需 / Required: ❌
- 默认值 / Default: `""`
- 说明 / Description: 自定义 prompt 模板文件路径，留空使用默认

### `cliproxy.aiCommit.language`
- 类型 / Type: `string`
- 必需 / Required: ❌
- 默认值 / Default: `"Simplified Chinese"`
- 选项 / Options: `"Simplified Chinese"`, `"English"`
- 说明 / Description: Commit 消息生成语言

### `cliproxy.aiCommit.temperature`
- 类型 / Type: `number`
- 必需 / Required: ❌
- 默认值 / Default: `0.7`
- 范围 / Range: `0.0 - 2.0`
- 说明 / Description: 控制生成的随机性，值越低越确定

## Prompt 模板自定义 / Custom Prompt Template

默认 prompt 模板会在首次使用时自动创建在 `.vscode/ai-commit-prompt.md`。

您可以：
1. 直接编辑该文件来自定义 prompt
2. 或创建自己的 prompt 文件，并在设置中指定路径

The default prompt template will be automatically created at `.vscode/ai-commit-prompt.md` on first use.

You can:
1. Edit this file directly to customize the prompt
2. Or create your own prompt file and specify the path in settings

### Prompt 占位符 / Prompt Placeholders

- `{{LANGUAGE}}`: 会被替换为配置的语言 / Will be replaced with configured language

## 文件结构 / File Structure

```
src/ai-commit/
├── config.ts           # 配置管理 / Configuration manager
├── git-utils.ts        # Git 工具函数 / Git utility functions
├── openai-client.ts    # OpenAI API 客户端 / OpenAI API client
├── prompts.ts          # Prompt 管理 / Prompt management
└── index.ts            # 主入口 / Main entry point
```

## 故障排除 / Troubleshooting

### 问题: "API Key is required"
**解决方案**: 请在设置中配置 `cliproxy.aiCommit.apiKey`

### 问题: "No changes staged for commit"
**解决方案**: 请先在 Git 面板中暂存您的更改

### 问题: "Invalid API key or unauthorized access"
**解决方案**:
1. 检查 API Key 是否正确
2. 确认 API Key 有足够的额度
3. 如使用自定义 Base URL，确认 URL 正确

### 问题: "Rate limit exceeded"
**解决方案**: 等待一段时间后重试，或升级您的 OpenAI 账户

## 下一步开发建议 / Next Steps

1. ✅ 添加 Gemini API 支持（参考示例代码）
2. ✅ 添加更多语言支持
3. ✅ 支持多种 commit 规范（Conventional Commits, Gitmoji 等）
4. ✅ 添加 commit 历史学习功能

## 参考 / References

- [OpenAI API Documentation](https://platform.openai.com/docs/api-reference)
- [Conventional Commits](https://www.conventionalcommits.org/)
- [Gitmoji](https://gitmoji.dev/)
