@echo off
chcp 65001 >nul
echo ======================================
echo Spring AI 1.0.0-M4 重构验证
echo ======================================
echo.

cd /d c:\Users\chenyi\Desktop\ai-rag-knowledge

echo [1/4] 清理项目...
call mvn clean
if %errorlevel% neq 0 (
    echo ❌ 清理失败
    pause
    exit /b 1
)
echo ✅ 清理完成
echo.

echo [2/4] 编译项目...
call mvn compile -DskipTests
if %errorlevel% neq 0 (
    echo ❌ 编译失败，请检查错误信息
    pause
    exit /b 1
)
echo ✅ 编译成功
echo.

echo [3/4] 打包项目...
call mvn package -DskipTests
if %errorlevel% neq 0 (
    echo ❌ 打包失败
    pause
    exit /b 1
)
echo ✅ 打包成功
echo.

echo [4/4] 检查关键类...
echo 检查 AiConfig.java...
if exist "xfg-dev-tech-app\target\classes\cn\bugstack\xfg\dev\tech\config\AiConfig.class" (
    echo ✅ AiConfig 编译成功
) else (
    echo ❌ AiConfig 编译失败
)

echo 检查 OllamaController.java...
if exist "xfg-dev-tech-trigger\target\classes\cn\bugstack\xfg\dev\tech\trigger\http\OllamaController.class" (
    echo ✅ OllamaController 编译成功
) else (
    echo ❌ OllamaController 编译失败
)

echo 检查 OpenAiController.java...
if exist "xfg-dev-tech-trigger\target\classes\cn\bugstack\xfg\dev\tech\trigger\http\OpenAiController.class" (
    echo ✅ OpenAiController 编译成功
) else (
    echo ❌ OpenAiController 编译失败
)

echo.
echo ======================================
echo 重构验证完成！
echo ======================================
echo.
echo 如果所有步骤都显示 ✅，说明重构成功！
echo 现在可以运行: cd xfg-dev-tech-app ^&^& mvn spring-boot:run
echo.
pause

