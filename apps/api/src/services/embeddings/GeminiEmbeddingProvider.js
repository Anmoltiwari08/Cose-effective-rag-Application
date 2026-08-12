import { GoogleGenerativeAI } from '@google/generative-ai';
import EmbeddingProvider from './EmbeddingProvider.js';
import MockEmbeddingProvider from './MockEmbeddingProvider.js';
import config from '../../config/index.js';
import { logger } from '../../utils/logger.js';

export class GeminiEmbeddingProvider extends EmbeddingProvider {
  constructor(apiKey = config.gemini.apiKey, modelName = config.gemini.embeddingModel) {
    super();
    this.apiKey = apiKey;
    this.modelName = modelName || 'embedding-001';
    this.dimension = 768;
    this.mockFallback = new MockEmbeddingProvider();

    if (this.apiKey) {
      this.genAI = new GoogleGenerativeAI(this.apiKey);
      this.model = this.genAI.getGenerativeModel({ model: this.modelName });
    }
  }

  async embedDocuments(texts) {
    if (!this.apiKey || !this.model) {
      return await this.mockFallback.embedDocuments(texts);
    }

    try {
      return await this._embedBatch(this.model, texts);
    } catch (err) {
      logger.warn(`Gemini embedding warning (${err.message}). Using fallback embedding provider.`);
      return await this.mockFallback.embedDocuments(texts);
    }
  }

  async _embedBatch(modelObj, texts) {
    const embeddings = [];
    const batchSize = 10;
    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const promises = batch.map((text) =>
        modelObj.embedContent(text)
      );
      const results = await Promise.all(promises);

      for (const res of results) {
        const vector = res.embedding.values;
        if (vector && vector.length) {
          this.dimension = vector.length;
        }
        embeddings.push(vector);
      }
    }
    return embeddings;
  }

  async embedQuery(text) {
    const vectors = await this.embedDocuments([text]);
    return vectors[0];
  }

  getModelName() {
    return this.modelName;
  }

  getDimension() {
    return this.dimension;
  }
}

export default GeminiEmbeddingProvider;
