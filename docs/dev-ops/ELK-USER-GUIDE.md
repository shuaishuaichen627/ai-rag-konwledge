# ELK 日志分析系统 - 完整使用指南

## 📋 目录

1. [系统架构](#系统架构)
2. [快速开始](#快速开始)
3. [功能说明](#功能说明)
4. [API 文档](#api-文档)
5. [故障排查](#故障排查)
6. [高级配置](#高级配置)

---

## 系统架构

```
┌─────────────────┐
│  Java 应用      │
│  (Spring Boot)  │
└────────┬────────┘
         │ 写入日志文件
         ↓
┌─────────────────┐
│  日志文件       │
│  data/log/      │
└────────┬────────┘
         │ 监控读取
         ↓
┌─────────────────┐
│  Logstash       │
│  (日志处理)     │
└────────┬────────┘
         │ 解析并发送
         ↓
┌─────────────────┐
│  Elasticsearch  │
│  (日志存储)     │
└────────┬────────┘
         │
    ┌────┴────┐
    ↓         ↓
┌────────┐ ┌────────────┐
│ Kibana │ │ 后端 API   │
│(可视化)│ │(查询接口)  │
└────────┘ └──────┬─────┘
                  ↓
           ┌──────────────┐
           │  前端界面    │
           │(日志分析)    │
           └──────────────┘
```

---

## 快速开始

### 1. 启动 ELK 服务

**Windows:**
```bash
cd docs/dev-ops
start-elk.bat
```

**Linux/Mac:**
```bash
cd docs/dev-ops
chmod +x start-elk.sh
./start-elk.sh
```

### 2. 验证服务状态

```bash
# 检查 Elasticsearch
curl http://localhost:9200

# 检查 Kibana (浏览器访问)
http://localhost:5601

# 检查 Logstash
curl http://localhost:9600
```

### 3. 访问日志分析界面

浏览器打开：`http://localhost/log-analysis.html`

或在主界面点击右上角的"日志分析"按钮。

---

## 功能说明

### 1. 日志搜索

**功能：** 根据关键词、日志级别、时间范围搜索日志

**使用方法：**
1. 输入搜索关键词（可选）
2. 选择日志级别（ERROR/WARN/INFO/DEBUG）
3. 选择时间范围（1小时/6小时/24小时/7天/30天）
4. 点击"搜索日志"

**示例：**
- 搜索所有错误：级别选择 ERROR
- 搜索空指针异常：输入 "NullPointerException"
- 搜索最近1小时的警告：级别 WARN + 时间 1小时

### 2. 统计分析

**功能：** 统计日志级别分布、错误数量等

**使用方法：**
1. 选择时间范围
2. 点击"统计分析"
3. 查看统计卡片和分布图表

**显示内容：**
- 总日志数
- 错误数量
- 警告数量
- 信息数量
- 各级别占比

### 3. 日志上下文

**功能：** 查看某条日志前后的相关日志

**使用方法：**
1. 在搜索结果中找到目标日志
2. 点击"查看上下文"
3. 查看前后各5条日志

**用途：**
- 追踪错误发生的完整过程
- 了解错误前后的系统状态
- 分析问题根因

### 4. 索引管理

**功能：** 查看所有日志索引的状态

**使用方法：**
1. 点击"索引列表"
2. 查看索引名称、文档数、大小、健康状态

**索引命名规则：** `logs-YYYY.MM.dd`

---

## API 文档

### 1. 搜索日志

**接口：** `GET /api/v1/logs/search`

**参数：**
- `index` (可选): 索引名称，默认 `logs-*`
- `query` (可选): 搜索关键词
- `level` (可选): 日志级别 (ERROR/WARN/INFO/DEBUG)
- `fromTime` (可选): 开始时间 (ISO 8601 格式)
- `toTime` (可选): 结束时间 (ISO 8601 格式)
- `size` (可选): 返回数量，默认 100

**示例：**
```bash
curl "http://localhost:8090/api/v1/logs/search?query=error&level=ERROR&size=50"
```

**响应：**
```json
{
  "code": "0000",
  "info": "查询成功",
  "data": {
    "total": 123,
    "logs": [
      {
        "id": "abc123",
        "timestamp": "2024-03-08T10:30:00Z",
        "level": "ERROR",
        "message": "NullPointerException at...",
        "logger": "com.example.Service",
        "thread": "http-nio-8080-exec-1",
        "traceId": "trace-123"
      }
    ]
  }
}
```

### 2. 聚合分析

**接口：** `GET /api/v1/logs/aggregate`

**参数：**
- `index` (可选): 索引名称，默认 `logs-*`
- `aggType` (必填): 聚合类型
  - `error_count`: 错误数量
  - `level_distribution`: 级别分布
  - `time_histogram`: 时间趋势
  - `top_errors`: 最常见错误
- `fromTime` (可选): 开始时间
- `toTime` (可选): 结束时间
- `interval` (可选): 时间间隔，默认 `1h`

**示例：**
```bash
curl "http://localhost:8090/api/v1/logs/aggregate?aggType=level_distribution"
```

### 3. 获取日志上下文

**接口：** `GET /api/v1/logs/context/{logId}`

**参数：**
- `logId` (路径参数): 日志 ID
- `index` (可选): 索引名称，默认 `logs-*`
- `contextSize` (可选): 上下文大小，默认 5

**示例：**
```bash
curl "http://localhost:8090/api/v1/logs/context/abc123?contextSize=10"
```

### 4. 列出索引

**接口：** `GET /api/v1/logs/indices`

**参数：**
- `pattern` (可选): 索引模式，默认 `logs-*`

**示例：**
```bash
curl "http://localhost:8090/api/v1/logs/indices"
```

---

## 故障排查

### 问题 1: Elasticsearch 无法启动

**症状：** `curl http://localhost:9200` 连接失败

**解决方案：**

1. 检查 Docker 容器状态
```bash
docker ps -a | grep elasticsearch
```

2. 查看日志
```bash
docker logs elasticsearch
```

3. 增加虚拟内存（Linux/Mac）
```bash
sudo sysctl -w vm.max_map_count=262144
```

4. Windows (WSL2)
```bash
wsl -d docker-desktop
sysctl -w vm.max_map_count=262144
```

### 问题 2: 日志未被收集

**症状：** 搜索不到日志

**解决方案：**

1. 检查 Logstash 状态
```bash
docker logs logstash
```

2. 确认日志文件存在
```bash
ls -la data/log/
```

3. 检查文件权限
```bash
chmod 644 data/log/*.log
```

4. 手动测试 Elasticsearch
```bash
curl -X GET "http://localhost:9200/logs-*/_search?pretty"
```

### 问题 3: 前端无法连接后端

**症状：** 前端显示连接失败

**解决方案：**

1. 检查后端服务是否运行
```bash
curl http://localhost:8090/api/v1/logs/indices
```

2. 检查 CORS 配置
   - 确认 `LogQueryController` 有 `@CrossOrigin("*")` 注解

3. 检查浏览器控制台错误
   - F12 → Console → 查看错误信息

### 问题 4: Kibana 无法访问

**症状：** `http://localhost:5601` 无法打开

**解决方案：**

1. 等待 Kibana 完全启动（约 1-2 分钟）
```bash
docker logs kibana
```

2. 检查 Elasticsearch 连接
```bash
docker exec -it kibana curl http://elasticsearch:9200
```

---

## 高级配置

### 1. 调整 Elasticsearch 内存

编辑 `docker-compose-elk.yml`：

```yaml
elasticsearch:
  environment:
    - "ES_JAVA_OPTS=-Xms2g -Xmx2g"  # 根据服务器内存调整
```

### 2. 配置日志保留策略

自动删除 7 天前的日志：

```bash
curl -X PUT "http://localhost:9200/_ilm/policy/logs-policy" -H 'Content-Type: application/json' -d'
{
  "policy": {
    "phases": {
      "hot": {
        "actions": {
          "rollover": {
            "max_age": "1d",
            "max_size": "50gb"
          }
        }
      },
      "delete": {
        "min_age": "7d",
        "actions": {
          "delete": {}
        }
      }
    }
  }
}
'
```

### 3. 启用 Elasticsearch 安全功能

编辑 `docker-compose-elk.yml`：

```yaml
elasticsearch:
  environment:
    - xpack.security.enabled=true
    - ELASTIC_PASSWORD=your_password
```

更新后端配置 `application-elk.yml`：

```yaml
elasticsearch:
  url: http://localhost:9200
  username: elastic
  password: your_password
```

### 4. 自定义日志解析规则

编辑 `logstash/pipeline/logstash.conf`：

```ruby
filter {
  grok {
    match => {
      "message" => "你的日志格式正则表达式"
    }
  }
}
```

### 5. 配置告警

在 Kibana 中设置告警：

1. 进入 Stack Management → Rules and Connectors
2. 创建规则：错误日志超过阈值时触发
3. 配置通知渠道（邮件、Slack、Webhook）

---

## 性能优化建议

### 1. Logstash 批处理优化

编辑 `logstash/config/logstash.yml`：

```yaml
pipeline.batch.size: 125
pipeline.batch.delay: 50
pipeline.workers: 2
```

### 2. Elasticsearch 分片配置

```bash
curl -X PUT "http://localhost:9200/logs-*/_settings" -H 'Content-Type: application/json' -d'
{
  "index": {
    "number_of_replicas": 0,
    "refresh_interval": "30s"
  }
}
'
```

### 3. 日志文件轮转

确保应用日志配置了自动轮转（已在 `logback-spring.xml` 中配置）：
- 单文件最大 100MB
- 保留 15 天
- 总大小限制 10GB

---

## 生产环境部署建议

1. **使用 Elasticsearch 集群**
   - 至少 3 个节点
   - 配置副本分片

2. **启用安全功能**
   - 用户认证
   - TLS 加密
   - 角色权限控制

3. **配置数据备份**
   - 定期快照
   - 异地备份

4. **监控和告警**
   - 监控集群健康状态
   - 磁盘使用率告警
   - 错误日志告警

5. **资源规划**
   - CPU: 4 核以上
   - 内存: 8GB 以上
   - 磁盘: SSD，根据日志量规划

---

## 常见问题 FAQ

**Q: 日志多久会出现在 Elasticsearch？**
A: 通常在 5-10 秒内，取决于 Logstash 的批处理配置。

**Q: 可以搜索历史日志吗？**
A: 可以，只要索引还存在。默认保留所有日志，可配置自动删除策略。

**Q: 如何导出日志？**
A: 在搜索结果页面点击"导出 CSV"按钮，或使用 Elasticsearch API 导出。

**Q: 支持实时日志监控吗？**
A: 支持，可以在 Kibana 的 Discover 页面设置自动刷新。

**Q: 如何优化搜索性能？**
A: 
- 缩小时间范围
- 使用精确的关键词
- 避免使用通配符开头的搜索

---

## 联系支持

如有问题，请查看：
- 项目文档：`docs/dev-ops/elk-setup.md`
- 日志文件：`docker logs <container_name>`
- GitHub Issues

---

**版本：** 1.0.0  
**更新日期：** 2024-03-08

