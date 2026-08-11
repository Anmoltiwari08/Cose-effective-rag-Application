import React, { useState } from 'react';
import { runBenchmark } from '../services/api';
import { Zap, Play } from 'lucide-react';

export function Benchmark() {
  const [loading, setLoading] = useState(false);
  const [benchmarkResult, setBenchmarkResult] = useState(null);

  const handleRunBenchmark = async () => {
    setLoading(true);
    try {
      const data = await runBenchmark();
      setBenchmarkResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-title">
        <Zap size={24} /> Latency Benchmarking
      </div>
      <p className="page-subtitle">Measure retrieval-only p50 and p95 latency across vector search iterations.</p>

      <div className="card">
        <button className="btn btn-primary" onClick={handleRunBenchmark} disabled={loading}>
          <Play size={16} /> {loading ? 'Benchmarking Latency...' : 'Run Retrieval Latency Benchmark'}
        </button>
      </div>

      {benchmarkResult && (
        <div className="card">
          <h3 className="card-title">Retrieval Latency Benchmark Results</h3>

          <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="stat-card">
              <span className="stat-label">Retrieval p50</span>
              <span className="stat-value" style={{ color: 'var(--accent-emerald)' }}>{benchmarkResult.stats.p50} ms</span>
              <span className="stat-desc">Median Vector Search Time</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Retrieval p95</span>
              <span className="stat-value" style={{ color: 'var(--accent-amber)' }}>{benchmarkResult.stats.p95} ms</span>
              <span className="stat-desc">95th Percentile Latency</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Mean Latency</span>
              <span className="stat-value">{benchmarkResult.stats.mean} ms</span>
              <span className="stat-desc">Average across queries</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Total Queries</span>
              <span className="stat-value">{benchmarkResult.queriesTested}</span>
              <span className="stat-desc">Iterations evaluated</span>
            </div>
          </div>

          <div className="code-block">
            {`[Benchmark Config]
Corpus Vector Count : ${benchmarkResult.corpusVectorCount}
Top-K Search        : ${benchmarkResult.topK}
Chunk Size / Overlap: ${benchmarkResult.chunkSize} / ${benchmarkResult.chunkOverlap}
Minimum Latency     : ${benchmarkResult.stats.min} ms
Maximum Latency     : ${benchmarkResult.stats.max} ms
p50 Vector Search   : ${benchmarkResult.stats.p50} ms
p95 Vector Search   : ${benchmarkResult.stats.p95} ms`}
          </div>
        </div>
      )}
    </div>
  );
}

export default Benchmark;
