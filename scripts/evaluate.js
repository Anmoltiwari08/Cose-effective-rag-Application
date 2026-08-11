import path from 'path';
import { fileURLToPath } from 'url';
import { EvaluationService } from '../apps/api/src/services/evaluation/EvaluationService.js';
import { GeminiJudgeProvider } from '../apps/api/src/services/evaluation/GeminiJudgeProvider.js';
import { MockJudgeProvider } from '../apps/api/src/services/evaluation/MockJudgeProvider.js';
import { createRAGPipeline } from '../apps/api/src/controllers/ragController.js';
import config from '../apps/api/src/config/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log('==================================================');
  console.log('    RAG EVALUATION HARNESS (20 QUESTIONS)');
  console.log('==================================================');

  const pipeline = createRAGPipeline();

  // First ensure corpus is ingested into vector store
  const corpusDir = path.resolve(__dirname, '../data/corpus');
  const docs = await pipeline.ingestionService.loadCorpusDirectory(corpusDir);

  const ids = [];
  const embeddings = [];
  const docTexts = [];
  const metadatas = [];

  for (const doc of docs) {
    const chunks = pipeline.chunkingService.chunkDocument(doc);
    if (chunks.length > 0) {
      const textsToEmbed = chunks.map((c) => c.text);
      const chunkEmbeddings = await pipeline.embeddingProvider.embedDocuments(textsToEmbed);
      for (let i = 0; i < chunks.length; i++) {
        ids.push(chunks[i].chunkId);
        embeddings.push(chunkEmbeddings[i]);
        docTexts.push(chunks[i].text);
        metadatas.push({
          documentId: chunks[i].documentId,
          chunkId: chunks[i].chunkId,
          filename: chunks[i].filename,
          sourceType: chunks[i].sourceType,
          category: chunks[i].category,
          page: chunks[i].page !== null ? chunks[i].page : -1,
          section: chunks[i].section !== null ? chunks[i].section : '',
          documentChecksum: chunks[i].documentChecksum,
        });
      }
    }
  }

  try {
    await pipeline.vectorStore.upsert({ ids, embeddings, documents: docTexts, metadatas });
  } catch (err) {
    await pipeline.memoryStore.upsert({ ids, embeddings, documents: docTexts, metadatas });
    pipeline.vectorStore = pipeline.memoryStore;
    pipeline.retrievalService.vectorStore = pipeline.memoryStore;
  }

  const hasGeminiKey = Boolean(config.gemini.apiKey && config.gemini.apiKey.length > 5);
  const judgeProvider = hasGeminiKey ? new GeminiJudgeProvider() : new MockJudgeProvider();

  const evalService = new EvaluationService({
    retrievalService: pipeline.retrievalService,
    llmProvider: pipeline.llmProvider,
    judgeProvider,
  });

  const report = await evalService.runFullEvaluation();

  console.log('\n==================================================');
  console.log('EVALUATION RESULTS SUMMARY');
  console.log('==================================================');
  console.log(`Recall@${report.topK} / Hit Rate : ${report.metrics.retrieval.recallAtK}`);
  console.log(`MRR                  : ${report.metrics.retrieval.mrr}`);
  console.log(`nDCG@${report.topK}               : ${report.metrics.retrieval.ndcgAtK}`);
  console.log(`Context Precision    : ${report.metrics.retrieval.contextPrecision}`);
  console.log('--------------------------------------------------');
  console.log(`Faithfulness Score   : ${report.metrics.answerQuality.faithfulness} / 5.0`);
  console.log(`Answer Relevance     : ${report.metrics.answerQuality.answerRelevance} / 5.0`);
  console.log('--------------------------------------------------');
  console.log(`Retrieval p50        : ${report.metrics.latency.retrievalP50} ms`);
  console.log(`Retrieval p95        : ${report.metrics.latency.retrievalP95} ms`);
  console.log(`End-to-End p95       : ${report.metrics.latency.endToEndP95} ms`);
  console.log('==================================================\n');
}

main().catch((err) => {
  console.error('Evaluation failed:', err);
  process.exit(1);
});
