const API_BASE = '/api/v1';

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/health`);
  return await res.json();
}

export async function runIngestion(options = {}) {
  const res = await fetch(`${API_BASE}/ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
  });
  return await res.json();
}

export async function runQuery({ question, topK = 5, filters = null }) {
  const res = await fetch(`${API_BASE}/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, topK, filters }),
  });
  return await res.json();
}

export async function fetchDocuments() {
  const res = await fetch(`${API_BASE}/documents`);
  return await res.json();
}

export async function runIdempotencyCheck() {
  const res = await fetch(`${API_BASE}/idempotency-check`, {
    method: 'POST',
  });
  return await res.json();
}

export async function runEvaluation() {
  const res = await fetch(`${API_BASE}/evaluation/run`, {
    method: 'POST',
  });
  return await res.json();
}

export async function runBenchmark() {
  const res = await fetch(`${API_BASE}/benchmark`, {
    method: 'POST',
  });
  return await res.json();
}

export async function fetchCostAnalysis() {
  const res = await fetch(`${API_BASE}/cost-analysis`);
  return await res.json();
}
