import { describe, it, expect } from 'vitest';
import {
  calculateRecallAtK,
  calculateMRR,
  calculateNDCGAtK,
  calculateContextPrecision,
} from '../../src/services/evaluation/retrievalMetrics.js';

describe('Retrieval IR Metrics (Hand-Calculated Verification)', () => {
  it('Recall@k / Hit Rate: returns 1.0 when at least one relevant chunk is retrieved', () => {
    const cases = [
      { retrievedChunkIds: ['c1', 'c2', 'c3'], relevantChunkIds: ['c2'] }, // Hit
      { retrievedChunkIds: ['c4', 'c5', 'c6'], relevantChunkIds: ['c6'] }, // Hit
    ];
    const res = calculateRecallAtK(cases, 3);
    expect(res.value).toBe(1.0);
    expect(res.hits).toBe(2);
  });

  it('Recall@k / Hit Rate: returns 0.5 when 1 out of 2 queries misses relevant chunk', () => {
    const cases = [
      { retrievedChunkIds: ['c1', 'c2'], relevantChunkIds: ['c1'] }, // Hit
      { retrievedChunkIds: ['c3', 'c4'], relevantChunkIds: ['c99'] }, // Miss
    ];
    const res = calculateRecallAtK(cases, 2);
    expect(res.value).toBe(0.5);
    expect(res.hits).toBe(1);
  });

  it('MRR: calculates 1 / rank of first relevant result', () => {
    // Q1: first relevant at rank 1 -> RR = 1/1 = 1.0
    // Q2: first relevant at rank 2 -> RR = 1/2 = 0.5
    // Mean = (1.0 + 0.5) / 2 = 0.75
    const cases = [
      { retrievedChunkIds: ['c1', 'c2', 'c3'], relevantChunkIds: ['c1'] },
      { retrievedChunkIds: ['c4', 'c5', 'c6'], relevantChunkIds: ['c5'] },
    ];
    const res = calculateMRR(cases);
    expect(res.value).toBe(0.75);
  });

  it('nDCG@k: calculates graded relevance correctly against ideal DCG', () => {
    // Single query, retrieved: ['c1', 'c2'], graded: { c1: 3, c2: 0 }
    // DCG = (2^3 - 1)/log2(2) + (2^0 - 1)/log2(3) = 7/1 + 0 = 7.0
    // IDCG = 7.0 -> nDCG = 1.0
    const cases = [
      {
        retrievedChunkIds: ['c1', 'c2'],
        gradedRelevanceMap: { c1: 3, c2: 0 },
      },
    ];
    const res = calculateNDCGAtK(cases, 2);
    expect(res.value).toBe(1.0);
  });

  it('Context Precision: computes proportion of relevant chunks in top-k', () => {
    // Top-4 retrieved, 2 relevant -> Precision = 2/4 = 0.5
    const cases = [
      {
        retrievedChunkIds: ['c1', 'c2', 'c3', 'c4'],
        relevantChunkIds: ['c1', 'c3'],
      },
    ];
    const res = calculateContextPrecision(cases, 4);
    expect(res.value).toBe(0.5);
  });
});
