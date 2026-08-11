import VectorStore from './VectorStore.js';

export class InMemoryVectorStore extends VectorStore {
  constructor() {
    super();
    this.vectors = new Map(); // chunkId -> { id, embedding, document, metadata }
  }

  async connect() {
    return true;
  }

  async healthCheck() {
    return { status: 'healthy', type: 'in-memory' };
  }

  async upsert({ ids, embeddings, documents, metadatas }) {
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      // Idempotent upsert by chunkId key
      this.vectors.set(id, {
        id,
        embedding: embeddings[i],
        document: documents[i],
        metadata: metadatas[i],
      });
    }
  }

  async query({ queryEmbedding, topK = 5, filter = null }) {
    const candidates = [];

    for (const item of this.vectors.values()) {
      // Check metadata filter
      if (filter && Object.keys(filter).length > 0) {
        let match = true;
        for (const [k, v] of Object.entries(filter)) {
          if (item.metadata[k] !== v) {
            match = false;
            break;
          }
        }
        if (!match) continue;
      }

      // Calculate Cosine Similarity
      const similarity = this.cosineSimilarity(queryEmbedding, item.embedding);
      const distance = 1 - similarity;

      candidates.push({
        chunkId: item.id,
        text: item.document,
        metadata: item.metadata,
        distance: Math.round(distance * 10000) / 10000,
        similarity: Math.round(similarity * 10000) / 10000,
      });
    }

    // Sort by similarity descending
    candidates.sort((a, b) => b.similarity - a.similarity);

    const results = candidates.slice(0, topK);
    return results.map((item, idx) => ({ ...item, rank: idx + 1 }));
  }

  cosineSimilarity(vecA, vecB) {
    if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
    let dot = 0, normA = 0, normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dot += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  async count() {
    return this.vectors.size;
  }

  async reset() {
    this.vectors.clear();
  }
}

export default InMemoryVectorStore;
