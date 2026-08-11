export class LLMProvider {
  /**
   * Generates a grounded response given a question and context chunks.
   * @param {Object} params
   * @param {string} params.question
   * @param {Array<Object>} params.contextChunks
   * @returns {Promise<Object>} { answer, inputTokens, outputTokens, modelName }
   */
  async generateAnswer({ question, contextChunks }) {
    throw new Error('Method generateAnswer() must be implemented');
  }

  getModelName() {
    throw new Error('Method getModelName() must be implemented');
  }
}

export default LLMProvider;
