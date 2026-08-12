const API_BASE = '/api/v1';

async function safeFetch(url, options = {}) {
  try {
    const res = await fetch(url, options);
    const contentType = res.headers.get('content-type') || '';
    
    if (!res.ok) {
      if (contentType.includes('application/json')) {
        const errorData = await res.json();
        throw new Error(errorData.error?.message || `HTTP Error ${res.status}`);
      }
      throw new Error(`Server returned HTTP ${res.status}. Make sure backend API is running on port 3001.`);
    }
    
    if (contentType.includes('application/json')) {
      return await res.json();
    }
    const text = await res.text();
    return { text };
  } catch (err) {
    if (err.message.includes('Unexpected end') || err.message.includes('JSON')) {
      throw new Error('Cannot connect to backend API server. Make sure "npm run api" is running on port 3001.');
    }
    throw err;
  }
}

export async function fetchHealth() {
  return await safeFetch(`${API_BASE}/health`);
}

export async function runIngestion(options = {}) {
  return await safeFetch(`${API_BASE}/ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
  });
}

export async function runQuery({ question, topK = 5, filters = null }) {
  return await safeFetch(`${API_BASE}/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, topK, filters }),
  });
}

export async function fetchDocuments() {
  return await safeFetch(`${API_BASE}/documents`);
}

export async function runIdempotencyCheck() {
  return await safeFetch(`${API_BASE}/idempotency-check`, {
    method: 'POST',
  });
}

export async function runEvaluation() {
  return await safeFetch(`${API_BASE}/evaluation/run`, {
    method: 'POST',
  });
}

export async function runBenchmark() {
  return await safeFetch(`${API_BASE}/benchmark`, {
    method: 'POST',
  });
}

export async function fetchCostAnalysis() {
  return await safeFetch(`${API_BASE}/cost-analysis`);
}
