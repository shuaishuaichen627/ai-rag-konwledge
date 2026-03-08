# ELK 日志分析集成方案

## 架构说明

```
Java 应用 → 日志文件 → Logstash → Elasticsearch → Kibana
                                    ↓
                              后端 API → 前端界面
```

## 1. 启动 ELK 服务

```bash
cd docs/dev-ops
docker-compose -f docker-compose-elk.yml up -d
```

等待服务启动（约 1-2 分钟），检查状态：

```bash
# 检查 Elasticsearch
curl http://localhost:9200

# 检查 Kibana
# 浏览器访问: http://localhost:5601
```

## 2. 验证日志收集

查看 Elasticsearch 中的日志索引：

```bash
curl http://localhost:9200/_cat/indices?v
```

应该能看到 `logs-YYYY.MM.dd` 格式的索引。

查询日志：

```bash
curl -X GET "http://localhost:9200/logs-*/_search?pretty" -H 'Content-Type: application/json' -d'
{
  "query": {
    "match_all": {}
  },
  "size": 10,
  "sort": [
    {
      "@timestamp": {
        "order": "desc"
      }
    }
  ]
}
'
```

## 3. 在 Kibana 中查看日志

1. 访问 http://localhost:5601
2. 进入 Management → Stack Management → Index Patterns
3. 创建索引模式：`logs-*`
4. 选择时间字段：`@timestamp`
5. 进入 Discover 查看日志

## 4. 后端 API 集成

已添加以下 API 端点：

- `GET /api/v1/logs/search` - 搜索日志
- `GET /api/v1/logs/aggregate` - 聚合分析
- `GET /api/v1/logs/context/{logId}` - 获取日志上下文
- `GET /api/v1/logs/indices` - 列出索引

### API 示例

**搜索错误日志：**
```bash
curl "http://localhost:8090/api/v1/logs/search?query=error&level=ERROR&size=50"
```

**统计日志级别分布：**
```bash
curl "http://localhost:8090/api/v1/logs/aggregate?aggType=level_distribution"
```

**获取日志上下文：**
```bash
curl "http://localhost:8090/api/v1/logs/context/abc123?contextSize=10"
```

## 5. 前端集成

前端已添加"日志分析"功能：

1. 在对话界面输入日志查询命令
2. 系统自动调用 ELK API
3. 以可视化方式展示结果

### 使用示例

在对话框中输入：

- "查询最近 1 小时的错误日志"
- "统计今天各级别日志的数量"
- "显示最近 24 小时的错误趋势"
- "查看日志 ID xxx 的上下文"

## 6. 故障排查

### Elasticsearch 无法启动

```bash
# 检查日志
docker logs elasticsearch

# 可能需要增加虚拟内存
# Linux/Mac:
sudo sysctl -w vm.max_map_count=262144

# Windows (WSL2):
wsl -d docker-desktop
sysctl -w vm.max_map_count=262144
```

### Logstash 无法读取日志

```bash
# 检查日志
docker logs logstash

# 确认日志文件路径正确
ls -la data/log/

# 检查文件权限
chmod 644 data/log/*.log
```

### 日志未出现在 Elasticsearch

```bash
# 检查 Logstash 是否正常处理
docker logs logstash | grep -i error

# 手动测试 Elasticsearch 连接
docker exec -it logstash curl http://elasticsearch:9200
```

## 7. 性能优化

### Elasticsearch 内存调整

编辑 `docker-compose-elk.yml`：

```yaml
elasticsearch:
  environment:
    - "ES_JAVA_OPTS=-Xms1g -Xmx1g"  # 根据服务器内存调整
```

### Logstash 批处理优化

编辑 `logstash/config/logstash.yml`：

```yaml
pipeline.batch.size: 125
pipeline.batch.delay: 50
```

### 日志保留策略

创建 ILM 策略自动删除旧日志：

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

## 8. 监控和告警

### 设置 Kibana 告警

1. 进入 Kibana → Stack Management → Rules and Connectors
2. 创建规则：当错误日志超过阈值时发送通知
3. 配置通知渠道（邮件、Slack、Webhook 等）

### 监控 ELK 健康状态

```bash
# Elasticsearch 集群健康
curl http://localhost:9200/_cluster/health?pretty

# 索引统计
curl http://localhost:9200/_cat/indices?v&s=store.size:desc

# Logstash 统计
curl http://localhost:9600/_node/stats?pretty
```

## 9. 生产环境建议

1. **安全配置**：启用 Elasticsearch 安全功能（用户认证、TLS）
2. **数据备份**：定期备份 Elasticsearch 数据
3. **集群部署**：生产环境使用 Elasticsearch 集群
4. **资源监控**：监控 CPU、内存、磁盘使用情况
5. **日志轮转**：配置应用日志自动轮转和清理

## 10. 扩展功能

- **日志告警**：基于规则的实时告警
- **异常检测**：使用 ML 功能检测异常模式
- **日志关联**：跨服务的分布式追踪
- **自定义仪表板**：创建业务监控大屏

