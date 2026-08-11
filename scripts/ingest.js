import path from 'path';
import { fileURLToPath } from 'url';
import { createRAGPipeline } from '../apps/api/src/controllers/ragController.js';
import config from '../apps/api/src/config/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log('==================================================');
  console.log('    RAG CORPUS INGESTION PIPELINE');
  console.log('==================================================');

  const pipeline = createRAGPipeline();
  const corpusDir = path.resolve(__dirname, '../data/corpus');

  const chunkSize = config.chunking.defaultSize;
  const chunkOverlap = config.chunking.defaultOverlap;

  console.log(`[Config] Chunk Size: ${chunkSize} | Overlap: ${chunkOverlap}`);
  console.log(`[Config] Embedding Model: ${pipeline.embeddingProvider.getModelName()} (${pipeline.embeddingProvider.getDimension()}d)`);
  console.log(`[Corpus] Directory: ${corpusDir}\n`);

  const vectorCountBefore = await pipeline.vectorStore.count();
  console.log(`[Status] Vector count BEFORE ingestion: ${vectorCountBefore}`);

  const documents = await pipeline.ingestionService.loadCorpusDirectory(corpusDir);
  console.log(`[Ingest] Discovered ${documents.length} corpus documents:`);

  for (const doc of documents) {
    console.log(`  - [${doc.sourceType.toUpperCase()}] ${doc.filename} (Checksum: ${doc.checksum.substring(0, 10)}..., Category: ${doc.metadata.category})`);
  }

  let totalChunks = 0;
  const ids = [];
  const embeddings = [];
  const docTexts = [];
  const metadatas = [];

  for (const doc of documents) {
    const chunks = pipeline.chunkingService.chunkDocument(doc, { chunkSize, chunkOverlap });
    if (chunks.length > 0) {
      console.log(`\n[Chunking] ${doc.filename} -> ${chunks.length} chunks generated.`);
      const textsToEmbed = chunks.map((c) => c.text);
      const chunkEmbeddings = await pipeline.embeddingProvider.embedDocuments(textsToEmbed);

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        ids.push(chunk.chunkId);
        embeddings.push(chunkEmbeddings[i]);
        docTexts.push(chunk.text);
        metadatas.push({
          documentId: chunk.documentId,
          chunkId: chunk.chunkId,
          filename: chunk.filename,
          sourceType: chunk.sourceType,
          category: chunk.category,
          page: chunk.page !== null ? chunk.page : -1,
          section: chunk.section !== null ? chunk.section : '',
          documentChecksum: chunk.documentChecksum,
        });
      }
      totalChunks += chunks.length;
    }
  }

  console.log(`\n[Upsert] Storing ${totalChunks} vectors into Vector Store...`);
  try {
    await pipeline.vectorStore.upsert({ ids, embeddings, documents: docTexts, metadatas });
  } catch (err) {
    console.warn(`[Chroma Warning] Using in-memory store fallback: ${err.message}`);
    await pipeline.memoryStore.upsert({ ids, embeddings, documents: docTexts, metadatas });
    pipeline.vectorStore = pipeline.memoryStore;
  }

  const vectorCountAfter = await pipeline.vectorStore.count();
  console.log(`\n[Status] Vector count AFTER ingestion: ${vectorCountAfter}`);
  console.log('==================================================');
  console.log('INGESTION COMPLETED SUCCESSFULLY.');
  console.log('==================================================\n');
}

main().catch((err) => {
  console.error('Ingestion failed:', err);
  process.exit(1);
});
