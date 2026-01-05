# 插件改动说明

## 🎯 主要变更

### 1. **按模型聚合配额显示**（而非按文件）

之前的实现：
- ❌ 每个认证文件显示一个配额
- ❌ 4个文件 = 4个配额项

现在的实现：
- ✅ 按模型ID聚合配额
- ✅ 多个文件共享同一模型的配额会被聚合为一个显示项
- ✅ 例如：Gemini 1.5 Pro、Gemini 1.5 Flash、Claude 3.5 Sonnet 等

---

## 📝 文件改动列表

### 1. [src/types.ts](src/types.ts)
**新增接口**：
```typescript
export interface ModelQuota {
    modelId: string;          // 模型 ID
    displayName: string;      // 显示名称
    percentage: number;       // 配额百分比
    fileCount: number;        // 关联文件数
    sourceFiles: string[];    // 来源文件列表
    enabled: boolean;         // 是否启用
}
```

---

### 2. [src/quotaManager.ts](src/quotaManager.ts)

#### 新增方法：

1. **`fetchAntigravityQuotaAllModels()`**
   - 返回所有模型的配额（而不是只返回第一个）
   - 返回类型：`Record<string, { percentage: number }>`

2. **`getModelDisplayName(modelId: string)`**
   - 将模型ID转换为友好的显示名称
   - 例如：`gemini-1.5-pro-002` → `Gemini 1.5 Pro`

3. **`getModelQuotas(): ModelQuota[]`**
   - 获取按模型聚合的配额列表

4. **`getEnabledModelQuotas(): ModelQuota[]`**
   - 获取已启用的模型配额列表

#### 修改的方法：

**`refreshQuotas()`**
- 现在收集所有模型的配额数据
- 使用 `Map<modelId, {percentages[], files[]}>` 进行聚合
- 计算每个模型的平均配额（如果多个文件提供同一模型）
- 发送 `modelQuotaUpdateEmitter` 事件

#### 修改的请求参数：
- ✅ `data: '{}'` （空JSON对象字符串）
- ✅ 添加 `User-Agent: 'antigravity/1.11.5 windows/amd64'`
- ❌ 移除 `data: JSON.stringify({ model_id: 'gemini-1.5-pro-002' })`

---

### 3. [src/quotaStatusBar.ts](src/quotaStatusBar.ts)

#### 新增方法：

**`getQuotaEmoji(percentage: number): string`**
- 🟢 >= 80%：绿色（充足）
- 🟡 >= 50%：黄色（一般）
- 🟠 >= 20%：橙色（偏低）
- 🔴 < 20%：红色（不足）

####修改的方法：

**`showModelPicker()`**
- 现在使用 `quotaManager.getModelQuotas()`
- 显示格式：`🟢 Gemini 1.5 Pro  85% (4 files)`
- detail: `Files: file1.json, file2.json...`

**`updateStatusBar()`**
- 现在使用 `quotaManager.getEnabledModelQuotas()`
- 状态栏格式：`🟢 Gemini 1.5 Pro:85% | 🟡 Claude 3.5:65% (Avg:75%)`
- Tooltip 显示：
  - 模型名称 + Emoji + 百分比
  - 文件数量和来源文件列表

---

## 🎨 显示效果

### 状态栏示例：
```
🟢 Gemini 1.5 Pro:92% | 🟢 Claude 3.5 Sonnet:88% | 🟡 Gemini 1.5 Flash:65% (Avg:82%)
```

### Tooltip 示例：
```
CLI Proxy - Model Quotas
Total Average: 🟢 82% (3 models)

Enabled Models:
  🟢 Gemini 1.5 Pro: ██████████ 92%
     Files: 4 (antigravity-justgy52_gmail_com.json, antigravity-letrubg_tranghuyenstore_site.json...)
  🟢 Claude 3.5 Sonnet: ████████░░ 88%
     Files: 4 (...)
  🟡 Gemini 1.5 Flash: ██████░░░░ 65%
     Files: 2 (...)

💡 Click to select which models to display
🔄 Use "Cycle Proxy Type" command to switch proxy type
```

### 模型选择器示例：
```
🟢 Gemini 1.5 Pro             92% (4 files)
   Files: antigravity-justgy52_gmail_com.json, antigravity-letrubg_tranghuyenstore_site.json, ...

🟢 Claude 3.5 Sonnet          88% (4 files)
   Files: ...

🟡 Gemini 1.5 Flash          65% (2 files)
   Files: ...
```

---

## ✅ 已解决的问题

1. ✅ 修复了 API 请求参数错误（使用正确的空 JSON 对象）
2. ✅ 添加了正确的 User-Agent 头部
3. ✅ 修复了 `gemini-cli` 类型识别（支持短横线和下划线）
4. ✅ 添加了详细的调试日志
5. ✅ 改进了错误处理和用户提示
6. ✅ 实现了按模型聚合配额
7. ✅ 添加了 emoji 指示器

---

## 🧪 如何测试

### 步骤 1：重新加载窗口
按 `F1` → `Developer: Reload Window`

### 步骤 2：查看控制台日志
`Ctrl+Shift+I` → Console 标签

应该看到类似的日志：
```
[QuotaManager] Fetching all Antigravity models quota for antigravity-justgy52_gmail_com.json...
[QuotaManager] Model gemini-1.5-pro-002: 92%
[QuotaManager] Model claude-3-5-sonnet: 88%
[QuotaManager] Model gemini-1.5-flash-002: 65%
[QuotaManager] Successfully got 3 models from antigravity-justgy52_gmail_com.json
[QuotaManager] Aggregated model quotas: [...]
```

### 步骤 3：查看状态栏
应该显示带 emoji 的模型配额

### 步骤 4：点击状态栏
应该打开模型选择器，显示所有可用模型及其配额

---

## 📚 相关文档

- [TROUBLESHOOTING.md](TROUBLESHOOTING.md) - 故障排查指南
- [README.md](README.md) - 项目说明

---

## 🔄 向后兼容性

保持了向后兼容：
- `QuotaInfo` 接口仍然存在
- `getQuotas()` 方法仍然可用（但现在基于模型配额生成）
- `onQuotaUpdate` 事件仍然触发

新增的 API：
- `ModelQuota` 接口
- `getModelQuotas()` 方法
- `getEnabledModelQuotas()` 方法
- `onModelQuotaUpdate` 事件
