import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { IngestionService } from '../services/ingestion/IngestionService.js';
import { ChunkingService } from '../services/chunking/ChunkingService.js';
import { GeminiEmbeddingProvider } from '../services/embeddings/GeminiEmbeddingProvider.js';
import { MockEmbeddingProvider } from '../services/embeddings/MockEmbeddingProvider.js';
import { ChromaVectorStore } from '../services/vectorStore/ChromaVectorStore.js';
import { InMemoryVectorStore } from '../services/vectorStore/InMemoryVectorStore.js';
import { RetrievalService } from '../services/retrieval/RetrievalService.js';
import { GeminiProvider } from '../services/generation/GeminiProvider.js';
import { MockLLMProvider } from '../services/generation/MockLLMProvider.js';
import { CitationService } from '../services/citations/CitationService.js';
import { QueryLogModel, DocumentModel, IngestionRunModel } from '../models/schemas.js';
import config from '../config/index.js';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Factory function to initialize providers dynamically based on API key availability
export function createRAGPipeline() {
  const hasGeminiKey = Boolean(config.gemini.apiKey && config.gemini.apiKey.length > 5);

  const embeddingProvider = hasGeminiKey
    ? new GeminiEmbeddingProvider()
    : new MockEmbeddingProvider();

  const llmProvider = hasGeminiKey
    ? new GeminiProvider()
    : new MockLLMProvider();

  const chromaStore = new ChromaVectorStore();
  const memoryStore = new InMemoryVectorStore();

  // Unified vectorStore adapter that tries Chroma first and falls back to InMemory seamlessly
  const vectorStore = {
    async connect() {
      const ok = await chromaStore.connect();
      return ok ? true : await memoryStore.connect();
    },
    async healthCheck() {
      return chromaStore.isConnected ? await chromaStore.healthCheck() : await memoryStore.healthCheck();
    },
    async upsert(args) {
      if (chromaStore.isConnected) {
        try {
          await chromaStore.upsert(args);
          return;
        } catch (err) {}
      }
      await memoryStore.upsert(args);
    },
    async query(args) {
      if (chromaStore.isConnected) {
        try {
          return await chromaStore.query(args);
        } catch (err) {}
      }
      return await memoryStore.query(args);
    },
    async count() {
      if (chromaStore.isConnected) {
        try {
          return await chromaStore.count();
        } catch (err) {}
      }
      return await memoryStore.count();
    },
    async reset() {
      if (chromaStore.isConnected) {
        try {
          await chromaStore.reset();
        } catch (err) {}
      }
      await memoryStore.reset();
    },
  };

  const retrievalService = new RetrievalService({ embeddingProvider, vectorStore });
  const citationService = new CitationService();
  const ingestionService = new IngestionService();
  const chunkingService = new ChunkingService();

  return {
    embeddingProvider,
    llmProvider,
    vectorStore,
    chromaStore,
    memoryStore,
    retrievalService,
    citationService,
    ingestionService,
    chunkingService,
    isMock: !hasGeminiKey,
  };
}

const pipeline = createRAGPipeline();

