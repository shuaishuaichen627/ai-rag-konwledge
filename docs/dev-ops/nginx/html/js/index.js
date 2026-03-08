const chatArea = document.getElementById('chatArea');
const messageInput = document.getElementById('messageInput');
const submitBtn = document.getElementById('submitBtn');
const newChatBtn = document.getElementById('newChatBtn');
const chatList = document.getElementById('chatList');
const welcomeMessage = document.getElementById('welcomeMessage');
const toggleSidebarBtn = document.getElementById('toggleSidebar');
const sidebar = document.getElementById('sidebar');
let currentEventSource = null;
let currentChatId = null;
let elkConnected = false; // ELK 连接状态

// 获取知识库列表和初始化
document.addEventListener('DOMContentLoaded', function() {
    // 获取知识库列表
    const loadRagOptions = () => {
        const ragSelect = document.getElementById('ragSelect');

        fetch('http://localhost:8090/api/v1/rag/query_rag_tag_list')
            .then(response => response.json())
            .then(data => {
                if (data.code === '0000' && data.data) {
                    // 清空现有选项（保留第一个默认选项）
                    while (ragSelect.options.length > 1) {
                        ragSelect.remove(1);
                    }

                    // 添加新选项
                    data.data.forEach(tag => {
                        const option = new Option(`Rag：${tag}`, tag);
                        ragSelect.add(option);
                    });
                }
            })
            .catch(error => {
                console.error('获取知识库列表失败:', error);
            });
    };

    // 初始化加载知识库
    loadRagOptions();
    
    // 检查 ELK MCP 状态
    checkElkMcpStatus();
    
    // 初始化聊天列表和恢复上次的聊天
    updateChatList();
    const savedChatId = localStorage.getItem('currentChatId');
    console.log('页面加载，savedChatId:', savedChatId);
    if (savedChatId && localStorage.getItem(`chat_${savedChatId}`)) {
        console.log('恢复聊天:', savedChatId);
        loadChat(savedChatId);
    } else {
        console.log('没有保存的聊天或聊天数据不存在，显示欢迎消息');
        // 如果没有保存的聊天，显示欢迎消息
        welcomeMessage.style.display = 'flex';
    }
    
    updateSidebarIcon();
    
    // Initial check for mobile devices
    if (window.innerWidth <= 768) {
        sidebar.classList.add('-translate-x-full');
    }
});

function createNewChat() {
    const chatId = Date.now().toString();
    currentChatId = chatId;
    localStorage.setItem('currentChatId', chatId);
    // 修改数据结构为包含name和messages的对象
    localStorage.setItem(`chat_${chatId}`, JSON.stringify({
        name: '新聊天',
        messages: []
    }));
    updateChatList();
    clearChatArea();
    
    // 清除服务器端的会话记忆
    clearServerMemory();
}

function clearServerMemory() {
    if (!currentChatId) return;
    
    const aiModelSelect = document.getElementById('aiModel');
    const aiModelValue = aiModelSelect.value;
    
    fetch(`http://localhost:8090/api/v1/${aiModelValue}/clear_memory?conversationId=${encodeURIComponent(currentChatId)}`, {
        method: 'POST'
    }).catch(error => {
        console.error('清除记忆失败:', error);
    });
}

function deleteChat(chatId) {
    if (confirm('确定要删除这个聊天记录吗？')) {
        localStorage.removeItem(`chat_${chatId}`); // Remove the chat from localStorage
        if (currentChatId === chatId) { // If the current chat is being deleted
            createNewChat(); // Create a new chat
        }
        updateChatList(); // Update the chat list to reflect changes
    }
}

