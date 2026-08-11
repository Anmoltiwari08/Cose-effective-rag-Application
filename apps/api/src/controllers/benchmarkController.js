import { BenchmarkService } from '../services/benchmarking/BenchmarkService.js';
import { CostAnalysisService } from '../services/cost/CostAnalysisService.js';
import { createRAGPipeline } from './ragController.js';

const pipeline = createRAGPipeline();
const benchmarkService = new BenchmarkService({ retrievalService: pipeline.retrievalService });
const costService = new CostAnalysisService();

export const benchmarkController = {
  // POST /api/v1/benchmark
  async runBenchmark(req, res, next) {
    try {
      const iterations = req.body?.iterations || 5;
      const sampleQueries = [
        'What is the paid annual vacation leave policy?',
        'What are the mandatory password complexity requirements?',
        'How many weeks of paid parental leave does AcmeCorp offer?',
        'What is the SLA response time for a SEV-1 incident?',
        'What is the monthly internet reimbursement for remote workers?',
      ];

      const result = await benchmarkService.runBenchmark({
        queries: sampleQueries,
        iterations,
      });

      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // GET /api/v1/cost-analysis
  async getCostAnalysis(req, res, next) {
    try {
      const costData = costService.getCostModel();
      res.json(costData);
    } catch (err) {
      next(err);
    }
  },
};

export default benchmarkController;
