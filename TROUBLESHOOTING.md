# 故障排查指南 - CLI Proxy Extension

## 问题：状态栏显示 "No quota data available"

如果你已经配置并连接到服务器，但状态栏仍然显示 "No quota data available"，请按照以下步骤排查：

### 1️⃣ 检查配置是否正确

打开 VSCode 设置（`Ctrl/Cmd + ,`），搜索 "cliproxy"，确认：

- ✅ **Server URL** 是否正确（默认：`http://localhost:8317`）
- ✅ **Management Key** 是否已配置且正确

### 2️⃣ 查看开发者控制台日志

1. 打开 VSCode 开发者工具：
   - **Windows/Linux**: `Ctrl + Shift + I` 或 `Help > Toggle Developer Tools`
   - **macOS**: `Cmd + Option + I` 或 `Help > Toggle Developer Tools`

2. 切换到 **Console** 标签

3. 在控制台中查找 `[QuotaManager]` 开头的日志，检查：

#### 🔍 情况 A：看到 "No managementKey configured"
```
[QuotaManager] No managementKey configured
```

**解决方法**：
- 运行命令 `CLI Proxy: Show Setup Wizard` 重新配置
- 或在设置中手动输入 Management Key

---

#### 🔍 情况 B：连接失败（ECONNREFUSED）
```
[QuotaManager] Error fetching auth files: Error: connect ECONNREFUSED 127.0.0.1:8317
```

**原因**：CLI Proxy 服务器未启动

**解决方法**：
1. 确保 CLI Proxy API 服务器正在运行
2. 检查服务器是否监听在正确的端口
3. 如果服务器在远程，确保 Server URL 配置正确

---

#### 🔍 情况 C：认证失败（401 Unauthorized）
```
[QuotaManager] Axios error details: { status: 401, statusText: 'Unauthorized' }
```

**原因**：Management Key 不正确

**解决方法**：
1. 检查 CLI Proxy 服务器配置文件中的 `management-key`
2. 重新配置插件的 Management Key：
   ```
   运行命令：CLI Proxy: Show Setup Wizard
   ```

---

#### 🔍 情况 D：Auth Files 为空
```
[QuotaManager] Received auth files: 0 []
[QuotaManager] Total quotas collected: 0
```

**原因**：服务器上没有上传任何认证文件

**解决方法**：
1. 打开 CLI Proxy WebUI（默认：`http://localhost:8317`）
2. 进入 "Auth Files" 页面
3. 上传至少一个认证文件（Antigravity、Codex 或 Gemini CLI）
4. 刷新插件配额：运行命令 `CLI Proxy: Refresh Quota`

---

#### 🔍 情况 E：Auth Files 缺少 `auth_index`
```
[QuotaManager] Skipping file xxx.json: missing authIndex
```

**原因**：API 返回的认证文件缺少 `auth_index` 字段

**解决方法**：
1. 检查 CLI Proxy 服务器版本是否最新
2. 重新上传认证文件
3. 检查服务器日志是否有错误

---

#### 🔍 情况 F：配额查询失败
```
[QuotaManager] Error fetching Antigravity quota for xxx.json: ...
[QuotaManager] Failed to get quota for xxx.json
```

**可能原因**：
- 认证文件中的凭证已过期或无效
- 外部 API 服务不可达
- 网络问题

**解决方法**：
1. 检查认证文件的有效性
2. 尝试在 CLI Proxy WebUI 中手动测试该认证文件
3. 检查网络连接和代理设置

---

#### 🔍 情况 G：类型识别错误
```
[QuotaManager] Unknown file type: xxx for file yyy.json
```

**原因**：认证文件类型不被支持或识别错误

**解决方法**：
- 当前支持的类型：`antigravity`、`codex`、`gemini`/`gemini-cli`
- 检查文件类型是否正确
- 如果是新类型，请等待插件更新

---

### 3️⃣ 检查连接状态

在 VSCode 侧边栏打开 "CLI Proxy" 视图：

1. 查看 **Connection** 部分的状态
2. 如果显示 "Disconnected" 或 "Error"，点击 **Connect** 按钮
3. 查看弹出的错误消息

### 4️⃣ 手动刷新配额

尝试手动刷新配额：

1. 按 `F1` 或 `Ctrl/Cmd + Shift + P` 打开命令面板
2. 运行命令：`CLI Proxy: Refresh Quota`
3. 观察是否有错误提示

### 5️⃣ 重新配置

如果以上方法都无效，尝试重新配置：

1. 运行命令：`CLI Proxy: Show Setup Wizard`
2. 重新输入 Server URL 和 Management Key
3. 等待自动刷新配额

---

## 常见错误码及解决方法

| 错误码 | 说明 | 解决方法 |
|--------|------|----------|
| `ECONNREFUSED` | 连接被拒绝 | 检查服务器是否运行 |
| `401` | 认证失败 | 检查 Management Key |
| `404` | 端点不存在 | 检查 Server URL 和服务器版本 |
| `ETIMEDOUT` | 请求超时 | 检查网络连接和服务器性能 |
| `500` | 服务器内部错误 | 查看服务器日志 |

---

## 调试技巧

### 启用详细日志

插件现已内置详细的调试日志，所有日志都会输出到开发者控制台，前缀为：

- `[QuotaManager]` - 配额管理相关
- `[QuotaStatusBar]` - 状态栏相关
- `[ConfigManager]` - 配置管理相关

### 测试 API 连接

你可以使用 `curl` 或 Postman 测试 API 是否正常：

```bash
# 测试认证文件接口
curl -H "Authorization: Bearer YOUR_MANAGEMENT_KEY" \
     http://localhost:8317/v0/management/auth-files

# 应该返回类似：
# {"files": [{"name": "xxx.json", "type": "antigravity", "auth_index": "1", ...}]}
```

### 检查服务器日志

查看 CLI Proxy 服务器的日志输出，寻找：
- 请求是否到达服务器
- 认证是否成功
- 是否有内部错误

---

## 仍然无法解决？

如果按照以上步骤仍然无法解决问题，请：

1. **收集日志信息**：
   - 复制开发者控制台中的所有 `[QuotaManager]` 日志
   - 复制 CLI Proxy 服务器的日志

2. **提供配置信息**（隐藏敏感信息）：
   - Server URL
   - 认证文件数量和类型
   - 服务器版本

3. **提交 Issue**：
   - 前往项目 GitHub 页面提交 Issue
   - 附上收集的日志和配置信息

---

## 快速参考

### 常用命令

| 命令 | 说明 |
|------|------|
| `CLI Proxy: Show Setup Wizard` | 配置向导 |
| `CLI Proxy: Refresh Quota` | 刷新配额 |
| `CLI Proxy: Open Settings` | 打开设置 |
| `CLI Proxy: Open Management Panel` | 打开管理面板 |
| `Toggle Developer Tools` | 打开开发者工具 |

### 配置项

| 配置项 | 默认值 | 说明 |
|--------|--------|------|
| `cliproxy.serverUrl` | `http://localhost:8317` | CLI Proxy 服务器地址 |
| `cliproxy.managementKey` | `""` | 管理密钥 |
| `cliproxy.refreshInterval` | `60` | 自动刷新间隔（秒） |
| `cliproxy.showStatusBar` | `true` | 是否显示状态栏 |
