import React, { useState } from 'react';
import { runQuery } from '../services/api';
import { Search, Clock, Cpu, FileText, CheckCircle2, XCircle } from 'lucide-react';

export function AskQuestion() {
  const [question, setQuestion] = useState('What are the mandatory password complexity requirements at AcmeCorp?');
  const [topK, setTopK] = useState(5);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const filters = categoryFilter ? { category: categoryFilter } : null;
      const res = await runQuery({ question, topK: Number(topK), filters });
      setResponse(res);
    } catch (err) {
      setError(err.message || 'Query execution failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-title">
        <Search size={24} /> Ask Question (RAG Query Interface)
      </div>
      <p className="page-subtitle">Submit queries with top-K retrieval parameters and category metadata filtering.</p>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label">Question Prompt</label>
            <input
              type="text"
              className="input-control"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. What is the paid annual vacation leave policy?"
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
            <div>
              <label className="input-label">Top-K Retrieval</label>
              <select className="select-control" value={topK} onChange={(e) => setTopK(e.target.value)}>
                <option value={1}>Top 1</option>
                <option value={3}>Top 3</option>
                <option value={5}>Top 5 (Default)</option>
                <option value={10}>Top 10</option>
              </select>
            </div>

            <div>
              <label className="input-label">Metadata Category Filter</label>
              <select className="select-control" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="">All Categories (No Filter)</option>
                <option value="hr">HR Policy</option>
                <option value="security">Security Policy</option>
                <option value="engineering">Engineering</option>
                <option value="benefits">Benefits Guide</option>
                <option value="product">Product & Remote Work</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Retrieving & Generating Answer...' : 'Ask Question'}
          </button>
        </form>
      </div>

      {error && <div className="card" style={{ borderLeft: '4px solid var(--accent-rose)', color: 'var(--accent-rose)' }}>{error}</div>}

      {response && (
        <>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 className="card-title" style={{ margin: 0 }}>Grounded Answer Response</h3>
              <span className={`badge ${response.grounded ? 'badge-green' : 'badge-red'}`}>
                {response.grounded ? (
                  <><CheckCircle2 size={14} /> GROUNDED IN CONTEXT</>
                ) : (
                  <><XCircle size={14} /> NO RELEVANT CONTEXT</>
                )}
              </span>
            </div>

            <div style={{ fontSize: '1.05rem', lineHeight: 1.6, marginBottom: '1.5rem', background: 'rgba(30, 41, 59, 0.4)', padding: '1.25rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)' }}>
              {response.answer}
            </div>

            <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
              <div className="stat-card">
                <span className="stat-label"><Clock size={14} /> Total Latency</span>
                <span className="stat-value">{response.latency.totalMs} ms</span>
                <span className="stat-desc">Embedding: {response.latency.embeddingMs}ms | Ret: {response.latency.retrievalMs}ms | Gen: {response.latency.generationMs}ms</span>
              </div>
              <div className="stat-card">
                <span className="stat-label"><Cpu size={14} /> Token Usage</span>
                <span className="stat-value">{response.usage.inputTokens + response.usage.outputTokens}</span>
                <span className="stat-desc">Input: {response.usage.inputTokens} | Output: {response.usage.outputTokens}</span>
              </div>
              <div className="stat-card">
                <span className="stat-label"><FileText size={14} /> Chunks Retrieved</span>
                <span className="stat-value">{response.retrieval.chunksReturned}</span>
                <span className="stat-desc">Top Similarity: {response.retrieval.topSimilarity}</span>
              </div>
            </div>

            {response.citations && response.citations.length > 0 && (
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>Citations & References:</h4>
                {response.citations.map((c, idx) => (
                  <div key={idx} className="citation-card">
                    <strong>[{c.document}]</strong> ChunkID: <code>{c.chunkId}</code> {c.page && `| Page ${c.page}`} {c.section && `| Section: ${c.section}`}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="card-title">Retrieved Vector Context Chunks</h3>
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Chunk ID</th>
                    <th>Document</th>
                    <th>Category</th>
                    <th>Similarity Score</th>
                    <th>Distance</th>
                    <th>Snippet Preview</th>
                  </tr>
                </thead>
                <tbody>
                  {response.retrieval.results.map((item) => (
                    <tr key={item.chunkId}>
                      <td><strong>#{item.rank}</strong></td>
                      <td><code>{item.chunkId}</code></td>
                      <td>{item.metadata?.filename}</td>
                      <td><span className="badge badge-blue">{item.metadata?.category}</span></td>
                      <td><strong style={{ color: 'var(--accent-emerald)' }}>{item.similarity}</strong></td>
                      <td>{item.distance}</td>
                      <td style={{ maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.text}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default AskQuestion;
