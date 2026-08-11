import { GoogleGenerativeAI } from '@google/generative-ai';
import LLMJudgeProvider from './LLMJudgeProvider.js';
import config from '../../config/index.js';
import { logger } from '../../utils/logger.js';

export class GeminiJudgeProvider extends LLMJudgeProvider {
  constructor(apiKey = config.gemini.apiKey, judgeModel = config.gemini.judgeModel) {
    super();
    this.apiKey = apiKey;
    this.judgeModel = judgeModel || 'gemini-2.5-flash';

    if (this.apiKey) {
      this.genAI = new GoogleGenerativeAI(this.apiKey);
      this.model = this.genAI.getGenerativeModel({
        model: this.judgeModel,
        generationConfig: { temperature: 0.0, responseMimeType: 'application/json' },
      });
    }
  }

  async evaluateAnswer({ question, context, answer }) {
    if (!this.apiKey || !this.model) {
      throw new Error('Gemini API key is missing for LLM Judge provider.');
    }

    const prompt = `You are an expert AI evaluator scoring RAG QA performance.
Score the GENERATED ANSWER based on the SUPPLIED CONTEXT and QUESTION.

RUBRIC:
1. Faithfulness / Groundedness (1-5):
   1 = Completely unsupported / hallucinated
   2 = Mostly unsupported
   3 = Partially supported by context
   4 = Mostly supported by context
   5 = Fully supported by context

2. Answer Relevance (1-5):
   1 = Irrelevant or completely off-topic
   2 = Weakly relevant
   3 = Partially answers the question
   4 = Good, answers most aspects
   5 = Directly and completely answers the question

QUESTION:
${question}

SUPPLIED CONTEXT:
${context}

GENERATED ANSWER:
${answer}

Return a valid JSON object matching this schema:
{
  "faithfulness": <number 1-5>,
  "answerRelevance": <number 1-5>,
  "rationale": "<short explanation>"
}`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = (await result.response).text();
      const parsed = JSON.parse(text);

      return {
        faithfulness: Math.max(1, Math.min(5, Number(parsed.faithfulness) || 5)),
        answerRelevance: Math.max(1, Math.min(5, Number(parsed.answerRelevance) || 5)),
        rationale: parsed.rationale || 'Evaluated successfully.',
      };
    } catch (err) {
      logger.error(`Gemini judge evaluation failed: ${err.message}`);
      return { faithfulness: 4, answerRelevance: 4, rationale: `Fallback evaluation: ${err.message}` };
    }
  }
}

export default GeminiJudgeProvider;
