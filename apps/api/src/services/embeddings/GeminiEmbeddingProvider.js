import { GoogleGenerativeAI } from '@google/generative-ai';
import EmbeddingProvider from './EmbeddingProvider.js';
import config from '../../config/index.js';
import { logger } from '../../utils/logger.js';

export class GeminiEmbeddingProvider extends EmbeddingProvider {
  constructor(apiKey = config.gemini.apiKey, modelName = config.gemini.embeddingModel) {
    super();
    this.apiKey = apiKey;
    this.modelName = modelName || 'embedding-001';
    this.dimension = 768;

    if (this.apiKey) {
      this.genAI = new GoogleGenerativeAI(this.apiKey);
      this.model = this.genAI.getGenerativeModel({ model: this.modelName });
    }
  }

  async embedDocuments(texts) {
    if (!this.apiKey || !this.model) {
      throw new Error('Gemini API key is not configured. Cannot perform live embedding.');
    }

    try {
      return await this._embedBatch(this.model, texts);
    } catch (err) {
      // If text-embedding-004 is 404 or not found on this API key, fallback to embedding-001
      if (err.message.includes('404') || err.message.includes('not found') || err.message.includes('not supported')) {
        logger.warn(`Embedding model ${this.modelName} not found on Google API. Falling back to embedding-001...`);
        this.modelName = 'embedding-001';
        const fallbackModel = this.genAI.getGenerativeModel({ model: 'embedding-001' });
        return await this._embedBatch(fallbackModel, texts);
      }
      logger.error(`Gemini embedding failed: ${err.message}`);
      throw err;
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