export const ragController = {
  // GET /api/v1/health
  async health(req, res, next) {
    try {
      const chromaStatus = await pipeline.vectorStore.healthCheck();
      const count = await pipeline.vectorStore.count();

      res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        embeddingModel: pipeline.embeddingProvider.getModelName(),
        embeddingDimension: pipeline.embeddingProvider.getDimension(),
        generationModel: pipeline.llmProvider.getModelName(),
        vectorStore: chromaStatus,
        vectorCount: count,
        isMockMode: pipeline.isMock,
      });
    } catch (err) {
      next(err);
    }
  },

  // POST /api/v1/ingest
  async ingest(req, res, next) {
    try {
      const chunkSize = req.body?.chunkSize || config.chunking.defaultSize;
      const chunkOverlap = req.body?.chunkOverlap || config.chunking.defaultOverlap;

      const corpusDir = path.resolve(__dirname, '../../../../data/corpus');
      const vectorCountBefore = await pipeline.vectorStore.count();

      const documents = await pipeline.ingestionService.loadCorpusDirectory(corpusDir);

      let totalChunks = 0;
      const ids = [];
      const embeddings = [];
      const docTexts = [];
      const metadatas = [];

      for (const doc of documents) {
        const chunks = pipeline.chunkingService.chunkDocument(doc, { chunkSize, chunkOverlap });

        if (chunks.length > 0) {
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

      // Upsert into vector store (guarantees idempotency)
      if (ids.length > 0) {
        try {
          await pipeline.vectorStore.upsert({
            ids,
            embeddings,
            documents: docTexts,
            metadatas,
          });
        } catch (err) {
          // If Chroma server fails, fallback to memory store
          await pipeline.memoryStore.upsert({ ids, embeddings, documents: docTexts, metadatas });
          pipeline.vectorStore = pipeline.memoryStore;
          pipeline.retrievalService.vectorStore = pipeline.memoryStore;
        }
      }

      const vectorCountAfter = await pipeline.vectorStore.count();
      const isIdempotent = vectorCountBefore > 0 ? vectorCountAfter === vectorCountBefore : true;

      const runId = `ingest_${Date.now()}`;
      if (mongoose.connection.readyState === 1) {
        try {
          await IngestionRunModel.create({
            runId,
            documentCount: documents.length,
            totalChunks,
            vectorCountBefore,
            vectorCountAfter,
            chunkSize,
            chunkOverlap,
            embeddingModel: pipeline.embeddingProvider.getModelName(),
            embeddingDimension: pipeline.embeddingProvider.getDimension(),
            isIdempotent,
          });
        } catch (dbErr) {
          logger.warn(`MongoDB log error: ${dbErr.message}`);
        }
      }

      res.json({
        success: true,
        runId,
        documentsProcessed: documents.length,
        totalChunksGenerated: totalChunks,
        vectorCountBefore,
        vectorCountAfter,
        chunkSize,
        chunkOverlap,
        isIdempotent,
        embeddingModel: pipeline.embeddingProvider.getModelName(),
        embeddingDimension: pipeline.embeddingProvider.getDimension(),
      });
    } catch (err) {
      next(err);
    }
  },

  // POST /api/v1/query
  async query(req, res, next) {
    const startTime = Date.now();
    try {
      const { question, topK = config.retrieval.defaultTopK, filters = null } = req.body || {};

      if (!question || typeof question !== 'string' || question.trim().length === 0) {
        return res.status(400).json({ error: { message: 'Question parameter is required and cannot be empty.' } });
      }

      // 1. Retrieve
      const retrievalRes = await pipeline.retrievalService.retrieve({
        question: question.trim(),
        topK,
        filters,
      });

      let answer = '';
      let grounded = true;
      let citations = [];
      let genModel = pipeline.llmProvider.getModelName();
      let inputTokens = 0;
      let outputTokens = 0;
      let generationMs = 0;

      // 2. Handle Relevance Threshold / No-Context Branch
      if (!retrievalRes.isRelevant) {
        grounded = false;
        answer = "I don't have enough relevant information in the provided documents to answer this question.";
        citations = [];
      } else {
        const startGen = Date.now();
        const genRes = await pipeline.llmProvider.generateAnswer({
          question: question.trim(),
          contextChunks: retrievalRes.results,
        });
        generationMs = Date.now() - startGen;

        answer = genRes.answer;
        inputTokens = genRes.inputTokens;
        outputTokens = genRes.outputTokens;
        citations = pipeline.citationService.extractCitations(retrievalRes.results);
      }

      const totalMs = Date.now() - startTime;
      const queryId = `query_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

      const responsePayload = {
        queryId,
        answer,
        grounded,
        citations,
        retrieval: {
          topK,
          chunksReturned: retrievalRes.chunksReturned,
          topSimilarity: retrievalRes.topSimilarity,
          results: retrievalRes.results,
        },
        usage: {
          inputTokens,
          outputTokens,
        },
        latency: {
          embeddingMs: retrievalRes.latency.embeddingMs,
          retrievalMs: retrievalRes.latency.retrievalMs,
          generationMs,
          totalMs,
        },
      };

      // Per-Query Logging
      logger.query({
        queryId,
        question: question.trim(),
        topK,
        filters,
        retrievalMs: retrievalRes.latency.retrievalMs,
        generationMs,
        totalMs,
        chunks: retrievalRes.chunksReturned,
        inputTokens,
        outputTokens,
        grounded,
      });

      if (mongoose.connection.readyState === 1) {
        try {
          await QueryLogModel.create({
            queryId,
            question: question.trim(),
            topK,
            filters: filters || {},
            retrievedChunks: retrievalRes.results.map((r) => r.chunkId),
            ranking: retrievalRes.results.map((r) => r.rank),
            scores: retrievalRes.results.map((r) => r.similarity),
            chunkCount: retrievalRes.chunksReturned,
            latency: responsePayload.latency,
            embeddingModel: pipeline.embeddingProvider.getModelName(),
            generationModel: genModel,
            usage: responsePayload.usage,
            answer,
            grounded,
            citations,
          });
        } catch (dbErr) {
          // Fallback log
        }
      }

      res.json(responsePayload);
    } catch (err) {
      next(err);
    }
  },

  // POST /api/v1/idempotency-check
  async idempotencyCheck(req, res, next) {
    try {
      const vectorCountBefore = await pipeline.vectorStore.count();

      // Trigger ingestion again
      const corpusDir = path.resolve(__dirname, '../../../../data/corpus');
      const documents = await pipeline.ingestionService.loadCorpusDirectory(corpusDir);

      let totalChunks = 0;
      const ids = [];
      const embeddings = [];
      const docTexts = [];
      const metadatas = [];

      for (const doc of documents) {
        const chunks = pipeline.chunkingService.chunkDocument(doc);
        if (chunks.length > 0) {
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

      await pipeline.vectorStore.upsert({ ids, embeddings, documents: docTexts, metadatas });
      const vectorCountAfter = await pipeline.vectorStore.count();

      const passed = vectorCountBefore === vectorCountAfter;

      res.json({
        idempotent: passed,
        vectorCountBefore,
        reIngestedChunks: totalChunks,
        vectorCountAfter,
        message: passed
          ? 'Idempotency verified: Vector count remained identical after re-ingestion.'
          : 'Idempotency failed: Vector count increased.',
      });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/v1/documents
  async getDocuments(req, res, next) {
    try {
      const corpusDir = path.resolve(__dirname, '../../../../data/corpus');
      const documents = await pipeline.ingestionService.loadCorpusDirectory(corpusDir);
      res.json({ count: documents.length, documents });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/v1/stats
  async getStats(req, res, next) {
    try {
      const vectorCount = await pipeline.vectorStore.count();
      res.json({
        vectorCount,
        chunkSize: config.chunking.defaultSize,
        chunkOverlap: config.chunking.defaultOverlap,
        embeddingModel: pipeline.embeddingProvider.getModelName(),
        embeddingDimension: pipeline.embeddingProvider.getDimension(),
        generationModel: pipeline.llmProvider.getModelName(),
      });
    } catch (err) {
      next(err);
    }
  },
};

export default ragController;
