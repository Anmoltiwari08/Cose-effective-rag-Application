export class VectorStore {
  async connect() {
    throw new Error('Method connect() must be implemented');
  }

  async healthCheck() {
    throw new Error('Method healthCheck() must be implemented');
  }

  async upsert({ ids, embeddings, documents, metadatas }) {
    throw new Error('Method upsert() must be implemented');
  }

  async query({ queryEmbedding, topK, filter }) {
    throw new Error('Method query() must be implemented');
  }

  async count() {
    throw new Error('Method count() must be implemented');
  }

  async reset() {
    throw new Error('Method reset() must be implemented');
  }
}

export default VectorStore;
