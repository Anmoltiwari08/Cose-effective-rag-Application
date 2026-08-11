import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';

describe('RAG Express API Integration Tests', () => {
  it('GET /api/v1/health returns 200 OK with vector store status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.embeddingModel).toBeDefined();
    expect(res.body.generationModel).toBeDefined();
  });

  it('POST /api/v1/ingest ingests document corpus successfully', async () => {
    const res = await request(app).post('/api/v1/ingest').send({ chunkSize: 500, chunkOverlap: 75 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.documentsProcessed).toBeGreaterThan(0);
    expect(res.body.totalChunksGenerated).toBeGreaterThan(0);
  });

  it('POST /api/v1/query executes RAG pipeline with citations and latency breakdown', async () => {
    const res = await request(app)
      .post('/api/v1/query')
      .send({
        question: 'What is the paid annual vacation leave policy?',
        topK: 5,
        filters: { category: 'hr' },
      });

    expect(res.status).toBe(200);
    expect(res.body.queryId).toBeDefined();
    expect(res.body.answer).toBeDefined();
    expect(res.body.grounded).toBe(true);
    expect(res.body.retrieval.chunksReturned).toBeGreaterThan(0);
    expect(res.body.latency.totalMs).toBeGreaterThan(0);
  });

  it('POST /api/v1/query handles no-context branch for out-of-corpus question', async () => {
    const res = await request(app)
      .post('/api/v1/query')
      .send({
        question: 'What is the official procedure for quantum teleportation of lunar rovers and alien artifacts?',
        topK: 5,
      });

    expect(res.status).toBe(200);
    expect(res.body.grounded).toBe(false);
    expect(res.body.answer).toContain("don't have enough relevant information");
    expect(res.body.citations).toHaveLength(0);
  });

  it('POST /api/v1/idempotency-check verifies vector count unchanged on re-ingest', async () => {
    const res = await request(app).post('/api/v1/idempotency-check');
    expect(res.status).toBe(200);
    expect(res.body.idempotent).toBe(true);
  });

  it('GET /api/v1/cost-analysis returns cost comparison model across scales', async () => {
    const res = await request(app).get('/api/v1/cost-analysis');
    expect(res.status).toBe(200);
    expect(res.body.scenarios).toHaveLength(3);
    expect(res.body.assumptions.embeddingDimension).toBe(768);
  });
});