function updateChatList() {
    chatList.innerHTML = '';
    const chats = Object.keys(localStorage)
      .filter(key => key.startsWith('chat_'));

    const currentChatIndex = chats.findIndex(key => key.split('_')[1] === currentChatId);
    if (currentChatIndex!== -1) {
        const currentChat = chats[currentChatIndex];
        chats.splice(currentChatIndex, 1);
        chats.unshift(currentChat);
    }

    chats.forEach(chatKey => {
        let chatData = JSON.parse(localStorage.getItem(chatKey));
        const chatId = chatKey.split('_')[1];

        // 数据迁移：将旧数组格式转换为新对象格式
        if (Array.isArray(chatData)) {
            chatData = {
                name: `聊天 ${new Date(parseInt(chatId)).toLocaleDateString()}`,
                messages: chatData
            };
            localStorage.setItem(chatKey, JSON.stringify(chatData));
        }

        const li = document.createElement('li');
        li.className = `sidebar-item chat-item flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer transition-all duration-200 ${chatId === currentChatId? 'active' : ''}`;
        li.innerHTML = `
            <div class="flex-1 min-w-0">
                <div class="text-sm font-medium text-gray-800 truncate">${chatData.name}</div>
                <div class="text-xs text-gray-500 mt-0.5">${new Date(parseInt(chatId)).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}</div>
            </div>
            <div class="chat-actions flex items-center gap-1 opacity-0 transition-opacity duration-200">
                <button class="p-1.5 hover:bg-gray-200 rounded text-gray-600 transition-colors" onclick="renameChat('${chatId}')" title="重命名">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                    </svg>
                </button>
                <button class="p-1.5 hover:bg-red-100 rounded text-red-600 transition-colors" onclick="deleteChat('${chatId}')" title="删除">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                    </svg>
                </button>
            </div>
        `;
        li.addEventListener('click', (e) => {
            if (!e.target.closest('.chat-actions')) {
                loadChat(chatId);
            }
        });
        li.addEventListener('mouseenter', () => {
            li.querySelector('.chat-actions').classList.remove('opacity-0');
        });
        li.addEventListener('mouseleave', () => {
            li.querySelector('.chat-actions').classList.add('opacity-0');
        });
        chatList.appendChild(li);
    });
}

let currentContextMenu = null;
// 优化后的上下文菜单
function showChatContextMenu(event, chatId) {
    event.stopPropagation();
    closeContextMenu();

    const buttonRect = event.target.closest('button').getBoundingClientRect();
    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.style.position = 'fixed';
    menu.style.left = `${buttonRect.left}px`;
    menu.style.top = `${buttonRect.bottom + 4}px`;

    menu.innerHTML = `
        <div class="context-menu-item" onclick="renameChat('${chatId}')">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
            </svg>
            重命名
        </div>
        <div class="context-menu-item text-red-500" onclick="deleteChat('${chatId}')">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
            删除
        </div>
    `;

    document.body.appendChild(menu);
    currentContextMenu = menu;

    // 点击外部关闭菜单
    setTimeout(() => {
        document.addEventListener('click', closeContextMenu, { once: true });
    });
}

function closeContextMenu() {
    if (currentContextMenu) {
        currentContextMenu.remove();
        currentContextMenu = null;
    }
}

function renameChat(chatId) {
    const chatKey = `chat_${chatId}`;
    const chatData = JSON.parse(localStorage.getItem(chatKey));
    const currentName = chatData.name || `聊天 ${new Date(parseInt(chatId)).toLocaleString()}`;
    const newName = prompt('请输入新的聊天名称', currentName);

    if (newName) {
        chatData.name = newName;
        localStorage.setItem(chatKey, JSON.stringify(chatData));
        updateChatList();
    }
}

function loadChat(chatId) {
    console.log('📂 加载聊天:', chatId);
    currentChatId = chatId;
    localStorage.setItem('currentChatId', chatId);
    
    const chatDataStr = localStorage.getItem(`chat_${chatId}`);
    const chatData = JSON.parse(chatDataStr || '{"name": "新聊天", "messages": []}');
    console.log('📊 聊天数据:', chatData.messages.length, '条消息');
    
    clearChatArea();
    
    if (chatData.messages && chatData.messages.length > 0) {
        chatData.messages.forEach((msg, index) => {
            console.log(`  ${index + 1}. [${msg.isAssistant ? 'AI' : '用户'}] ${msg.content.substring(0, 30)}...`);
            displayMessage(msg.content, msg.isAssistant);
        });
    }
    
    updateChatList();
}

function clearChatArea() {
    chatArea.innerHTML = '';
    welcomeMessage.style.display = 'flex';
}

// 保存消息到 localStorage（不渲染）
function saveMessageToStorage(content, isAssistant) {
    if (!currentChatId) {
        console.error('❌ 无法保存消息：currentChatId 为空');
        return;
    }
    
    const chatData = JSON.parse(localStorage.getItem(`chat_${currentChatId}`) || '{"name": "新聊天", "messages": []}');
    chatData.messages.push({ content, isAssistant });
    localStorage.setItem(`chat_${currentChatId}`, JSON.stringify(chatData));
    console.log(`💾 [${isAssistant ? 'AI' : '用户'}] 消息已保存，总数: ${chatData.messages.length}`);
}

