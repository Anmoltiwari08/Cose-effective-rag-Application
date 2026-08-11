/**
 * Calculates Recall@k / Hit Rate across evaluation cases.
 * A question is a hit if at least one retrieved chunk in top-k is in the expected relevant chunk set.
 * @param {Array<{ retrievedChunkIds: string[], relevantChunkIds: string[] }>} cases
 * @param {number} k
 * @returns {Object} { value, k, totalCases, hits }
 */
export function calculateRecallAtK(cases, k = 5) {
  if (!cases || cases.length === 0) return { value: 0, k, totalCases: 0, hits: 0 };

  let hits = 0;
  for (const c of cases) {
    const topKRetrieved = (c.retrievedChunkIds || []).slice(0, k);
    const relevantSet = new Set(c.relevantChunkIds || []);
    const isHit = topKRetrieved.some((id) => relevantSet.has(id));
    if (isHit) hits++;
  }

  const value = Math.round((hits / cases.length) * 10000) / 10000;
  return { value, k, totalCases: cases.length, hits };
}

/**
 * Calculates Mean Reciprocal Rank (MRR) across evaluation cases.
 * Reciprocal rank = 1 / rank_of_first_relevant_result (1-indexed). 0 if no relevant chunk found.
 * @param {Array<{ retrievedChunkIds: string[], relevantChunkIds: string[] }>} cases
 * @returns {Object} { value, totalCases }
 */
export function calculateMRR(cases) {
  if (!cases || cases.length === 0) return { value: 0, totalCases: 0 };

  let sumReciprocalRank = 0;
  for (const c of cases) {
    const retrieved = c.retrievedChunkIds || [];
    const relevantSet = new Set(c.relevantChunkIds || []);

    let rr = 0;
    for (let i = 0; i < retrieved.length; i++) {
      if (relevantSet.has(retrieved[i])) {
        rr = 1 / (i + 1);
        break;
      }
    }
    sumReciprocalRank += rr;
  }

  const value = Math.round((sumReciprocalRank / cases.length) * 10000) / 10000;
  return { value, totalCases: cases.length };
}

/**
 * Calculates Normalized Discounted Cumulative Gain at K (nDCG@k).
 * DCG@k = sum_{i=1}^k ( (2^(rel_i) - 1) / log2(i + 1) )
 * @param {Array<{ retrievedChunkIds: string[], gradedRelevanceMap: Record<string, number> }>} cases
 * @param {number} k
 * @returns {Object} { value, k, totalCases }
 */
export function calculateNDCGAtK(cases, k = 5) {
  if (!cases || cases.length === 0) return { value: 0, k, totalCases: 0 };

  let sumNDCG = 0;

  for (const c of cases) {
    const retrieved = (c.retrievedChunkIds || []).slice(0, k);
    const gradedMap = c.gradedRelevanceMap || {}; // chunkId -> relevance grade (0..3)

    // Compute DCG
    let dcg = 0;
    for (let i = 0; i < retrieved.length; i++) {
      const rel = gradedMap[retrieved[i]] || 0;
      dcg += (Math.pow(2, rel) - 1) / Math.log2(i + 2);
    }

    // Compute IDCG (Ideal DCG)
    const allRelValues = Object.values(gradedMap).sort((a, b) => b - a).slice(0, k);
    let idcg = 0;
    for (let i = 0; i < allRelValues.length; i++) {
      const rel = allRelValues[i];
      idcg += (Math.pow(2, rel) - 1) / Math.log2(i + 2);
    }

    const ndcg = idcg > 0 ? dcg / idcg : 1.0;
    sumNDCG += ndcg;
  }

  const value = Math.round((sumNDCG / cases.length) * 10000) / 10000;
  return { value, k, totalCases: cases.length };
}

/**
 * Calculates Context Precision across evaluation cases.
 * Context Precision = (relevant chunks in top-k) / k
 * @param {Array<{ retrievedChunkIds: string[], relevantChunkIds: string[] }>} cases
 * @param {number} k
 * @returns {Object} { value, k, totalCases }
 */
export function calculateContextPrecision(cases, k = 5) {
  if (!cases || cases.length === 0) return { value: 0, k, totalCases: 0 };

  let sumPrecision = 0;
  for (const c of cases) {
    const retrieved = (c.retrievedChunkIds || []).slice(0, k);
    const relevantSet = new Set(c.relevantChunkIds || []);

    if (retrieved.length === 0) continue;

    let relevantCount = 0;
    for (const id of retrieved) {
      if (relevantSet.has(id)) {
        relevantCount++;
      }
    }

    const precision = relevantCount / retrieved.length;
    sumPrecision += precision;
  }

  const value = Math.round((sumPrecision / cases.length) * 10000) / 10000;
  return { value, k, totalCases: cases.length };
}
