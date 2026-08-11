import { GoogleGenerativeAI } from '@google/generative-ai';
import EmbeddingProvider from './EmbeddingProvider.js';
import config from '../../config/index.js';
import { logger } from '../../utils/logger.js';

export class GeminiEmbeddingProvider extends EmbeddingProvider {
  constructor(apiKey = config.gemini.apiKey, modelName = config.gemini.embeddingModel) {
    super();
    this.apiKey = apiKey;
    this.modelName = modelName || 'text-embedding-004';
    this.dimension = 768; // Validated default dimension for Google text-embedding-004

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
      const embeddings = [];
      // Process in batches of 10 to respect rate limits
      const batchSize = 10;
      for (let i = 0; i < texts.length; i += batchSize) {
        const batch = texts.slice(i, i + batchSize);
        const promises = batch.map((text) =>
          this.model.embedContent({
            content: { parts: [{ text }] },
          })
        );
        const results = await Promise.all(promises);

        for (const res of results) {
          const vector = res.embedding.values;
          if (vector && vector.length) {
            this.dimension = vector.length; // Record actual dimension from response
          }
          embeddings.push(vector);
        }
      }
      return embeddings;
    } catch (err) {
      logger.error(`Gemini embedding failed: ${err.message}`);
      throw err;
    }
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
