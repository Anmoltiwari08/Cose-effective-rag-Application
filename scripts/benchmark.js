import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { BenchmarkService } from '../apps/api/src/services/benchmarking/BenchmarkService.js';
import { createRAGPipeline } from '../apps/api/src/controllers/ragController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log('==================================================');
  console.log('    RETRIEVAL LATENCY BENCHMARK');
  console.log('==================================================');

  const pipeline = createRAGPipeline();

  // Ensure vector store is loaded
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

  const benchmarkService = new BenchmarkService({ retrievalService: pipeline.retrievalService });

  const sampleQueries = [
    'What is the paid annual vacation leave policy for employees with 3 years of service?',
    'What are the mandatory password complexity requirements at AcmeCorp?',
    'How many weeks of paid parental leave does AcmeCorp offer to primary caregivers?',
    'What is the SLA response time for a SEV-1 security incident?',
    'What is the monthly stipend provided to remote employees for internet expenses?',
    'What code review standards must pull requests meet before merging into main?',
    'What mental health support sessions are available through Modern Health?',
    'What compensation is provided for engineers on the rotating on-call roster?',
  ];

  console.log(`[Benchmark] Running 50 iterations over ${sampleQueries.length} sample queries...`);
  const result = await benchmarkService.runBenchmark({
    queries: sampleQueries,
    iterations: 10,
  });

  console.log('\n==================================================');
  console.log('LATENCY BENCHMARK RESULTS');
  console.log('==================================================');
  console.log(`Queries Evaluated : ${result.queriesTested}`);
  console.log(`Corpus Vectors    : ${result.corpusVectorCount}`);
  console.log(`Min Latency       : ${result.stats.min} ms`);
  console.log(`Max Latency       : ${result.stats.max} ms`);
  console.log(`Mean Latency      : ${result.stats.mean} ms`);
  console.log(`p50 Latency       : ${result.stats.p50} ms`);
  console.log(`p95 Latency       : ${result.stats.p95} ms`);
  console.log('==================================================\n');

  const resultsDir = path.resolve(__dirname, '../reports/results');
  if (!fs.existsSync(resultsDir)) {
    fs.mkdirSync(resultsDir, { recursive: true });
  }

  fs.writeFileSync(path.join(resultsDir, 'latency.json'), JSON.stringify(result, null, 2));
  console.log(`Latency results saved to ${path.join(resultsDir, 'latency.json')}`);
}

main().catch((err) => {
  console.error('Benchmark failed:', err);
  process.exit(1);
});
