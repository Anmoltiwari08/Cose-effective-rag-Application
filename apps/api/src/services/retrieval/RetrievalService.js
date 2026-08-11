import config from '../../config/index.js';
import { logger } from '../../utils/logger.js';

export class RetrievalService {
  /**
   * @param {Object} opts
   * @param {import('../embeddings/EmbeddingProvider.js').EmbeddingProvider} opts.embeddingProvider
   * @param {import('../vectorStore/VectorStore.js').VectorStore} opts.vectorStore
   */
  constructor({ embeddingProvider, vectorStore }) {
    this.embeddingProvider = embeddingProvider;
    this.vectorStore = vectorStore;
    this.defaultTopK = config.retrieval.defaultTopK; // 5
    this.relevanceThreshold = config.retrieval.relevanceThreshold; // 0.4
  }

  /**
   * Retrieves relevant chunks for a question.
   * @param {Object} params
   * @param {string} params.question
   * @param {number} [params.topK]
   * @param {Object} [params.filters]
   * @returns {Promise<Object>} { results, chunksReturned, embeddingMs, retrievalMs, isRelevant }
   */
  async retrieve({ question, topK = this.defaultTopK, filters = null }) {
    const startEmbedding = Date.now();
    const queryEmbedding = await this.embeddingProvider.embedQuery(question);
    const embeddingMs = Date.now() - startEmbedding;

    const startRetrieval = Date.now();
    const results = await this.vectorStore.query({
      queryEmbedding,
      topK,
      filter: filters,
    });
    const retrievalMs = Date.now() - startRetrieval;

    // Evaluate if top chunk passes relevance threshold
    const topSimilarity = results.length > 0 ? results[0].similarity : 0;
    const isRelevant = results.length > 0 && topSimilarity >= this.relevanceThreshold;

    return {
      results,
      chunksReturned: results.length,
      topSimilarity,
      isRelevant,
      latency: {
        embeddingMs,
        retrievalMs,
      },
    };
  }
}

export default RetrievalService;
