const API_BASE = 'http://localhost:8090/api/v1/logs';

// 检查 Elasticsearch 状态
async function checkElkStatus() {
    try {
        const response = await fetch(`${API_BASE}/indices`);
        const result = await response.json();
        const statusEl = document.getElementById('elkStatus');
        if (result.code === '0000') {
            statusEl.className = 'w-3 h-3 rounded-full bg-green-500';
            statusEl.title = 'Elasticsearch 运行正常';
        } else {
            statusEl.className = 'w-3 h-3 rounded-full bg-red-500';
            statusEl.title = 'Elasticsearch 连接失败';
        }
    } catch (error) {
        const statusEl = document.getElementById('elkStatus');
        statusEl.className = 'w-3 h-3 rounded-full bg-red-500';
        statusEl.title = 'Elasticsearch 连接失败';
    }
}

// 搜索日志
async function searchLogs() {
    const query = document.getElementById('searchQuery').value;
    const level = document.getElementById('logLevel').value;
    const timeRange = document.getElementById('timeRange').value;
    
    let fromTime = '';
    if (timeRange) {
        const now = new Date();
        const duration = parseTimeRange(timeRange);
        const from = new Date(now.getTime() - duration);
        fromTime = from.toISOString();
    }
    
    const params = new URLSearchParams({
        index: 'logs-*',
        size: 100
    });
    if (query) params.append('query', query);
    if (level) params.append('level', level);
    if (fromTime) params.append('fromTime', fromTime);
    
    try {
        showLoading();
        const response = await fetch(`${API_BASE}/search?${params}`);
        const result = await response.json();
        
        if (result.code === '0000') {
            displayLogs(result.data);
        } else {
            showError(result.info);
        }
    } catch (error) {
        showError('搜索失败: ' + error.message);
    }
}

// 统计分析
async function showStats() {
    const timeRange = document.getElementById('timeRange').value;
    
    let fromTime = '';
    if (timeRange) {
        const now = new Date();
        const duration = parseTimeRange(timeRange);
        const from = new Date(now.getTime() - duration);
        fromTime = from.toISOString();
    }
    
    try {
        showLoading();
        
        // 获取级别分布
        const params = new URLSearchParams({
            index: 'logs-*',
            aggType: 'level_distribution'
        });
        if (fromTime) params.append('fromTime', fromTime);
        
        const response = await fetch(`${API_BASE}/aggregate?${params}`);
        const result = await response.json();
        
        if (result.code === '0000') {
            displayStats(result.data);
        } else {
            showError(result.info);
        }
    } catch (error) {
        showError('统计失败: ' + error.message);
    }
}

// 显示索引列表
async function showIndices() {
    try {
        showLoading();
        const response = await fetch(`${API_BASE}/indices?pattern=logs-*`);
        const result = await response.json();
        
        if (result.code === '0000') {
            displayIndices(result.data);
        } else {
            showError(result.info);
        }
    } catch (error) {
        showError('获取索引失败: ' + error.message);
    }
}

