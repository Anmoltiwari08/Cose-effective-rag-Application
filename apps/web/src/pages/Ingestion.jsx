import React, { useState } from 'react';
import { runIngestion, runIdempotencyCheck } from '../services/api';
import { Upload, RefreshCw, CheckCircle2 } from 'lucide-react';

export function Ingestion() {
  const [chunkSize, setChunkSize] = useState(500);
  const [chunkOverlap, setChunkOverlap] = useState(75);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [idempotencyResult, setIdempotencyResult] = useState(null);

  const handleIngest = async () => {
    setLoading(true);
    setResult(null);
    try {
      const data = await runIngestion({ chunkSize: Number(chunkSize), chunkOverlap: Number(chunkOverlap) });
      setResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyIdempotency = async () => {
    setLoading(true);
    setIdempotencyResult(null);
    try {
      const data = await runIdempotencyCheck();
      setIdempotencyResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-title">
        <Upload size={24} /> Corpus Ingestion & Idempotency
      </div>
      <p className="page-subtitle">Configure chunking parameters, trigger vector embedding ingestion, and verify idempotent re-ingestion.</p>

      <div className="card">
        <h3 className="card-title">Chunking Settings & Ingestion Trigger</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <label className="input-label">Chunk Size (Characters)</label>
            <input type="number" className="input-control" value={chunkSize} onChange={(e) => setChunkSize(e.target.value)} />
          </div>
          <div>
            <label className="input-label">Chunk Overlap (Characters)</label>
            <input type="number" className="input-control" value={chunkOverlap} onChange={(e) => setChunkOverlap(e.target.value)} />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-primary" onClick={handleIngest} disabled={loading}>
            <Upload size={16} /> Run Full Corpus Ingestion
          </button>
          <button className="btn btn-secondary" onClick={handleVerifyIdempotency} disabled={loading}>
            <RefreshCw size={16} /> Verify Idempotency (npm run verify:idempotency)
          </button>
        </div>
      </div>

      {result && (
        <div className="card">
          <h3 className="card-title" style={{ color: 'var(--accent-emerald)' }}>
            <CheckCircle2 size={20} /> Ingestion Completed
          </h3>
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">Documents Processed</span>
              <span className="stat-value">{result.documentsProcessed}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Chunks Generated</span>
              <span className="stat-value">{result.totalChunksGenerated}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Vectors Before -> After</span>
              <span className="stat-value">{result.vectorCountBefore} -> {result.vectorCountAfter}</span>
            </div>
          </div>
        </div>
      )}

      {idempotencyResult && (
        <div className="card">
          <h3 className="card-title">Idempotency Verification Result</h3>
          <div className={`badge ${idempotencyResult.idempotent ? 'badge-green' : 'badge-red'}`} style={{ fontSize: '0.9rem', padding: '0.5rem 1rem', marginBottom: '1rem' }}>
            {idempotencyResult.message}
          </div>
          <div className="code-block">
            {`Before Count          : ${idempotencyResult.vectorCountBefore}
Re-Ingested Vector IDs: ${idempotencyResult.reIngestedChunks}
After Count           : ${idempotencyResult.vectorCountAfter}
Idempotency Verified  : ${idempotencyResult.idempotent ? 'TRUE (0 duplicate vectors created)' : 'FALSE'}`}
          </div>
        </div>
      )}
    </div>
  );
}

export default Ingestion;
