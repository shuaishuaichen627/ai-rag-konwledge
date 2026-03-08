# Spring AI + ELK MCP 集成完整指南

## 🎯 核心理念

**使用 Spring AI 的 MCP 集成能力，让 AI 自动调用 ELK MCP 工具查询日志，而不是直接调用 Elasticsearch API。**

### 工作流程

```
用户提问 → Spring AI → AI 决定调用 MCP 工具 → ELK MCP 查询 Elasticsearch → 
结果返回 AI → AI 分析结果 → 返回用户
```

### 与传统方式的区别

**传统方式：**
```
用户 → 前端 → 后端 API → Elasticsearch → 返回原始数据 → 前端展示
```

**MCP 方式：**
```
用户 → AI → MCP 工具 → Elasticsearch → AI 分析 → 自然语言回答
```

---

## 🚀 快速开始

### 步骤 1: 启动 ELK 服务

```bash
cd docs/dev-ops
start-elk.bat  # Windows
# 或
./start-elk.sh  # Linux/Mac
```

### 步骤 2: 安装 ELK MCP 服务

```bash
cd mcp-services/elk
npm install
```

### 步骤 3: 启动 Spring Boot 应用

```bash
# 应用会自动生成日志到 data/log/ 目录
# Logstash 会自动收集并发送到 Elasticsearch
```

### 步骤 4: 在前端配置 ELK 连接

1. 打开 http://localhost/index.html
2. 点击右上角的 "ELK" 按钮（灰色圆点）
3. 输入配置：
   - **Elasticsearch URL**: `http://localhost:9200`
   - **用户名**: `elastic` (可选)
   - **密码**: `changeme` (可选)
4. 点击"连接"
5. 看到绿色圆点表示连接成功

### 步骤 5: 开始使用

在对话框中输入日志查询问题，AI 会自动调用 MCP 工具查询并分析：

**示例问题：**
- "查询最近1小时的错误日志"
- "统计今天各级别日志的数量"
- "显示最常见的10个错误"
- "分析最近的错误趋势"

---

## 📁 项目结构

```
ai-rag-knowledge/
├── mcp-services/elk/              # ELK MCP 服务
│   ├── index.js                   # MCP 服务主文件
│   ├── package.json               # 依赖配置
│   └── .env                       # Elasticsearch 配置
│
├── xfg-dev-tech-app/src/main/java/cn/bugstack/xfg/dev/tech/
│   ├── config/
│   │   └── McpConfig.java         # MCP 配置类
│   ├── service/
│   │   ├── McpServiceManager.java # MCP 服务管理器
│   │   └── ElkLogAnalysisService.java # ELK 日志分析服务
│   └── trigger/http/
│       └── ElkMcpController.java  # ELK MCP API 控制器
│
├── docs/dev-ops/
│   ├── docker-compose-elk.yml     # ELK Docker 配置
│   ├── logstash/                  # Logstash 配置
│   └── nginx/html/
│       ├── index.html             # 主界面（含 ELK 配置弹窗）
│       └── js/index.js            # 前端逻辑（含 MCP 集成）
│
└── data/log/                      # 应用日志目录
    ├── log_info.log
    └── log_error.log
```

---

## 🔧 技术实现

### 1. MCP 服务 (Node.js)

**文件：** `mcp-services/elk/index.js`

提供 4 个工具：
- `search_logs` - 搜索日志
- `aggregate_logs` - 聚合分析
- `get_log_context` - 获取上下文
- `list_indices` - 列出索引

### 2. Spring AI 集成

**McpServiceManager.java** - 管理 MCP 客户端生命周期

```java
// 动态启动 MCP 服务
public void startElkMcpServer(String url, String username, String password) {
    McpClient client = StdioMcpClient.builder()
        .command("node")
        .arguments(new String[]{"mcp-services/elk/index.js"})
        .environment("ELASTICSEARCH_URL", url)
        .build();
    client.initialize();
}
```

**ElkLogAnalysisService.java** - 使用 AI + MCP 分析日志

```java
public String analyzeLogsWithAI(String userQuery, String model) {
    McpClient mcpClient = mcpServiceManager.getMcpClient("elk");
    
    ChatClient chatClient = chatClientBuilder
        .defaultTools(mcpClient.getTools())  // 注入 MCP 工具
        .build();
    
    // AI 自动决定是否调用 MCP 工具
    return chatClient.prompt()
        .user(userQuery)
        .call()
        .content();
}
```

