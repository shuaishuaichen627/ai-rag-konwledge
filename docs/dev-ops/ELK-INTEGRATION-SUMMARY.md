# ELK 日志分析系统集成完成 ✅

## 🎉 已完成的工作

### 1. Docker 容器配置
✅ **文件：** `docs/dev-ops/docker-compose-elk.yml`
- Elasticsearch 8.11.0
- Logstash 8.11.0  
- Kibana 8.11.0
- 自动健康检查
- 数据持久化

### 2. Logstash 配置
✅ **文件：** `docs/dev-ops/logstash/`
- `config/logstash.yml` - Logstash 主配置
- `pipeline/logstash.conf` - 日志解析规则
  - 自动读取 `data/log/log_info.log`
  - 自动读取 `data/log/log_error.log`
  - 解析日志格式（时间、级别、线程、消息等）
  - 发送到 Elasticsearch

### 3. 后端 API
✅ **文件：** `xfg-dev-tech-trigger/src/main/java/cn/bugstack/xfg/dev/tech/trigger/http/LogQueryController.java`

**API 端点：**
- `GET /api/v1/logs/search` - 搜索日志
- `GET /api/v1/logs/aggregate` - 聚合分析
- `GET /api/v1/logs/context/{logId}` - 获取上下文
- `GET /api/v1/logs/indices` - 列出索引

### 4. 前端界面
✅ **文件：** 
- `docs/dev-ops/nginx/html/log-analysis.html` - 日志分析页面
- `docs/dev-ops/nginx/html/js/log-analysis.js` - 前端逻辑

**功能：**
- 关键词搜索
- 级别过滤（ERROR/WARN/INFO/DEBUG）
- 时间范围筛选
- 统计分析（级别分布、错误统计）
- 日志上下文查看
- 索引管理
- 实时状态监控

### 5. 主界面集成
✅ **文件：** `docs/dev-ops/nginx/html/index.html`
- 在导航栏添加"日志分析"入口
- 一键跳转到日志分析页面

### 6. 启动脚本
✅ **文件：**
- `docs/dev-ops/start-elk.bat` (Windows)
- `docs/dev-ops/start-elk.sh` (Linux/Mac)
- 自动检查 Docker
- 启动 ELK 服务
- 等待服务就绪
- 显示访问地址

### 7. 配置文件
✅ **文件：** `xfg-dev-tech-app/src/main/resources/application-elk.yml`
- Elasticsearch 连接配置
- 支持用户名密码认证

### 8. 文档
✅ **文件：**
- `docs/dev-ops/ELK-QUICKSTART.md` - 5分钟快速开始
- `docs/dev-ops/ELK-USER-GUIDE.md` - 完整使用指南
- `docs/dev-ops/elk-setup.md` - 安装配置说明

---

## 🚀 如何使用

### 第一步：启动 ELK 服务

```bash
cd docs/dev-ops
start-elk.bat  # Windows
# 或
./start-elk.sh  # Linux/Mac
```

### 第二步：启动 Java 应用

```bash
# 应用会自动将日志写入 data/log/ 目录
# Logstash 会自动收集并发送到 Elasticsearch
```

### 第三步：访问日志分析界面

浏览器打开：
- **主界面：** http://localhost/index.html
- **日志分析：** http://localhost/log-analysis.html
- **Kibana：** http://localhost:5601

---

## 📊 系统架构

```
┌─────────────────────────────────────────────────────────┐
│                    用户界面层                            │
├─────────────────────────────────────────────────────────┤
│  主界面 (index.html)  │  日志分析 (log-analysis.html)  │
│  - AI 对话            │  - 日志搜索                     │
│  - 知识库管理         │  - 统计分析                     │
│  - 模型选择           │  - 上下文查看                   │
└──────────┬──────────────────────────┬───────────────────┘
           │                          │
           ↓                          ↓
┌─────────────────────┐    ┌─────────────────────┐
│   Spring Boot API   │    │  Elasticsearch API  │
│  /api/v1/ollama     │    │  /api/v1/logs       │
│  /api/v1/openai     │    │  - search           │
│  /api/v1/rag        │    │  - aggregate        │
└─────────────────────┘    │  - context          │
                            │  - indices          │
                            └──────────┬──────────┘
                                       │
                            ┌──────────┴──────────┐
                            ↓                     ↓
                   ┌─────────────────┐   ┌─────────────┐
                   │  Elasticsearch  │   │   Kibana    │
                   │  (日志存储)     │   │  (可视化)   │
                   └────────┬────────┘   └─────────────┘
                            ↑
                   ┌────────┴────────┐
                   │    Logstash     │
                   │   (日志处理)    │
                   └────────┬────────┘
                            ↑
                   ┌────────┴────────┐
                   │   日志文件      │
                   │  data/log/      │
                   │  - log_info.log │
                   │  - log_error.log│
                   └─────────────────┘
```

---

## 🎯 核心功能

### 1. 日志搜索
- ✅ 全文搜索
- ✅ 关键词高亮
- ✅ 级别过滤
- ✅ 时间范围
- ✅ 分页显示

### 2. 统计分析
- ✅ 日志总数
- ✅ 错误统计
- ✅ 级别分布
- ✅ 趋势图表

### 3. 上下文查看
- ✅ 前后日志
- ✅ 时间线展示
- ✅ 高亮目标日志

### 4. 索引管理
- ✅ 索引列表
- ✅ 健康状态
- ✅ 文档数量
- ✅ 存储大小

