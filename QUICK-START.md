# 🎉 AI Commit 功能已成功修复并可使用！

## ✅ 问题已解决

1. ✅ 安装了依赖包 (`openai`, `simple-git`)
2. ✅ 修复了 TypeScript 配置（排除 Refer2example 目录）
3. ✅ 修复了类型错误
4. ✅ 编译成功

## 🚀 现在可以开始使用了！

### 快速测试步骤：

#### 1. 启动调试 / Start Debugging
按 **F5** 启动扩展调试

#### 2. 配置 API Key
在调试窗口中：
1. 打开命令面板：`Ctrl+Shift+P`
2. 输入 `CLI Proxy: Configure AI Commit`
3. 配置 `cliproxy.aiCommit.apiKey` 为你的 OpenAI API Key

#### 3. 测试 AI Commit
1. 在调试窗口中打开一个 Git 仓库
2. 修改一些文件并暂存（Stage）
3. 点击 Git 面板标题栏的 AI Commit 按钮 (或使用命令 `CLI Proxy: AI Commit`)
4. 等待 AI 生成 commit 消息！

## 📋 配置示例

最小配置（仅需要 API Key）：
```json
{
  "cliproxy.aiCommit.apiKey": "sk-xxxxxxxxxxxxxxxx"
}
```

完整配置示例：
```json
{
  "cliproxy.aiCommit.apiKey": "sk-xxxxxxxxxxxxxxxx",
  "cliproxy.aiCommit.model": "gpt-4o",
  "cliproxy.aiCommit.language": "Simplified Chinese",
  "cliproxy.aiCommit.temperature": 0.7,
  "cliproxy.aiCommit.baseUrl": "",  // 可选：自定义 API URL
  "cliproxy.aiCommit.promptFile": ""  // 可选：自定义 prompt 文件路径
}
```

## 🎯 使用技巧

### 提供上下文
在 Git commit 输入框中先输入一些说明文字，AI 会结合你的说明和代码变更生成更准确的消息。

例如：
```
修复了用户登录时的性能问题
```

然后点击 AI Commit，AI 会生成类似：
```
⚡️ perf(auth): 优化用户登录性能

- 添加用户认证缓存机制减少数据库查询
- 优化登录流程减少不必要的 API 调用
```

### 自定义 Prompt
默认 prompt 文件会在首次使用时自动创建在：
`.vscode/ai-commit-prompt.md`

你可以编辑这个文件来自定义 commit 消息的生成规则。

## 🐛 故障排除

### 如果遇到 "API Key is required" 错误
1. 确保已配置 `cliproxy.aiCommit.apiKey`
2. 重启 VSCode 或重新加载窗口

### 如果遇到 "No changes staged" 错误
确保在 Git 面板中已暂存（Stage）了你的更改

### 如果遇到网络错误
1. 检查网络连接
2. 如果在中国大陆，可能需要配置 `cliproxy.aiCommit.baseUrl` 为代理服务器

## 📚 更多信息

详细文档请查看：[AI-COMMIT-README.md](AI-COMMIT-README.md)

---

现在你可以愉快地使用 AI Commit 功能了！🎊