// 显示日志列表
function displayLogs(data) {
    const resultsArea = document.getElementById('resultsArea');
    const { total, logs } = data;
    
    if (logs.length === 0) {
        resultsArea.innerHTML = `
            <div class="text-center text-gray-500 py-12">
                <p class="text-lg">未找到匹配的日志</p>
            </div>
        `;
        return;
    }
    
    let html = `
        <div class="mb-4 flex items-center justify-between">
            <h3 class="text-lg font-semibold text-gray-900">搜索结果 (共 ${total} 条)</h3>
            <button onclick="exportLogs()" class="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">
                导出 CSV
            </button>
        </div>
        <div class="space-y-2">
    `;
    
    logs.forEach(log => {
        const levelColor = getLevelColor(log.level);
        const timestamp = new Date(log.timestamp).toLocaleString('zh-CN');
        
        html += `
            <div class="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                <div class="flex items-start gap-4">
                    <span class="px-2 py-1 text-xs font-semibold rounded ${levelColor}">${log.level || 'INFO'}</span>
                    <div class="flex-1 min-w-0">
                        <div class="text-sm text-gray-500 mb-1">${timestamp}</div>
                        <div class="text-sm font-mono text-gray-900 break-all">${escapeHtml(log.message || '')}</div>
                        <div class="mt-2 flex gap-4 text-xs text-gray-500">
                            ${log.logger ? `<span>Logger: ${log.logger}</span>` : ''}
                            ${log.thread ? `<span>Thread: ${log.thread}</span>` : ''}
                            ${log.traceId ? `<span>TraceID: ${log.traceId}</span>` : ''}
                        </div>
                    </div>
                    <button onclick="showContext('${log.id}')" class="px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded transition-colors">
                        查看上下文
                    </button>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    resultsArea.innerHTML = html;
}

// 显示统计信息
function displayStats(data) {
    const statsCards = document.getElementById('statsCards');
    statsCards.classList.remove('hidden');
    
    const levels = data.levels?.buckets || [];
    let total = 0;
    let errorCount = 0;
    let warnCount = 0;
    let infoCount = 0;
    
    levels.forEach(bucket => {
        total += bucket.doc_count;
        if (bucket.key === 'ERROR') errorCount = bucket.doc_count;
        if (bucket.key === 'WARN') warnCount = bucket.doc_count;
        if (bucket.key === 'INFO') infoCount = bucket.doc_count;
    });
    
    document.getElementById('totalCount').textContent = total.toLocaleString();
    document.getElementById('errorCount').textContent = errorCount.toLocaleString();
    document.getElementById('warnCount').textContent = warnCount.toLocaleString();
    document.getElementById('infoCount').textContent = infoCount.toLocaleString();
    
    // 显示详细统计
    const resultsArea = document.getElementById('resultsArea');
    let html = `
        <h3 class="text-lg font-semibold text-gray-900 mb-4">日志级别分布</h3>
        <div class="space-y-3">
    `;
    
    levels.forEach(bucket => {
        const percentage = total > 0 ? (bucket.doc_count / total * 100).toFixed(1) : 0;
        const levelColor = getLevelColor(bucket.key);
        
        html += `
            <div>
                <div class="flex items-center justify-between mb-1">
                    <span class="px-2 py-1 text-xs font-semibold rounded ${levelColor}">${bucket.key}</span>
                    <span class="text-sm text-gray-600">${bucket.doc_count.toLocaleString()} (${percentage}%)</span>
                </div>
                <div class="w-full bg-gray-200 rounded-full h-2">
                    <div class="bg-blue-600 h-2 rounded-full" style="width: ${percentage}%"></div>
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    resultsArea.innerHTML = html;
}

// 显示索引列表
function displayIndices(indices) {
    const resultsArea = document.getElementById('resultsArea');
    
    let html = `
        <h3 class="text-lg font-semibold text-gray-900 mb-4">日志索引列表</h3>
        <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-gray-200">
                <thead class="bg-gray-50">
                    <tr>
                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">索引名称</th>
                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">文档数</th>
                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">大小</th>
                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">健康状态</th>
                    </tr>
                </thead>
                <tbody class="bg-white divide-y divide-gray-200">
    `;
    
    indices.forEach(index => {
        const healthColor = index.health === 'green' ? 'text-green-600' : 
                           index.health === 'yellow' ? 'text-yellow-600' : 'text-red-600';
        
        html += `
            <tr class="hover:bg-gray-50">
                <td class="px-6 py-4 text-sm font-mono text-gray-900">${index.index}</td>
                <td class="px-6 py-4 text-sm text-gray-600">${index['docs.count'] || 0}</td>
                <td class="px-6 py-4 text-sm text-gray-600">${index['store.size'] || '-'}</td>
                <td class="px-6 py-4 text-sm ${healthColor} font-semibold">${index.health || '-'}</td>
            </tr>
        `;
    });
    
    html += `
                </tbody>
            </table>
        </div>
    `;
    
    resultsArea.innerHTML = html;
}

// 查看日志上下文
async function showContext(logId) {
    try {
        const response = await fetch(`${API_BASE}/context/${logId}?index=logs-*&contextSize=5`);
        const result = await response.json();
        
        if (result.code === '0000') {
            displayContext(result.data);
        } else {
            alert('获取上下文失败: ' + result.info);
        }
    } catch (error) {
        alert('获取上下文失败: ' + error.message);
    }
}

// 显示上下文
function displayContext(context) {
    const resultsArea = document.getElementById('resultsArea');
    
    let html = `
        <div class="mb-4">
            <button onclick="searchLogs()" class="text-blue-600 hover:text-blue-700">
                ← 返回搜索结果
            </button>
        </div>
        <h3 class="text-lg font-semibold text-gray-900 mb-4">日志上下文</h3>
        <div class="space-y-2">
    `;
    
    // 前面的日志
    context.before.forEach(log => {
        html += renderContextLog(log, false);
    });
    
    // 目标日志
    html += renderContextLog(context.target, true);
    
    // 后面的日志
    context.after.forEach(log => {
        html += renderContextLog(log, false);
    });
    
    html += '</div>';
    resultsArea.innerHTML = html;
}

// 渲染上下文日志
function renderContextLog(log, isTarget) {
    const levelColor = getLevelColor(log.level);
    const timestamp = new Date(log.timestamp).toLocaleString('zh-CN');
    const bgClass = isTarget ? 'bg-yellow-50 border-yellow-400 border-2' : 'bg-white border-gray-200';
    
    return `
        <div class="border ${bgClass} rounded-lg p-4">
            <div class="flex items-start gap-4">
                <span class="px-2 py-1 text-xs font-semibold rounded ${levelColor}">${log.level || 'INFO'}</span>
                <div class="flex-1 min-w-0">
                    <div class="text-sm text-gray-500 mb-1">${timestamp}</div>
                    <div class="text-sm font-mono text-gray-900 break-all">${escapeHtml(log.message || '')}</div>
                </div>
            </div>
        </div>
    `;
}

// 辅助函数
function getLevelColor(level) {
    switch (level) {
        case 'ERROR': return 'bg-red-100 text-red-800';
        case 'WARN': return 'bg-yellow-100 text-yellow-800';
        case 'INFO': return 'bg-blue-100 text-blue-800';
        case 'DEBUG': return 'bg-gray-100 text-gray-800';
        default: return 'bg-gray-100 text-gray-800';
    }
}

function parseTimeRange(range) {
    const units = {
        'h': 60 * 60 * 1000,
        'd': 24 * 60 * 60 * 1000
    };
    const match = range.match(/^(\d+)([hd])$/);
    if (match) {
        return parseInt(match[1]) * units[match[2]];
    }
    return 0;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showLoading() {
    const resultsArea = document.getElementById('resultsArea');
    resultsArea.innerHTML = `
        <div class="text-center text-gray-500 py-12">
            <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
            <p class="text-lg">加载中...</p>
        </div>
    `;
}

function showError(message) {
    const resultsArea = document.getElementById('resultsArea');
    resultsArea.innerHTML = `
        <div class="text-center text-red-600 py-12">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p class="text-lg">${message}</p>
        </div>
    `;
}

// 事件监听
document.getElementById('searchBtn').addEventListener('click', searchLogs);
document.getElementById('statsBtn').addEventListener('click', showStats);
document.getElementById('indicesBtn').addEventListener('click', showIndices);
document.getElementById('searchQuery').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') searchLogs();
});

// 初始化
checkElkStatus();
setInterval(checkElkStatus, 30000); // 每30秒检查一次状态