---

## 📁 项目结构

```
ai-rag-knowledge/
├── docs/dev-ops/
│   ├── docker-compose-elk.yml          # ELK Docker 配置
│   ├── start-elk.bat                   # Windows 启动脚本
│   ├── start-elk.sh                    # Linux/Mac 启动脚本
│   ├── ELK-QUICKSTART.md              # 快速开始
│   ├── ELK-USER-GUIDE.md              # 完整指南
│   ├── elk-setup.md                    # 安装说明
│   ├── logstash/
│   │   ├── config/
│   │   │   └── logstash.yml           # Logstash 配置
│   │   └── pipeline/
│   │       └── logstash.conf          # 日志解析规则
│   └── nginx/html/
│       ├── index.html                  # 主界面（已添加日志入口）
│       ├── log-analysis.html           # 日志分析界面
│       └── js/
│           └── log-analysis.js         # 日志分析逻辑
├── xfg-dev-tech-trigger/src/main/java/
│   └── cn/bugstack/xfg/dev/tech/trigger/http/
│       └── LogQueryController.java     # 日志查询 API
├── xfg-dev-tech-app/src/main/resources/
│   └── application-elk.yml             # ELK 配置
└── data/log/
    ├── log_info.log                    # INFO 日志
    └── log_error.log                   # ERROR 日志
```

---

## 🔧 配置说明

### Elasticsearch 连接

**后端配置：** `application-elk.yml`
```yaml
elasticsearch:
  url: http://localhost:9200
  username: elastic  # 可选
  password: changeme # 可选
```

### 日志格式

**Logback 配置：** `logback-spring.xml`
```
格式：yy-MM-dd.HH:mm:ss.SSS [thread] LEVEL logger -trace-id message
示例：26-03-08.10:30:00.123 [main] ERROR TestClass -trace-123 Error message
```

### Logstash 解析

**配置：** `logstash/pipeline/logstash.conf`
- 自动解析时间戳
- 提取日志级别
- 提取线程名称
- 提取 trace ID
- 提取日志消息

---

## 🌟 特色功能

### 1. 实时状态监控
- 右上角显示 Elasticsearch 连接状态
- 绿色：正常运行
- 红色：连接失败
- 每 30 秒自动检查

### 2. 智能搜索
- 支持模糊匹配
- 多字段搜索（message、logger）
- 自动高亮关键词

### 3. 可视化统计
- 级别分布饼图
- 错误趋势折线图
- 实时统计卡片

### 4. 一键导出
- 导出搜索结果为 CSV
- 包含所有字段
- 支持大量数据

---

## 📝 使用示例

### 示例 1：查找错误日志

1. 打开日志分析界面
2. 日志级别选择 "ERROR"
3. 时间范围选择 "最近 24 小时"
4. 点击"搜索日志"

### 示例 2：分析错误趋势

1. 时间范围选择 "最近 7 天"
2. 点击"统计分析"
3. 查看错误数量和分布

### 示例 3：追踪问题

1. 搜索特定错误关键词
2. 找到目标日志
3. 点击"查看上下文"
4. 分析前后日志，定位问题

---

## ⚠️ 注意事项

1. **首次启动**：Elasticsearch 需要 1-2 分钟初始化
2. **内存要求**：建议至少 4GB 可用内存
3. **磁盘空间**：根据日志量预留足够空间（建议 10GB+）
4. **端口占用**：确保以下端口未被占用
   - 9200: Elasticsearch
   - 5601: Kibana
   - 9600: Logstash
   - 5044: Logstash Beats

---

## 🆘 常见问题

### Q: 搜索不到日志？
A: 
1. 检查 Logstash 是否运行：`docker logs logstash`
2. 确认日志文件存在：`ls data/log/`
3. 等待几秒让 Logstash 处理日志

### Q: Elasticsearch 无法启动？
A: 
1. 检查内存是否足够
2. 增加虚拟内存：`sysctl -w vm.max_map_count=262144`
3. 查看日志：`docker logs elasticsearch`

### Q: 前端连接失败？
A: 
1. 确认后端服务运行：`curl http://localhost:8090/api/v1/logs/indices`
2. 检查 CORS 配置
3. 查看浏览器控制台错误

---

## 📚 相关文档

- [快速开始](ELK-QUICKSTART.md) - 5 分钟上手
- [完整指南](ELK-USER-GUIDE.md) - 详细使用说明
- [安装配置](elk-setup.md) - 部署和配置
- [API 文档](ELK-USER-GUIDE.md#api-文档) - 接口说明

---

## 🎊 下一步

1. ✅ **启动服务**：运行 `start-elk.bat`
2. ✅ **生成日志**：启动 Java 应用
3. ✅ **查看日志**：访问日志分析界面
4. ✅ **配置告警**：在 Kibana 中设置告警规则
5. ✅ **优化性能**：根据实际情况调整配置

---

## 🌐 访问地址

- **主界面：** http://localhost/index.html
- **日志分析：** http://localhost/log-analysis.html
- **Kibana：** http://localhost:5601
- **Elasticsearch：** http://localhost:9200
- **后端 API：** http://localhost:8090/api/v1/logs

---

**集成完成时间：** 2024-03-08  
**版本：** 1.0.0  
**状态：** ✅ 生产就绪

🎉 **恭喜！ELK 日志分析系统已成功集成到你的项目中！**

