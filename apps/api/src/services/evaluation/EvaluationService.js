import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  calculateRecallAtK,
  calculateMRR,
  calculateNDCGAtK,
  calculateContextPrecision,
} from './retrievalMetrics.js';
import { calculateLatencyStats } from '../../utils/metricsMath.js';
import config from '../../config/index.js';
import { logger } from '../../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class EvaluationService {
  /**
   * @param {Object} opts
   * @param {import('../retrieval/RetrievalService.js').RetrievalService} opts.retrievalService
   * @param {import('../generation/LLMProvider.js').LLMProvider} opts.llmProvider
   * @param {import('./LLMJudgeProvider.js').LLMJudgeProvider} opts.judgeProvider
   */
  constructor({ retrievalService, llmProvider, judgeProvider }) {
    this.retrievalService = retrievalService;
    this.llmProvider = llmProvider;
    this.judgeProvider = judgeProvider;
  }

  async runFullEvaluation(options = {}) {
    const questionsPath = path.resolve(__dirname, '../../../../../data/evaluation/questions.json');
    const groundTruthPath = path.resolve(__dirname, '../../../../../data/evaluation/ground-truth.json');

    const questions = JSON.parse(fs.readFileSync(questionsPath, 'utf-8'));
    const groundTruthList = JSON.parse(fs.readFileSync(groundTruthPath, 'utf-8'));

    const groundTruthMap = new Map(groundTruthList.map((gt) => [gt.questionId, gt]));

    const retrievalCases = [];
    const evaluationResults = [];
    const retrievalLatencies = [];
    const endToEndLatencies = [];

    const topK = options.topK || config.retrieval.defaultTopK;

    logger.info(`Starting evaluation on ${questions.length} questions...`);

    for (const qObj of questions) {
      const gt = groundTruthMap.get(qObj.id);
      const startTime = Date.now();

      // 1. Run Retrieval
      const retrievalRes = await this.retrievalService.retrieve({
        question: qObj.question,
        topK,
        filters: qObj.metadataFilter || null,
      });

      retrievalLatencies.push(retrievalRes.latency.retrievalMs);

      // Match retrieved chunks with ground truth document & section
      const retrievedChunkIds = [];
      const relevantChunkIds = [];
      const gradedRelevanceMap = {};

      for (const chunk of retrievalRes.results) {
        retrievedChunkIds.push(chunk.chunkId);

        let relScore = 0;
        if (gt.expectedDocument && (chunk.filename === gt.expectedDocument || chunk.metadata?.filename === gt.expectedDocument)) {
          relScore = 2;
          if (gt.expectedSection && (chunk.section === gt.expectedSection || chunk.metadata?.section === gt.expectedSection)) {
            relScore = 3;
          }
        }

        // Check keyword presence as secondary relevance criteria
        if (relScore === 0 && gt.keywords) {
          const chunkTextLower = chunk.text.toLowerCase();
          const matchCount = gt.keywords.filter((kw) => chunkTextLower.includes(kw.toLowerCase())).length;
          if (matchCount >= 2) relScore = 2;
          else if (matchCount === 1) relScore = 1;
        }

        if (relScore > 0) {
          relevantChunkIds.push(chunk.chunkId);
          gradedRelevanceMap[chunk.chunkId] = relScore;
        }
      }

      retrievalCases.push({
        questionId: qObj.id,
        retrievedChunkIds,
        relevantChunkIds,
        gradedRelevanceMap,
      });

      // 2. Run LLM Generation (or No-Context Branch)
      let answer = '';
      let grounded = true;

      if (!retrievalRes.isRelevant) {
        answer = "I don't have enough relevant information in the provided documents to answer this question.";
        grounded = false;
      } else {
        const genRes = await this.llmProvider.generateAnswer({
          question: qObj.question,
          contextChunks: retrievalRes.results,
        });
        answer = genRes.answer;
      }

      const totalMs = Date.now() - startTime;
      endToEndLatencies.push(totalMs);

      // 3. Run LLM Judge Evaluation
      const contextText = retrievalRes.results.map((r) => r.text).join('\n---\n');
      const judgeVerdict = await this.judgeProvider.evaluateAnswer({
        question: qObj.question,
        context: contextText,
        answer,
      });

      evaluationResults.push({
        questionId: qObj.id,
        question: qObj.question,
        category: qObj.category,
        retrievedChunkCount: retrievalRes.chunksReturned,
        grounded,
        answer,
        judge: judgeVerdict,
        latencyMs: totalMs,
      });
    }

    // 4. Calculate Aggregate IR Metrics
    const recallAtK = calculateRecallAtK(retrievalCases, topK);
    const mrr = calculateMRR(retrievalCases);
    const ndcgAtK = calculateNDCGAtK(retrievalCases, topK);
    const contextPrecision = calculateContextPrecision(retrievalCases, topK);

    // 5. Calculate Aggregate Answer Quality Scores
    const faithfulnessAvg =
      evaluationResults.reduce((acc, r) => acc + r.judge.faithfulness, 0) / evaluationResults.length;
    const relevanceAvg =
      evaluationResults.reduce((acc, r) => acc + r.judge.answerRelevance, 0) / evaluationResults.length;

    // Latency Statistics
    const retrievalLatencyStats = calculateLatencyStats(retrievalLatencies);
    const endToEndLatencyStats = calculateLatencyStats(endToEndLatencies);

    const report = {
      runId: `eval_${Date.now()}`,
      timestamp: new Date().toISOString(),
      datasetVersion: '1.0.0 (20 fixed questions)',
      chunkSize: config.chunking.defaultSize,
      chunkOverlap: config.chunking.defaultOverlap,
      topK,
      relevanceThreshold: config.retrieval.relevanceThreshold,
      embeddingModel: this.retrievalService.embeddingProvider.getModelName(),
      embeddingDimension: this.retrievalService.embeddingProvider.getDimension(),
      generationModel: this.llmProvider.getModelName(),
      metrics: {
        retrieval: {
          recallAtK: recallAtK.value,
          mrr: mrr.value,
          ndcgAtK: ndcgAtK.value,
          contextPrecision: contextPrecision.value,
          k: topK,
        },
        answerQuality: {
          faithfulness: Math.round(faithfulnessAvg * 100) / 100,
          answerRelevance: Math.round(relevanceAvg * 100) / 100,
          exactMatch: 'N/A',
          f1Score: 'N/A',
          emF1Note: 'EM/F1 are N/A because open-ended generative answers allow semantic paraphrasing. Evaluated via LLM Judge rubrics instead.',
        },
        latency: {
          retrievalP50: retrievalLatencyStats.p50,
          retrievalP95: retrievalLatencyStats.p95,
          endToEndP95: endToEndLatencyStats.p95,
          retrievalMean: retrievalLatencyStats.mean,
        },
      },
      results: evaluationResults,
    };

    this.saveReportArtifacts(report);
    return report;
  }

  saveReportArtifacts(report) {
    const resultsDir = path.resolve(__dirname, '../../../../../reports/results');
    if (!fs.existsSync(resultsDir)) {
      fs.mkdirSync(resultsDir, { recursive: true });
    }

    fs.writeFileSync(path.join(resultsDir, 'evaluation-report.json'), JSON.stringify(report, null, 2));
    fs.writeFileSync(path.join(resultsDir, 'retrieval-metrics.json'), JSON.stringify(report.metrics.retrieval, null, 2));
    fs.writeFileSync(path.join(resultsDir, 'answer-quality.json'), JSON.stringify(report.metrics.answerQuality, null, 2));
    fs.writeFileSync(path.join(resultsDir, 'latency.json'), JSON.stringify(report.metrics.latency, null, 2));

    // Generate Markdown report
    let md = `# Problem 1 — Evaluation Results Report\n\n`;
    md += `**Run ID:** \`${report.runId}\`  \n`;
    md += `**Timestamp:** ${report.timestamp}  \n`;
    md += `**Embedding Model:** \`${report.embeddingModel}\` (${report.embeddingDimension}d)  \n`;
    md += `**Generation Model:** \`${report.generationModel}\`  \n`;
    md += `**Chunk Size / Overlap:** ${report.chunkSize} / ${report.chunkOverlap}  \n`;
    md += `**Top-K:** ${report.topK} | **Relevance Threshold:** ${report.relevanceThreshold}\n\n`;

    md += `## 1. Retrieval Metrics (k = ${report.topK})\n\n`;
    md += `| Metric | Value | Definition / Calculation |\n`;
    md += `| :--- | :--- | :--- |\n`;
    md += `| **Recall@${report.topK} / Hit Rate** | **${report.metrics.retrieval.recallAtK}** | Proportion of queries where at least 1 ground-truth relevant chunk is in top-k |\n`;
    md += `| **MRR** | **${report.metrics.retrieval.mrr}** | Mean Reciprocal Rank (1 / rank of first relevant chunk) |\n`;
    md += `| **nDCG@${report.topK}** | **${report.metrics.retrieval.ndcgAtK}** | Normalized Discounted Cumulative Gain with graded relevance (0-3) |\n`;
    md += `| **Context Precision** | **${report.metrics.retrieval.contextPrecision}** | Proportion of retrieved top-k chunks that are relevant |\n\n`;

    md += `## 2. Answer Quality Evaluation\n\n`;
    md += `| Metric | Score | Evaluator / Method | Notes |\n`;
    md += `| :--- | :--- | :--- | :--- |\n`;
    md += `| **Faithfulness / Groundedness** | **${report.metrics.answerQuality.faithfulness} / 5.0** | LLM Judge Rubric | Measures absence of hallucinations |\n`;
    md += `| **Answer Relevance** | **${report.metrics.answerQuality.answerRelevance} / 5.0** | LLM Judge Rubric | Measures directness of answering the query |\n`;
    md += `| **Exact Match (EM)** | N/A | Gold Answer Match | N/A: Open-ended generative text allows semantic variations |\n`;
    md += `| **F1 Score** | N/A | Gold Answer Match | N/A: Open-ended generative text allows semantic variations |\n\n`;

    md += `## 3. Latency Metrics\n\n`;
    md += `| Metric | Value (ms) | Notes |\n`;
    md += `| :--- | :--- | :--- |\n`;
    md += `| **Retrieval p50** | **${report.metrics.latency.retrievalP50} ms** | Median vector similarity search latency |\n`;
    md += `| **Retrieval p95** | **${report.metrics.latency.retrievalP95} ms** | 95th percentile vector search latency |\n`;
    md += `| **End-to-End p95** | **${report.metrics.latency.endToEndP95} ms** | 95th percentile query including LLM generation |\n`;

    fs.writeFileSync(path.join(resultsDir, 'evaluation-report.md'), md);
    logger.info(`Evaluation artifacts written to ${resultsDir}`);
  }
}

export default EvaluationService;