// 在页面显示消息（不保存）
function displayMessage(content, isAssistant) {
    welcomeMessage.style.display = 'none';
    
    const messageWrapper = document.createElement('div');
    messageWrapper.className = `chat-bubble max-w-4xl mx-auto mb-6 ${isAssistant ? '' : 'flex justify-end'}`;

    if (isAssistant) {
        // AI 消息
        const messageDiv = document.createElement('div');
        messageDiv.className = 'ai-message relative group';

        const renderedContent = DOMPurify.sanitize(marked.parse(content));
        
        const messageContainer = document.createElement('div');
        messageContainer.className = 'message-container';
        messageContainer.innerHTML = renderedContent;
        
        messageDiv.appendChild(messageContainer);
        
        // 检查内容是否超过300px
        setTimeout(() => {
            if (messageContainer.scrollHeight > 300) {
                const expandBtn = document.createElement('button');
                expandBtn.className = 'expand-button w-full text-center py-2 text-blue-600 hover:text-blue-700 font-medium text-sm';
                expandBtn.innerHTML = `
                    <div class="flex items-center justify-center gap-1">
                        <span>展开更多</span>
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 expand-icon transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                        </svg>
                    </div>
                `;
                
                expandBtn.onclick = () => {
                    const isExpanded = messageContainer.classList.contains('expanded');
                    if (isExpanded) {
                        messageContainer.classList.remove('expanded');
                        expandBtn.innerHTML = `
                            <div class="flex items-center justify-center gap-1">
                                <span>展开更多</span>
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 expand-icon transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>
                        `;
                    } else {
                        messageContainer.classList.add('expanded');
                        expandBtn.innerHTML = `
                            <div class="flex items-center justify-center gap-1">
                                <span>收起</span>
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 expand-icon transition-transform rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>
                        `;
                    }
                };
                
                messageDiv.appendChild(expandBtn);
            }
        }, 100);

        // 添加复制按钮
        const copyBtn = document.createElement('button');
        copyBtn.className = 'absolute top-3 right-3 p-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs transition-all duration-200 flex items-center gap-1 opacity-0 group-hover:opacity-100';
        copyBtn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <span>复制</span>
        `;
        copyBtn.onclick = () => {
            navigator.clipboard.writeText(content).then(() => {
                copyBtn.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                    </svg>
                    <span class="text-green-600">已复制</span>
                `;
                setTimeout(() => {
                    copyBtn.innerHTML = `
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        <span>复制</span>
                    `;
                }, 2000);
            });
        };
        messageDiv.appendChild(copyBtn);
        
        messageWrapper.appendChild(messageDiv);
    } else {
        // 用户消息
        const messageDiv = document.createElement('div');
        messageDiv.className = 'user-message';
        messageDiv.textContent = content;
        messageWrapper.appendChild(messageDiv);
    }

    chatArea.appendChild(messageWrapper);
    chatArea.scrollTop = chatArea.scrollHeight;
}

