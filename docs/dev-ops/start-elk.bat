@echo off
echo ========================================
echo ELK 日志分析系统 - 快速启动
echo ========================================
echo.

cd /d "%~dp0"

echo [1/3] 检查 Docker...
docker --version >nul 2>&1
if errorlevel 1 (
    echo ❌ 未找到 Docker，请先安装 Docker Desktop
    echo    下载地址: https://www.docker.com/products/docker-desktop
    pause
    exit /b 1
)
echo ✅ Docker 已安装

echo.
echo [2/3] 启动 ELK 服务...
docker-compose -f docker-compose-elk.yml up -d
if errorlevel 1 (
    echo ❌ ELK 服务启动失败
    pause
    exit /b 1
)
echo ✅ ELK 服务已启动

echo.
echo [3/3] 等待服务就绪...
echo    这可能需要 1-2 分钟，请耐心等待...

:wait_loop
timeout /t 5 /nobreak >nul
curl -s http://localhost:9200/_cluster/health >nul 2>&1
if errorlevel 1 (
    echo    还在启动中...
    goto wait_loop
)

echo ✅ Elasticsearch 已就绪

echo.
echo ========================================
echo 🎉 启动完成！
echo ========================================
echo.
echo 📊 服务地址：
echo    - Elasticsearch: http://localhost:9200
echo    - Kibana:        http://localhost:5601
echo    - Logstash:      http://localhost:9600
echo.
echo 📝 日志分析界面：
echo    http://localhost/log-analysis.html
echo.
echo 🔍 测试查询：
echo    curl "http://localhost:9200/logs-*/_search?pretty"
echo.
echo 💡 提示：
echo    - 日志会自动从 data/log/ 目录收集
echo    - 在 Kibana 中创建索引模式: logs-*
echo    - 使用前端界面进行日志查询和分析
echo.
echo 🛑 停止服务：
echo    docker-compose -f docker-compose-elk.yml down
echo.
pause

