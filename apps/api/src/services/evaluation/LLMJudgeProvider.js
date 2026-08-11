export class LLMJudgeProvider {
  /**
   * Scores an answer on Faithfulness (1-5) and Answer Relevance (1-5).
   * @param {Object} params
   * @param {string} params.question
   * @param {string} params.context
   * @param {string} params.answer
   * @returns {Promise<Object>} { faithfulness: number, answerRelevance: number, rationale: string }
   */
  async evaluateAnswer({ question, context, answer }) {
    throw new Error('Method evaluateAnswer() must be implemented');
  }
}

export default LLMJudgeProvider;