### 3. 前端集成

**自动检测日志查询**

```javascript
const isLogQuery = elkConnected && (
    message.includes('日志') || 
    message.includes('错误') || 
    message.includes('查询') ||
    message.includes('统计')
);

if (isLogQuery) {
    // 使用 ELK MCP 分析
    url = `/api/v1/elk-mcp/analyze_stream?message=${message}`;
} else {
    // 普通对话
    url = `/api/v1/ollama/generate_stream?message=${message}`;
}
```

---

## 🎨 用户体验

### 1. ELK 连接状态指示

- **灰色圆点** - 未连接
- **绿色圆点** - 已连接
- **绿色背景** - 已连接且可用

### 2. 智能查询识别

当用户输入包含以下关键词时，自动使用 ELK MCP：
- 日志、错误、error
- 查询、统计、分析
- WARN、INFO、DEBUG

### 3. 加载提示

- 普通查询：蓝色动画 + "正在生成回答..."
- 日志查询：绿色动画 + "🔍 正在查询日志并分析..."

---

## 📝 使用示例

### 示例 1: 查询错误日志

**用户输入：**
```
查询最近1小时的错误日志
```

**AI 处理流程：**
1. 识别为日志查询
2. 调用 MCP 工具 `search_logs`
3. 参数：`{ level: "ERROR", fromTime: "2024-03-08T09:00:00Z" }`
4. 获取结果并分析
5. 返回自然语言回答

**AI 回答示例：**
```
我查询了最近1小时的错误日志，发现以下问题：

1. 共有 23 条错误日志
2. 主要错误类型：
   - NullPointerException: 15 次
   - ConnectionTimeout: 8 次

3. 最频繁的错误：
   - 时间：10:30:45
   - 消息：NullPointerException at UserService.java:123
   - 线程：http-nio-8080-exec-5

建议检查 UserService 的空指针处理逻辑。
```

### 示例 2: 统计分析

**用户输入：**
```
统计今天各级别日志的数量
```

**AI 处理流程：**
1. 调用 MCP 工具 `aggregate_logs`
2. 参数：`{ aggType: "level_distribution", fromTime: "2024-03-08T00:00:00Z" }`
3. 分析结果

**AI 回答示例：**
```
今天的日志统计如下：

📊 总计：1,234 条日志

级别分布：
- INFO: 856 条 (69.4%)
- WARN: 245 条 (19.9%)
- ERROR: 123 条 (10.0%)
- DEBUG: 10 条 (0.8%)

⚠️ 错误率较高，建议关注 ERROR 日志。
```

### 示例 3: 趋势分析

**用户输入：**
```
分析最近24小时的错误趋势
```

**AI 处理流程：**
1. 调用 `aggregate_logs` 获取时间序列数据
2. 分析趋势
3. 给出建议

**AI 回答示例：**
```
最近24小时错误趋势分析：

📈 趋势：
- 00:00-06:00: 平均 2 个/小时
- 06:00-12:00: 平均 8 个/小时 ⬆️
- 12:00-18:00: 平均 15 个/小时 ⬆️⬆️
- 18:00-24:00: 平均 12 个/小时

⚠️ 发现：
- 错误数量在白天显著增加
- 可能与用户访问量相关
- 建议在高峰期增加监控
```

---

## 🔍 MCP 工具详解

### 1. search_logs

**功能：** 搜索日志

**参数：**
```json
{
  "index": "logs-*",
  "query": "NullPointerException",
  "level": "ERROR",
  "from_time": "2024-03-08T00:00:00Z",
  "to_time": "2024-03-08T23:59:59Z",
  "size": 100
}
```

**返回：**
```json
{
  "total": 23,
  "logs": [
    {
      "id": "abc123",
      "timestamp": "2024-03-08T10:30:45Z",
      "level": "ERROR",
      "message": "NullPointerException at...",
      "logger": "com.example.Service",
      "thread": "http-nio-8080-exec-1"
    }
  ]
}
```

### 2. aggregate_logs

**功能：** 聚合分析

**参数：**
```json
{
  "index": "logs-*",
  "agg_type": "level_distribution",
  "from_time": "2024-03-08T00:00:00Z"
}
```

