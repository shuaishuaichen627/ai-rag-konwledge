# ELK 日志分析系统 - 快速开始

## 🚀 5 分钟快速上手

### 步骤 1: 启动 ELK 服务

```bash
cd docs/dev-ops
start-elk.bat  # Windows
# 或
./start-elk.sh  # Linux/Mac
```

等待 1-2 分钟，直到看到 "🎉 启动完成！"

### 步骤 2: 验证服务

浏览器访问：
- Elasticsearch: http://localhost:9200
- Kibana: http://localhost:5601
- 日志分析界面: http://localhost/log-analysis.html

### 步骤 3: 生成测试日志

启动你的 Java 应用，它会自动将日志写入 `data/log/` 目录。

或者手动添加测试日志：
```bash
echo "26-03-08.10:30:00.123 [main] ERROR TestClass - Test error message" >> data/log/log_error.log
```

### 步骤 4: 查询日志

1. 打开 http://localhost/log-analysis.html
2. 点击"搜索日志"查看所有日志
3. 或输入关键词搜索特定日志

---

## 📊 主要功能

### 1. 日志搜索
- 关键词搜索
- 按级别过滤（ERROR/WARN/INFO/DEBUG）
- 时间范围筛选

### 2. 统计分析
- 日志级别分布
- 错误数量统计
- 趋势分析

### 3. 上下文查看
- 查看错误日志的前后文
- 追踪问题发生过程

### 4. 索引管理
- 查看所有日志索引
- 监控索引健康状态

---

## 🔧 常用命令

### 查看日志索引
```bash
curl http://localhost:9200/_cat/indices?v
```

### 搜索日志
```bash
curl "http://localhost:9200/logs-*/_search?pretty&size=10"
```

### 停止服务
```bash
docker-compose -f docker-compose-elk.yml down
```

### 重启服务
```bash
docker-compose -f docker-compose-elk.yml restart
```

---

## 📖 详细文档

- [完整使用指南](ELK-USER-GUIDE.md)
- [安装配置说明](elk-setup.md)
- [API 文档](ELK-USER-GUIDE.md#api-文档)
- [故障排查](ELK-USER-GUIDE.md#故障排查)

---

## ⚠️ 注意事项

1. **首次启动较慢**：Elasticsearch 需要 1-2 分钟初始化
2. **内存要求**：建议至少 4GB 可用内存
3. **磁盘空间**：根据日志量预留足够空间
4. **端口占用**：确保 9200、5601、9600 端口未被占用

---

## 🆘 遇到问题？

### Elasticsearch 无法启动
```bash
# 查看日志
docker logs elasticsearch

# 增加虚拟内存（Linux/Mac）
sudo sysctl -w vm.max_map_count=262144
```

### 搜索不到日志
```bash
# 检查 Logstash
docker logs logstash

# 确认日志文件存在
ls -la data/log/
```

### 前端连接失败
```bash
# 检查后端 API
curl http://localhost:8090/api/v1/logs/indices
```

更多问题请查看 [故障排查指南](ELK-USER-GUIDE.md#故障排查)

---

**快速链接：**
- 🌐 日志分析界面: http://localhost/log-analysis.html
- 📊 Kibana: http://localhost:5601
- 🔍 Elasticsearch: http://localhost:9200

