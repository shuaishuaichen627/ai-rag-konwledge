package cn.bugstack.xfg.dev.tech.config;

import io.micrometer.observation.ObservationRegistry;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.memory.InMemoryChatMemory;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.model.function.FunctionCallbackContext;
import org.springframework.ai.ollama.OllamaChatModel;
import org.springframework.ai.ollama.OllamaEmbeddingModel;
import org.springframework.ai.ollama.api.OllamaApi;
import org.springframework.ai.ollama.api.OllamaOptions;
import org.springframework.ai.ollama.management.ModelManagementOptions;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiEmbeddingModel;
import org.springframework.ai.openai.api.OpenAiApi;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.PgVectorStore;
import org.springframework.ai.vectorstore.SimpleVectorStore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.Collections;

/**
 * Spring AI 1.0.0-M4 配置类
 * 使用 Spring Boot Starter 自动配置
 */
@Configuration
public class AiConfig {

    /**
     * 聊天记忆 Bean
     */
    @Bean
    public ChatMemory chatMemory() {
        return new InMemoryChatMemory();
    }

    /**
     * Token 文本分割器
     */
    @Bean
    public TokenTextSplitter tokenTextSplitter() {
        return new TokenTextSplitter();
    }

    /**
     * 简单向量存储（用于测试）
     */
    @Bean
    public SimpleVectorStore simpleVectorStore(EmbeddingModel embeddingModel) {
        return new SimpleVectorStore(embeddingModel);
    }

    /**
     * PgVector 向量存储
     * 根据配置选择使用 Ollama 或 OpenAI 的 Embedding
     */
    @Bean
    public PgVectorStore pgVectorStore(
            @Value("${spring.ai.rag.embed:nomic-embed-text}") String embedModel,
            JdbcTemplate jdbcTemplate,
            EmbeddingModel embeddingModel) {
        return new PgVectorStore(jdbcTemplate, embeddingModel);
    }

    /**
     * Embedding Model Bean
     * 根据配置自动选择 Ollama 或 OpenAI
     */
    @Bean
    public EmbeddingModel embeddingModel(
            @Value("${spring.ai.rag.embed:nomic-embed-text}") String embedModel,
            @Value("${spring.ai.ollama.base-url}") String ollamaBaseUrl,
            @Value("${spring.ai.openai.base-url}") String openaiBaseUrl,
            @Value("${spring.ai.openai.api-key}") String openaiApiKey) {
        
        if ("nomic-embed-text".equalsIgnoreCase(embedModel)) {
            // 使用 Ollama Embedding
            OllamaApi ollamaApi = new OllamaApi(ollamaBaseUrl);
            return new OllamaEmbeddingModel(
                    ollamaApi,
                    OllamaOptions.create().withModel("nomic-embed-text"),ObservationRegistry.NOOP, ModelManagementOptions.builder().build()
            );
        } else {
            // 使用 OpenAI Embedding
            OpenAiApi openAiApi = new OpenAiApi(openaiBaseUrl, openaiApiKey);
            return new OpenAiEmbeddingModel(openAiApi);
        }
    }

    /**
     * Ollama Chat Model Bean
     */
    @Bean
    public OllamaChatModel ollamaChatModel(@Value("${spring.ai.ollama.base-url}") String baseUrl) {
        OllamaApi ollamaApi = new OllamaApi(baseUrl);
        return new OllamaChatModel(ollamaApi, OllamaOptions.create().withModel("deepseek-r1:1.5b"),new FunctionCallbackContext(), Collections.emptyList(),ObservationRegistry.NOOP, ModelManagementOptions.defaults());
    }

    /**
     * OpenAI Chat Model Bean
     */
    @Bean
    public OpenAiChatModel openAiChatModel(
            @Value("${spring.ai.openai.base-url}") String baseUrl,
            @Value("${spring.ai.openai.api-key}") String apiKey) {
        OpenAiApi openAiApi = new OpenAiApi(baseUrl, apiKey);
        return new OpenAiChatModel(openAiApi);
    }
}