function startEventStream(message) {
    if (currentEventSource) {
        currentEventSource.close();
        currentEventSource = null;
    }

    const ragTag = document.getElementById('ragSelect').value;
    const aiModelSelect = document.getElementById('aiModel');
    const aiModelValue = aiModelSelect.value;
    const aiModelModel = aiModelSelect.options[aiModelSelect.selectedIndex].getAttribute('model');

    let url;
    
    // 检查是否是日志查询（如果 ELK 已连接且消息包含日志相关关键词）
    const isLogQuery = elkConnected && (
        message.includes('日志') || 
        message.includes('错误') || 
        message.includes('error') ||
        message.includes('查询') ||
        message.includes('统计') ||
        message.includes('分析')
    );
    
    if (isLogQuery) {
        // 使用 ELK MCP 进行日志分析
        url = `http://localhost:8090/api/v1/elk-mcp/analyze_stream?message=${encodeURIComponent(message)}`;
    } else if (ragTag) {
        url = `http://localhost:8090/api/v1/${aiModelValue}/generate_stream_rag?message=${encodeURIComponent(message)}&ragTag=${encodeURIComponent(ragTag)}&model=${encodeURIComponent(aiModelModel)}&conversationId=${encodeURIComponent(currentChatId)}`;
    } else {
        url = `http://localhost:8090/api/v1/${aiModelValue}/generate_stream?message=${encodeURIComponent(message)}&model=${encodeURIComponent(aiModelModel)}&conversationId=${encodeURIComponent(currentChatId)}`;
    }

    // 立即显示"生成中"提示和停止按钮
    const loadingMessageWrapper = document.createElement('div');
    loadingMessageWrapper.className = 'chat-bubble max-w-4xl mx-auto mb-6';
    loadingMessageWrapper.id = 'loading-message';
    
    const loadingMessageDiv = document.createElement('div');
    loadingMessageDiv.className = 'ai-message relative';
    
    if (isLogQuery) {
        loadingMessageDiv.innerHTML = `
            <div class="flex items-center gap-3 text-gray-500">
                <div class="flex gap-1">
                    <span class="w-2 h-2 bg-green-500 rounded-full animate-bounce" style="animation-delay: 0ms"></span>
                    <span class="w-2 h-2 bg-green-500 rounded-full animate-bounce" style="animation-delay: 150ms"></span>
                    <span class="w-2 h-2 bg-green-500 rounded-full animate-bounce" style="animation-delay: 300ms"></span>
                </div>
                <span>🔍 正在查询日志并分析...</span>
            </div>
        `;
    } else {
        loadingMessageDiv.innerHTML = `
            <div class="flex items-center gap-3 text-gray-500">
                <div class="flex gap-1">
                    <span class="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style="animation-delay: 0ms"></span>
                    <span class="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style="animation-delay: 150ms"></span>
                    <span class="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style="animation-delay: 300ms"></span>
                </div>
                <span>正在生成回答...</span>
            </div>
        `;
    }
    
    loadingMessageWrapper.appendChild(loadingMessageDiv);
    chatArea.appendChild(loadingMessageWrapper);
    chatArea.scrollTop = chatArea.scrollHeight;
    welcomeMessage.style.display = 'none';
    
    // 立即显示停止按钮
    showStopButton();

    currentEventSource = new EventSource(url);
    let accumulatedContent = '';
    let tempMessageDiv = null;
    let hasReceivedData = false;

    currentEventSource.onmessage = function(event) {
        try {
            const data = JSON.parse(event.data);

            if (data.result?.output?.content) {
                const newContent = data.result.output.content;
                accumulatedContent += newContent;

                // 首次收到数据时，移除"生成中"提示，创建真实消息容器
                if (!hasReceivedData) {
                    hasReceivedData = true;
                    const loadingMsg = document.getElementById('loading-message');
                    if (loadingMsg) {
                        loadingMsg.remove();
                    }
                }

                // 创建临时消息容器
                if (!tempMessageDiv) {
                    const messageWrapper = document.createElement('div');
                    messageWrapper.className = 'chat-bubble max-w-4xl mx-auto mb-6';
                    
                    tempMessageDiv = document.createElement('div');
                    tempMessageDiv.className = 'ai-message relative group';
                    
                    const messageContent = document.createElement('div');
                    messageContent.className = 'message-content';
                    
                    tempMessageDiv.appendChild(messageContent);
                    messageWrapper.appendChild(tempMessageDiv);
                    chatArea.appendChild(messageWrapper);
                }

                // 更新消息内容
                const messageContent = tempMessageDiv.querySelector('.message-content');
                messageContent.textContent = accumulatedContent;
                chatArea.scrollTop = chatArea.scrollHeight;
            }

            if (data.result?.output?.properties?.finishReason === 'STOP') {
                currentEventSource.close();
                currentEventSource = null;
                showSubmitButton();

                // 流式传输完成，保存 AI 回答到 localStorage
                const finalContent = accumulatedContent;
                saveMessageToStorage(finalContent, true);
                
                // 更新页面显示（添加 Markdown 渲染和按钮）
                const messageContent = tempMessageDiv.querySelector('.message-content');
                messageContent.innerHTML = DOMPurify.sanitize(marked.parse(finalContent));

                // 检查内容是否超过300px，如果超过则添加展开按钮
                setTimeout(() => {
                    if (messageContent.scrollHeight > 300) {
                        messageContent.classList.add('message-container');
                        
                        const expandBtn = document.createElement('button');
                        expandBtn.className = 'expand-button w-full text-center py-2 text-blue-600 hover:text-blue-700 font-medium text-sm';
                        expandBtn.innerHTML = `
                            <div class="flex items-center justify-center gap-1">
                                <span>展开更多</span>
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 expand-icon transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>
                        `;
                        
                        expandBtn.onclick = () => {
                            const isExpanded = messageContent.classList.contains('expanded');
                            if (isExpanded) {
                                messageContent.classList.remove('expanded');
                                expandBtn.innerHTML = `
                                    <div class="flex items-center justify-center gap-1">
                                        <span>展开更多</span>
                                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 expand-icon transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </div>
                                `;
                            } else {
                                messageContent.classList.add('expanded');
                                expandBtn.innerHTML = `
                                    <div class="flex items-center justify-center gap-1">
                                        <span>收起</span>
                                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 expand-icon transition-transform rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </div>
                                `;
                            }
                        };
                        
                        tempMessageDiv.appendChild(expandBtn);
                    }
                }, 100);

                // 添加复制按钮
                const copyBtn = document.createElement('button');
                copyBtn.className = 'absolute top-3 right-3 p-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs transition-all duration-200 flex items-center gap-1 opacity-0 group-hover:opacity-100';
                copyBtn.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <span>复制</span>
                `;
                copyBtn.onclick = () => {
                    navigator.clipboard.writeText(finalContent).then(() => {
                        copyBtn.innerHTML = `
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                            </svg>
                            <span class="text-green-600">已复制</span>
                        `;
                        setTimeout(() => {
                            copyBtn.innerHTML = `
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                </svg>
                                <span>复制</span>
                            `;
                        }, 2000);
                    });
                };
                tempMessageDiv.appendChild(copyBtn);
            }
        } catch (e) {
            console.error('Error parsing event data:', e);
        }
    };

    currentEventSource.onerror = function(error) {
        console.warn('⚠️ EventSource 连接关闭:', error);
        
        if (currentEventSource) {
            currentEventSource.close();
            currentEventSource = null;
        }
        
        showSubmitButton();
        
        // 如果已经有累积的内容，保存它
        if (accumulatedContent && accumulatedContent.trim().length > 0) {
            console.log('💾 保存已生成的内容 (连接中断)');
            saveMessageToStorage(accumulatedContent, true);
            
            // 更新页面显示
            if (tempMessageDiv) {
                const messageContent = tempMessageDiv.querySelector('.message-content');
                if (messageContent) {
                    messageContent.innerHTML = DOMPurify.sanitize(marked.parse(accumulatedContent));
                }
            }
        } else {
            // 移除"生成中"提示
            const loadingMsg = document.getElementById('loading-message');
            if (loadingMsg) {
                loadingMsg.remove();
            }
            
            // 只有在没有收到任何数据时才显示错误
            if (!hasReceivedData) {
                const errorWrapper = document.createElement('div');
                errorWrapper.className = 'chat-bubble max-w-4xl mx-auto mb-6';
                const errorDiv = document.createElement('div');
                errorDiv.className = 'ai-message relative';
                errorDiv.innerHTML = `
                    <div class="flex items-center gap-2 text-red-600">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>连接失败，请检查后端服务是否运行</span>
                    </div>
                `;
                errorWrapper.appendChild(errorDiv);
                chatArea.appendChild(errorWrapper);
            }
        }
    };
}

submitBtn.addEventListener('click', () => {
    if (currentEventSource) {
        // 正在输出中，点击停止
        stopGeneration();
    } else {
        // 提交按钮被点击
        const message = messageInput.value.trim();
        if (!message) return;

        if (!currentChatId) {
            createNewChat();
        }

        // 1. 保存用户消息到 localStorage
        saveMessageToStorage(message, false);
        
        // 2. 在页面显示用户消息
        displayMessage(message, false);
        
        messageInput.value = '';
        
        // 3. 开始流式输出
        startEventStream(message);
    }
});

function stopGeneration() {
    if (currentEventSource) {
        // 直接关闭连接，不调用后端暂停接口
        currentEventSource.close();
        currentEventSource = null;
        showSubmitButton();
        
        console.log('对话已停止，可以发送新消息');
    }
}

function showStopButton() {
    submitBtn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
        </svg>
        <span class="font-medium">停止</span>
    `;
    submitBtn.className = 'px-6 py-2.5 bg-red-600 text-white rounded-full hover:bg-red-700 flex items-center gap-2 transition-all duration-200 shadow-sm hover:shadow-md';
    submitBtn.disabled = false;
}

function showSubmitButton() {
    submitBtn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
        </svg>
        <span class="font-medium">发送</span>
    `;
    submitBtn.className = 'px-6 py-2.5 bg-blue-600 text-white rounded-full hover:bg-blue-700 flex items-center gap-2 transition-all duration-200 shadow-sm hover:shadow-md';
    submitBtn.disabled = false;
}

messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submitBtn.click();
    }
});

newChatBtn.addEventListener('click', createNewChat);

// 清除记忆按钮事件
document.getElementById('clearMemoryBtn').addEventListener('click', () => {
    if (confirm('确定要清除当前会话的记忆吗？这不会删除聊天记录，只会让AI忘记之前的对话内容。')) {
        clearServerMemory();
        alert('记忆已清除');
    }
});

toggleSidebarBtn.addEventListener('click', () => {
    sidebar.classList.toggle('-translate-x-full');
    updateSidebarIcon();
});

function updateSidebarIcon() {
    const iconPath = document.getElementById('sidebarIconPath');
    if (sidebar.classList.contains('-translate-x-full')) {
        iconPath.setAttribute('d', 'M4 6h16M4 12h4m12 0h-4M4 18h16');
    } else {
        iconPath.setAttribute('d', 'M4 6h16M4 12h16M4 18h16');
    }
}


// Handle window resize for responsive design
window.addEventListener('resize', () => {
    if (window.innerWidth > 768) {
        sidebar.classList.remove('-translate-x-full');
    } else {
        sidebar.classList.add('-translate-x-full');
    }
});

// 上传知识下拉菜单控制
const uploadMenuButton = document.getElementById('uploadMenuButton');
const uploadMenu = document.getElementById('uploadMenu');

// 切换菜单显示
uploadMenuButton.addEventListener('click', (e) => {
    e.stopPropagation();
    uploadMenu.classList.toggle('hidden');
});

// 点击外部区域关闭菜单
document.addEventListener('click', (e) => {
    if (!uploadMenu.contains(e.target) && e.target !== uploadMenuButton) {
        uploadMenu.classList.add('hidden');
    }
});

// 菜单项点击后关闭菜单
document.querySelectorAll('#uploadMenu a').forEach(item => {
    item.addEventListener('click', () => {
        uploadMenu.classList.add('hidden');
    });
});

// ========== ELK MCP 功能 ==========

// ELK 配置弹窗控制
const elkConfigBtn = document.getElementById('elkConfigBtn');
const elkConfigModal = document.getElementById('elkConfigModal');
const closeElkModal = document.getElementById('closeElkModal');
const elkStatusDot = document.getElementById('elkStatusDot');

// 打开 ELK 配置弹窗
elkConfigBtn.addEventListener('click', () => {
    elkConfigModal.classList.remove('hidden');
});

// 关闭弹窗
closeElkModal.addEventListener('click', () => {
    elkConfigModal.classList.add('hidden');
});

// 关闭按钮
document.getElementById('closeElkModalBtn').addEventListener('click', () => {
    elkConfigModal.classList.add('hidden');
});

// 点击背景关闭弹窗
elkConfigModal.addEventListener('click', (e) => {
    if (e.target === elkConfigModal) {
        elkConfigModal.classList.add('hidden');
    }
});

// 检查 ELK MCP 状态
async function checkElkMcpStatus() {
    try {
        const response = await fetch('http://localhost:8090/api/v1/elk-mcp/status');
        const result = await response.json();
        
        if (result.code === '0000' && result.data) {
            elkConnected = result.data.connected;
            updateElkStatus(elkConnected);
        }
    } catch (error) {
        console.error('检查 ELK MCP 状态失败:', error);
        updateElkStatus(false);
    }
}

// 更新 ELK 状态显示
function updateElkStatus(connected) {
    if (connected) {
        elkStatusDot.className = 'w-2 h-2 rounded-full bg-green-500';
        elkConfigBtn.className = 'flex items-center gap-2 px-4 py-2 bg-green-50 hover:bg-green-100 rounded-full transition-all duration-200';
        elkConfigBtn.querySelector('svg').classList.add('text-green-600');
        elkConfigBtn.querySelector('span').classList.add('text-green-600');
    } else {
        elkStatusDot.className = 'w-2 h-2 rounded-full bg-gray-400';
        elkConfigBtn.className = 'flex items-center gap-2 px-4 py-2 hover:bg-gray-100 rounded-full transition-all duration-200';
        elkConfigBtn.querySelector('svg').classList.remove('text-green-600');
        elkConfigBtn.querySelector('span').classList.remove('text-green-600');
    }
}

// 定期检查 ELK MCP 状态
setInterval(checkElkMcpStatus, 30000); // 每30秒检查一次