**聚合类型：**
- `error_count` - 错误数量
- `level_distribution` - 级别分布
- `time_histogram` - 时间趋势
- `top_errors` - 最常见错误

### 3. get_log_context

**功能：** 获取日志上下文

**参数：**
```json
{
  "index": "logs-2024.03.08",
  "log_id": "abc123",
  "context_size": 5
}
```

**返回：** 目标日志前后各 5 条日志

### 4. list_indices

**功能：** 列出索引

**参数：**
```json
{
  "pattern": "logs-*"
}
```

---

## ⚙️ 配置说明

### application.yml

```yaml
# MCP 配置
mcp:
  servers:
    elk:
      enabled: false  # 默认不启用，通过前端动态连接
      command: node
      args:
        - mcp-services/elk/index.js
      env:
        ELASTICSEARCH_URL: http://localhost:9200
        ELASTICSEARCH_USER: elastic
        ELASTICSEARCH_PASSWORD: changeme
```

### 前端配置持久化

配置保存在 `localStorage`:

```javascript
{
  "url": "http://localhost:9200",
  "username": "elastic",
  "password": "changeme"
}
```

---

## 🐛 故障排查

### 问题 1: ELK 按钮显示灰色

**原因：** 未连接或连接失败

**解决：**
1. 检查 Elasticsearch 是否运行：`curl http://localhost:9200`
2. 检查 MCP 服务是否安装：`cd mcp-services/elk && npm install`
3. 查看后端日志

### 问题 2: AI 不调用 MCP 工具

**原因：** 查询关键词未匹配

**解决：**
- 确保问题包含：日志、错误、查询、统计等关键词
- 或明确说明要查询日志

### 问题 3: MCP 服务启动失败

**原因：** Node.js 未安装或路径错误

**解决：**
```bash
# 检查 Node.js
node --version

# 检查路径
cd mcp-services/elk
node index.js  # 手动测试
```

### 问题 4: 查询无结果

**原因：** Elasticsearch 中没有日志数据

**解决：**
```bash
# 检查索引
curl http://localhost:9200/_cat/indices?v

# 检查日志文件
ls -la data/log/

# 检查 Logstash
docker logs logstash
```

---

## 🎓 最佳实践

### 1. 提问技巧

**好的提问：**
- ✅ "查询最近1小时的错误日志"
- ✅ "统计今天各级别日志的数量"
- ✅ "分析最近的错误趋势"

**不好的提问：**
- ❌ "有什么问题吗？"（太模糊）
- ❌ "帮我看看"（没有明确目标）

### 2. 连接管理

- 首次使用时配置 ELK 连接
- 配置会自动保存，下次自动连接
- 不使用时可以断开连接节省资源

### 3. 性能优化

- 限制查询时间范围（如：最近1小时、今天）
- 使用具体的关键词而不是模糊查询
- 大量数据时使用聚合而不是详细查询

---

## 📚 扩展功能

### 1. 添加更多 MCP 工具

在 `mcp-services/elk/index.js` 中添加新工具：

```javascript
{
  name: 'export_logs',
  description: '导出日志到文件',
  inputSchema: {
    // ...
  }
}
```

### 2. 集成其他数据源

创建新的 MCP 服务：
- `mcp-services/database/` - 数据库查询
- `mcp-services/metrics/` - 指标监控
- `mcp-services/alerts/` - 告警管理

### 3. 自定义 AI 提示词

在 `ElkLogAnalysisService.java` 中添加系统提示：

```java
chatClient.prompt()
    .system("你是一个日志分析专家，请用专业的语言分析日志...")
    .user(userQuery)
    .call()
    .content();
```

---

## 🎉 总结

通过 Spring AI + MCP 集成，你的项目现在具备了：

✅ **智能日志查询** - AI 自动理解用户意图并调用工具  
✅ **自然语言交互** - 无需学习复杂的查询语法  
✅ **实时分析** - AI 分析日志并给出建议  
✅ **无缝集成** - 在对话中直接查询，无需切换界面  
✅ **可扩展** - 轻松添加更多 MCP 工具

**开始使用：**
1. 启动 ELK 服务
2. 连接 ELK
3. 在对话中提问

就这么简单！🚀

