package cn.bugstack.xfg.dev.tech.trigger.http;

//import cn.chenyi.xfg.dev.tech.api.IAiService;
import cn.bugstack.xfg.dev.tech.api.IAiService;
import com.google.common.cache.Cache;
import com.google.common.cache.CacheBuilder;
import jakarta.annotation.Resource;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.document.Document;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.ai.vectorstore.PgVectorStore;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

import static org.springframework.ai.chat.client.advisor.AbstractChatMemoryAdvisor.CHAT_MEMORY_CONVERSATION_ID_KEY;
import static org.springframework.ai.chat.client.advisor.AbstractChatMemoryAdvisor.CHAT_MEMORY_RETRIEVE_SIZE_KEY;

@RestController()
@CrossOrigin("*")
@RequestMapping("/api/v1/openai/")
public class OpenAiController implements IAiService {

    @Resource
    private OpenAiChatModel openAiChatModel;
    
    @Resource
    private PgVectorStore pgVectorStore;

    @Resource
    private ChatMemory chatMemory;

    // 用于存储每个会话的暂停状态
    private final Cache<String, Boolean> pauseCache = CacheBuilder.newBuilder()
            .expireAfterWrite(1, TimeUnit.HOURS)
            .build();

    @RequestMapping(value = "generate", method = RequestMethod.GET)
    @Override
    public ChatResponse generate(@RequestParam("model") String model, @RequestParam("message") String message) {
        return openAiChatModel.call(new Prompt(
                message,
                OpenAiChatOptions.builder()
                        .withModel(model)
                        .build()
        ));
    }

    /**
     * curl http://localhost:8090/api/v1/openai/generate_stream?model=gpt-4o&message=1+1&conversationId=123
     */
    @RequestMapping(value = "generate_stream", method = RequestMethod.GET)
    @Override
    public Flux<ChatResponse> generateStream(
            @RequestParam("model") String model,
            @RequestParam("message") String message,
            @RequestParam(value = "conversationId", required = false, defaultValue = "default") String conversationId) {

        pauseCache.put(conversationId, false);

        return ChatClient.create(openAiChatModel).prompt()
                .user(message)
                .advisors(new MessageChatMemoryAdvisor(chatMemory))
                .options(OpenAiChatOptions.builder().withModel(model).build())
                .advisors(advisorSpec -> advisorSpec
                        .param(CHAT_MEMORY_CONVERSATION_ID_KEY, conversationId)
                        .param(CHAT_MEMORY_RETRIEVE_SIZE_KEY, 10))
                .stream()
                .chatResponse()
                .takeWhile(response -> {
                    Boolean isPaused = pauseCache.getIfPresent(conversationId);
                    return isPaused == null || !isPaused;
                });
    }

    @RequestMapping(value = "generate_stream_rag", method = RequestMethod.GET)
    @Override
    public Flux<ChatResponse> generateStreamRag(
            @RequestParam("model") String model,
            @RequestParam("ragTag") String ragTag,
            @RequestParam("message") String message,
            @RequestParam(value = "conversationId", required = false, defaultValue = "default") String conversationId) {

        pauseCache.put(conversationId, false);

        // 指定文档搜索
        SearchRequest request = SearchRequest.query(message)
                .withTopK(5)
                .withFilterExpression("knowledge == '" + ragTag + "'");

        List<Document> documents = pgVectorStore.similaritySearch(request);
        
        // 打印日志，帮助调试
        System.out.println("=== RAG 检索信息 ===");
        System.out.println("知识库标签: " + ragTag);
        System.out.println("用户问题: " + message);
        System.out.println("检索到的文档数量: " + documents.size());
        
        if (documents.isEmpty()) {
            System.out.println("警告：未找到相关文档！");
            // 如果没有找到文档，直接返回普通对话
            return ChatClient.create(openAiChatModel).prompt()
                    .user("知识库中没有找到相关信息。用户问题：" + message)
                    .advisors(new MessageChatMemoryAdvisor(chatMemory))
                    .options(OpenAiChatOptions.builder().withModel(model).build())
                    .advisors(advisorSpec -> advisorSpec
                            .param(CHAT_MEMORY_CONVERSATION_ID_KEY, conversationId)
                            .param(CHAT_MEMORY_RETRIEVE_SIZE_KEY, 10))
                    .stream()
                    .chatResponse()
                    .takeWhile(response -> {
                        Boolean isPaused = pauseCache.getIfPresent(conversationId);
                        return isPaused == null || !isPaused;
                    });
        }
        
        String documentCollectors = documents.stream()
                .map(Document::getContent)
                .collect(Collectors.joining("\n\n---\n\n"));
        
        System.out.println("检索到的文档内容预览: " + documentCollectors.substring(0, Math.min(200, documentCollectors.length())) + "...");
        System.out.println("===================");

        String SYSTEM_PROMPT = """
                你是一个专业的助手。请根据以下提供的文档内容来回答用户的问题。
                
                重要规则：
                1. 只使用文档中的信息来回答问题
                2. 如果文档中没有相关信息，请明确告诉用户
                3. 回答必须使用中文
                4. 不要编造文档中没有的信息
                
                文档内容：
                {documents}
                """;

        return ChatClient.create(openAiChatModel).prompt()
                .user(message)
                .system(sp -> sp.text(SYSTEM_PROMPT).param("documents", documentCollectors))
                .advisors(new MessageChatMemoryAdvisor(chatMemory))
                .options(OpenAiChatOptions.builder().withModel(model).build())
                .advisors(advisorSpec -> advisorSpec
                        .param(CHAT_MEMORY_CONVERSATION_ID_KEY, conversationId)
                        .param(CHAT_MEMORY_RETRIEVE_SIZE_KEY, 10))
                .stream()
                .chatResponse()
                .takeWhile(response -> {
                    Boolean isPaused = pauseCache.getIfPresent(conversationId);
                    return isPaused == null || !isPaused;
                });
    }

    /**
     * 暂停输出
     */
    @RequestMapping(value = "pause", method = RequestMethod.POST)
    public void pauseGeneration(@RequestParam("conversationId") String conversationId) {
        pauseCache.put(conversationId, true);
    }

    /**
     * 清除会话记忆
     */
    @RequestMapping(value = "clear_memory", method = RequestMethod.POST)
    public void clearMemory(@RequestParam("conversationId") String conversationId) {
        chatMemory.clear(conversationId);
    }

}