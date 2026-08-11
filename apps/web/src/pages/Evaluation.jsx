import React, { useState } from 'react';
import { runEvaluation } from '../services/api';
import { BarChart3, Play } from 'lucide-react';

export function Evaluation() {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);

  const handleRunEvaluation = async () => {
    setLoading(true);
    try {
      const data = await runEvaluation();
      setReport(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-title">
        <BarChart3 size={24} /> Evaluation Harness (20 Questions)
      </div>
      <p className="page-subtitle">Run automated evaluation suite computing IR metrics (Recall@k, MRR, nDCG@k, Context Precision) and LLM judge quality scores.</p>

      <div className="card">
        <button className="btn btn-primary" onClick={handleRunEvaluation} disabled={loading}>
          <Play size={16} /> {loading ? 'Running Evaluation Suite...' : 'Execute Evaluation Harness'}
        </button>
      </div>

      {report && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">Recall@{report.topK} / Hit Rate</span>
              <span className="stat-value" style={{ color: 'var(--accent-emerald)' }}>{report.metrics.retrieval.recallAtK}</span>
              <span className="stat-desc">Proportion of queries with hit in top-{report.topK}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">MRR</span>
              <span className="stat-value" style={{ color: 'var(--accent-primary)' }}>{report.metrics.retrieval.mrr}</span>
              <span className="stat-desc">Mean Reciprocal Rank</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">nDCG@{report.topK}</span>
              <span className="stat-value" style={{ color: 'var(--accent-purple)' }}>{report.metrics.retrieval.ndcgAtK}</span>
              <span className="stat-desc">Graded relevance gain (0-3)</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Context Precision</span>
              <span className="stat-value">{report.metrics.retrieval.contextPrecision}</span>
              <span className="stat-desc">Relevant context density</span>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title">LLM Judge Answer Quality Scores</h3>
            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-label">Faithfulness / Groundedness</span>
                <span className="stat-value">{report.metrics.answerQuality.faithfulness} / 5.0</span>
                <span className="stat-desc">Evaluates lack of hallucinations</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Answer Relevance</span>
                <span className="stat-value">{report.metrics.answerQuality.answerRelevance} / 5.0</span>
                <span className="stat-desc">Directness answering query</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">EM / F1</span>
                <span className="stat-value">{report.metrics.answerQuality.exactMatch}</span>
                <span className="stat-desc">{report.metrics.answerQuality.emF1Note}</span>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title">Evaluation Questions Breakdown ({report.results.length} Cases)</h3>
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Question</th>
                    <th>Category</th>
                    <th>Grounded</th>
                    <th>Faithfulness</th>
                    <th>Relevance</th>
                    <th>Latency</th>
                  </tr>
                </thead>
                <tbody>
                  {report.results.map((r) => (
                    <tr key={r.questionId}>
                      <td><code>{r.questionId}</code></td>
                      <td style={{ maxWidth: '350px' }}>{r.question}</td>
                      <td><span className="badge badge-blue">{r.category}</span></td>
                      <td>
                        <span className={`badge ${r.grounded ? 'badge-green' : 'badge-red'}`}>
                          {r.grounded ? 'TRUE' : 'NO-CONTEXT'}
                        </span>
                      </td>
                      <td><strong>{r.judge.faithfulness} / 5</strong></td>
                      <td><strong>{r.judge.answerRelevance} / 5</strong></td>
                      <td>{r.latencyMs} ms</td>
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

export default Evaluation;
