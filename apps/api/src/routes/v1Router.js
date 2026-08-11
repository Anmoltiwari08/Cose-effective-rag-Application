import { Router } from 'express';
import { ragController } from '../controllers/ragController.js';
import { evaluationController } from '../controllers/evaluationController.js';
import { benchmarkController } from '../controllers/benchmarkController.js';

export const v1Router = Router();

// Health Check
v1Router.get('/health', ragController.health);

// Ingestion & Documents
v1Router.post('/ingest', ragController.ingest);
v1Router.get('/documents', ragController.getDocuments);
v1Router.get('/stats', ragController.getStats);
v1Router.post('/idempotency-check', ragController.idempotencyCheck);

// RAG Query
v1Router.post('/query', ragController.query);

// Evaluation
v1Router.post('/evaluation/run', evaluationController.runEvaluation);
v1Router.get('/evaluation/:runId', evaluationController.getEvaluationRun);

// Benchmark & Cost Analysis
v1Router.post('/benchmark', benchmarkController.runBenchmark);
v1Router.get('/cost-analysis', benchmarkController.getCostAnalysis);

export default v1Router;
