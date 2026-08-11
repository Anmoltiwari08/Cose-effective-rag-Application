import React, { useEffect, useState } from 'react';
import { fetchHealth } from '../services/api';
import { Database, Cpu, Zap, Layers } from 'lucide-react';

export function Dashboard() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHealth()
      .then((data) => {
        setHealth(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  return (
    <div>
      <div className="page-title">
        <Database size={24} /> System Dashboard
      </div>
      <p className="page-subtitle">Real-time status of vector database, cloud AI providers, and corpus indexing.</p>

      {loading ? (
        <div className="card">Loading system health...</div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">Vector Store</span>
              <span className="stat-value">{health?.vectorCount || 0}</span>
              <span className="stat-desc">Vectors in ChromaDB</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Embedding Model</span>
              <span className="stat-value" style={{ fontSize: '1.1rem' }}>
                {health?.embeddingModel}
              </span>
              <span className="stat-desc">{health?.embeddingDimension} Dimensions</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Generation LLM</span>
              <span className="stat-value" style={{ fontSize: '1.1rem' }}>
                {health?.generationModel}
              </span>
              <span className="stat-desc">Cloud AI Provider</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Execution Mode</span>
              <span className="stat-value">
                <span className={`badge ${health?.isMockMode ? 'badge-blue' : 'badge-green'}`}>
                  {health?.isMockMode ? 'MOCK / OFFLINE' : 'LIVE GEMINI'}
                </span>
              </span>
              <span className="stat-desc">API Key Configuration</span>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title">
              <Cpu size={20} /> System Architecture Overview
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.95rem' }}>
              The application uses a cost-efficient architecture combining self-hosted ChromaDB for vector retrieval with Google Gemini cloud models for embeddings and grounded answer generation.
            </p>

            <div className="code-block">
              {`PDF / HTML / Markdown Corpus -> DocumentLoader -> SHA-256 Checksum
-> Configurable Chunker (Size: 500, Overlap: 75)
-> Gemini text-embedding-004 (768d) -> ChromaDB Upsert (Idempotent)
-> Top-K Vector Search + Metadata Filter -> Relevance Threshold Check
-> Gemini 2.5 Flash Grounded Generation -> Structured Citations`}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Dashboard;
