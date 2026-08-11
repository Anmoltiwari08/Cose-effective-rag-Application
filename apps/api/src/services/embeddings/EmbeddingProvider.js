export class EmbeddingProvider {
  /**
   * Embeds multiple text strings into vectors.
   * @param {string[]} texts
   * @returns {Promise<number[][]>} Matrix of embedding vectors
   */
  async embedDocuments(texts) {
    throw new Error('Method embedDocuments() must be implemented');
  }

  /**
   * Embeds a single query string into a vector.
   * @param {string} text
   * @returns {Promise<number[]>} Single embedding vector
   */
  async embedQuery(text) {
    throw new Error('Method embedQuery() must be implemented');
  }

  getModelName() {
    throw new Error('Method getModelName() must be implemented');
  }

  getDimension() {
    throw new Error('Method getDimension() must be implemented');
  }
}

export default EmbeddingProvider;
