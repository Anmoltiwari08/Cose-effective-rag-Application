import { calculateLatencyStats } from '../../utils/metricsMath.js';
import config from '../../config/index.js';

export class BenchmarkService {
  /**
   * @param {Object} opts
   * @param {import('../retrieval/RetrievalService.js').RetrievalService} opts.retrievalService
   */
  constructor({ retrievalService }) {
    this.retrievalService = retrievalService;
  }

  /**
   * Runs a retrieval-only latency benchmark.
   * @param {Object} params
   * @param {string[]} params.queries
   * @param {number} [params.iterations]
   * @param {number} [params.topK]
   * @returns {Promise<Object>} Benchmark result
   */
  async runBenchmark({ queries, iterations = 10, topK = config.retrieval.defaultTopK }) {
    const latencies = [];
    const vectorCount = await this.retrievalService.vectorStore.count();

    for (let i = 0; i < iterations; i++) {
      for (const queryText of queries) {
        const start = Date.now();
        await this.retrievalService.retrieve({ question: queryText, topK });
        const duration = Date.now() - start;
        latencies.push(duration);
      }
    }

    const stats = calculateLatencyStats(latencies);

    return {
      timestamp: new Date().toISOString(),
      corpusVectorCount: vectorCount,
      topK,
      chunkSize: config.chunking.defaultSize,
      chunkOverlap: config.chunking.defaultOverlap,
      queriesTested: queries.length * iterations,
      stats: {
        count: stats.count,
        min: stats.min,
        max: stats.max,
        mean: stats.mean,
        p50: stats.p50,
        p95: stats.p95,
      },
    };
  }
}

export default BenchmarkService;
