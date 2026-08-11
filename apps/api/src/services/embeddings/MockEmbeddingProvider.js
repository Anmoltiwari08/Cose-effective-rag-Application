import crypto from 'crypto';
import EmbeddingProvider from './EmbeddingProvider.js';

export class MockEmbeddingProvider extends EmbeddingProvider {
  constructor(dimension = 768) {
    super();
    this.dimension = dimension;
    this.modelName = 'mock-embedding-model-768d';
  }

  /**
   * Generates a semantically-aware deterministic unit vector using TF-IDF style term frequency weighting.
   * @param {string} text
   * @returns {number[]} Vector of length 768
   */
  generateDeterministicVector(text) {
    const vector = new Array(this.dimension).fill(0);
    const cleanText = (text || '').toLowerCase();
    const words = cleanText.split(/\W+/).filter((w) => w.length > 2);

    const stopwords = new Set([
      'what', 'is', 'the', 'a', 'an', 'and', 'or', 'for', 'of', 'to', 'in', 'on',
      'at', 'by', 'with', 'this', 'that', 'are', 'be', 'does', 'do', 'how', 'from',
      'all', 'per', 'any', 'can', 'must', 'has', 'have', 'had', 'not', 'but',
    ]);

    // Count term frequencies
    const tfMap = new Map();
    for (const w of words) {
      if (!stopwords.has(w)) {
        tfMap.set(w, (tfMap.get(w) || 0) + 1);
      }
    }

    // Hash distinct terms into dimensions with sublinear term frequency weighting
    for (const [word, count] of tfMap.entries()) {
      const weight = 1 + Math.log(count);
      const hash = crypto.createHash('md5').update(word).digest();
      const idx1 = hash.readUInt16BE(0) % this.dimension;
      const idx2 = hash.readUInt16BE(2) % this.dimension;
      const idx3 = hash.readUInt16BE(4) % this.dimension;

      vector[idx1] += weight * 2.0;
      vector[idx2] += weight * 1.5;
      vector[idx3] += weight * 1.0;
    }

    // Small zero-centered background noise for orthogonal un-matched queries
    let bgHash = crypto.createHash('sha256').update(cleanText).digest();
    for (let i = 0; i < this.dimension; i++) {
      if (i % 32 === 0 && i > 0) {
        bgHash = crypto.createHash('sha256').update(bgHash).digest();
      }
      vector[i] += ((bgHash[i % 32] / 255) * 2 - 1) * 0.05;
    }

    // Normalize to unit vector
    const magnitude = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
    return vector.map((v) => Math.round((v / magnitude) * 100000) / 100000);
  }

  async embedDocuments(texts) {
    return texts.map((t) => this.generateDeterministicVector(t));
  }

  async embedQuery(text) {
    return this.generateDeterministicVector(text);
  }

  getModelName() {
    return this.modelName;
  }

  getDimension() {
    return this.dimension;
  }
}

export default MockEmbeddingProvider;
