import { ChromaClient } from 'chromadb';
import VectorStore from './VectorStore.js';
import config from '../../config/index.js';
import { logger } from '../../utils/logger.js';

export class ChromaVectorStore extends VectorStore {
  constructor(options = {}) {
    super();
    this.host = options.host || config.chroma.host;
    this.port = options.port || config.chroma.port;
    this.collectionName = options.collection || config.chroma.collection;
    this.client = new ChromaClient({ path: `http://${this.host}:${this.port}` });
    this.collection = null;
    this.isConnected = false;
  }

  async connect() {
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('ChromaDB connection timeout (1500ms)')), 1500)
      );
      const connectPromise = this.client.getOrCreateCollection({
        name: this.collectionName,
        metadata: { 'hnsw:space': 'cosine' },
      });
      this.collection = await Promise.race([connectPromise, timeoutPromise]);
      this.isConnected = true;
      logger.info(`Connected to ChromaDB collection: ${this.collectionName}`);
      return true;
    } catch (err) {
      this.isConnected = false;
      logger.warn(`ChromaDB connection unavailable at http://${this.host}:${this.port}: ${err.message}`);
      return false;
    }
  }

  async healthCheck() {
    try {
      const heartbeat = await this.client.heartbeat();
      return { status: 'healthy', heartbeat };
    } catch (err) {
      return { status: 'unhealthy', error: err.message };
    }
  }

  async upsert({ ids, embeddings, documents, metadatas }) {
    if (!this.collection) {
      const connected = await this.connect();
      if (!connected) throw new Error('ChromaDB collection is not connected.');
    }

    // Chroma DB upsert guarantees idempotent insertion with deterministic chunk IDs
    await this.collection.upsert({
      ids,
      embeddings,
      documents,
      metadatas,
    });
  }

  async query({ queryEmbedding, topK = 5, filter = null }) {
    if (!this.collection) {
      const connected = await this.connect();
      if (!connected) throw new Error('ChromaDB collection is not connected.');
    }

    const queryParams = {
      queryEmbeddings: [queryEmbedding],
      nResults: topK,
    };

    // Format metadata filter if provided
    if (filter && Object.keys(filter).length > 0) {
      const whereFilter = {};
      for (const [key, value] of Object.entries(filter)) {
        if (value !== undefined && value !== null && value !== '') {
          whereFilter[key] = value;
        }
      }
      if (Object.keys(whereFilter).length > 0) {
        queryParams.where = whereFilter;
      }
    }

    const results = await this.collection.query(queryParams);

    // Format query results
    const formatted = [];
    if (results && results.ids && results.ids[0]) {
      const ids = results.ids[0];
      const docs = results.documents[0];
      const metas = results.metadatas[0];
      const distances = results.distances ? results.distances[0] : [];

      for (let i = 0; i < ids.length; i++) {
        // Chroma cosine space distance to similarity: similarity = 1 - distance
        const distance = distances[i] !== undefined ? distances[i] : 0;
        const similarity = Math.max(0, 1 - distance);

        formatted.push({
          chunkId: ids[i],
          text: docs[i],
          metadata: metas[i],
          distance: Math.round(distance * 10000) / 10000,
          similarity: Math.round(similarity * 10000) / 10000,
          rank: i + 1,
        });
      }
    }

    return formatted;
  }

  async count() {
    if (!this.collection) {
      await this.connect();
    }
    if (!this.collection) return 0;
    return await this.collection.count();
  }

  async reset() {
    try {
      if (this.collection) {
        await this.client.deleteCollection({ name: this.collectionName });
      }
      await this.connect();
    } catch (err) {
      logger.warn(`Reset chroma collection warning: ${err.message}`);
    }
  }
}

export default ChromaVectorStore;
