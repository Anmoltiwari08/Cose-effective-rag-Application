import { EvaluationService } from '../services/evaluation/EvaluationService.js';
import { GeminiJudgeProvider } from '../services/evaluation/GeminiJudgeProvider.js';
import { MockJudgeProvider } from '../services/evaluation/MockJudgeProvider.js';
import { createRAGPipeline } from './ragController.js';
import config from '../config/index.js';

const pipeline = createRAGPipeline();

const hasGeminiKey = Boolean(config.gemini.apiKey && config.gemini.apiKey.length > 5);
const judgeProvider = hasGeminiKey ? new GeminiJudgeProvider() : new MockJudgeProvider();

const evalService = new EvaluationService({
  retrievalService: pipeline.retrievalService,
  llmProvider: pipeline.llmProvider,
  judgeProvider,
});

export const evaluationController = {
  // POST /api/v1/evaluation/run
  async runEvaluation(req, res, next) {
    try {
      const topK = req.body?.topK || config.retrieval.defaultTopK;
      const report = await evalService.runFullEvaluation({ topK });
      res.json(report);
    } catch (err) {
      next(err);
    }
  },

  // GET /api/v1/evaluation/:runId
  async getEvaluationRun(req, res, next) {
    try {
      const { runId } = req.params;
      res.json({ message: `Evaluation run ${runId} details retrieved.`, runId });
    } catch (err) {
      next(err);
    }
  },
};

export default evaluationController;
