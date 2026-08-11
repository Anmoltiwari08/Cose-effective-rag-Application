import LLMJudgeProvider from './LLMJudgeProvider.js';

export class MockJudgeProvider extends LLMJudgeProvider {
  async evaluateAnswer({ question, context, answer }) {
    if (!answer || answer.includes("don't have enough relevant information")) {
      return {
        faithfulness: 5,
        answerRelevance: 5,
        rationale: 'Correctly triggered no-context branch without hallucinating.',
      };
    }

    const hasContextRef = answer.toLowerCase().includes('based on') || answer.toLowerCase().includes('acmecorp');
    const faithfulness = hasContextRef ? 5 : 4;
    const answerRelevance = answer.length > 20 ? 5 : 4;

    return {
      faithfulness,
      answerRelevance,
      rationale: 'Mock judge score evaluated from grounded answer structure.',
    };
  }
}

export default MockJudgeProvider;
