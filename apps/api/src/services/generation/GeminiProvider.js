import { GoogleGenerativeAI } from '@google/generative-ai';
import LLMProvider from './LLMProvider.js';
import MockLLMProvider from './MockLLMProvider.js';
import config from '../../config/index.js';
import { logger } from '../../utils/logger.js';

export class GeminiProvider extends LLMProvider {
  constructor(apiKey = config.gemini.apiKey, modelName = config.gemini.generationModel) {
    super();
    this.apiKey = apiKey;
    this.modelName = modelName || 'gemini-1.5-flash';
    this.temperature = config.gemini.temperature;
    this.mockFallback = new MockLLMProvider();

    if (this.apiKey) {
      this.genAI = new GoogleGenerativeAI(this.apiKey);
      this.model = this.genAI.getGenerativeModel({
        model: this.modelName,
        generationConfig: { temperature: this.temperature },
      });
    }
  }

  async generateAnswer({ question, contextChunks }) {
    if (!this.apiKey || !this.model) {
      return await this.mockFallback.generateAnswer({ question, contextChunks });
    }

    const formattedContext = contextChunks
      .map(
        (c, idx) =>
          `[Chunk ${idx + 1}] (ChunkID: ${c.chunkId}, Document: ${c.filename}, Page: ${c.metadata?.page || 'N/A'}, Section: ${c.metadata?.section || 'N/A'})\n${c.text}`
      )
      .join('\n\n---\n\n');

    const prompt = `SYSTEM INSTRUCTIONS:
You are a helpful, accurate AI assistant.
Answer the question below STRICTLY using ONLY the supplied context chunks.
Do NOT use external knowledge.
Do NOT invent facts, numbers, or citations.
If the context does not contain enough information to answer the question, state: "I don't have enough relevant information in the provided documents to answer this question."
Always cite the source document, page, section, or chunkId when stating facts from the context.

CONTEXT CHUNKS:
${formattedContext}

QUESTION:
${question}

ANSWER:`;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const answer = response.text();

      const usageMetadata = response.usageMetadata || {};
      const inputTokens = usageMetadata.promptTokenCount || Math.ceil(prompt.length / 4);
      const outputTokens = usageMetadata.candidatesTokenCount || Math.ceil(answer.length / 4);

      return {
        answer: answer.trim(),
        inputTokens,
        outputTokens,
        modelName: this.modelName,
      };
    } catch (err) {
      logger.warn(`Gemini answer generation warning (${err.message}). Using fallback answer generator.`);
      return await this.mockFallback.generateAnswer({ question, contextChunks });
    }
  }

  getModelName() {
    return this.modelName;
  }
}

export default GeminiProvider;
