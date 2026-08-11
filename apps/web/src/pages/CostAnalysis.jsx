import React, { useEffect, useState } from 'react';
import { fetchCostAnalysis } from '../services/api';
import { DollarSign, ShieldCheck } from 'lucide-react';

export function CostAnalysis() {
  const [costData, setCostData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCostAnalysis()
      .then((data) => {
        setCostData(data);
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
        <DollarSign size={24} /> Cost Analysis Across Scale (100K / 1M / 10M)
      </div>
      <p className="page-subtitle">Comparative financial breakdown between low-cost self-hosted Chroma DB and managed cloud vector databases.</p>

      {loading ? (
        <div className="card">Loading cost comparison model...</div>
      ) : (
        <>
          <div className="card">
            <h3 className="card-title">
              <ShieldCheck size={20} /> Infrastructure & Storage Assumptions
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div>
                <span className="stat-label">Embedding Model</span>
                <div style={{ fontWeight: 600 }}>Google text-embedding-004 (768d)</div>
              </div>
              <div>
                <span className="stat-label">Vector Storage Precision</span>
                <div style={{ fontWeight: 600 }}>Float32 (3.07 KB / vector)</div>
              </div>
              <div>
                <span className="stat-label">Index & Metadata Overhead</span>
                <div style={{ fontWeight: 600 }}>1.5x HNSW + 1.4 KB = ~6 KB / vector</div>
              </div>
              <div>
                <span className="stat-label">Pricing Benchmark</span>
                <div style={{ fontWeight: 600 }}>AWS US-East-1 vs Pinecone Cloud</div>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title">Monthly Hosting Cost Comparison Table</h3>
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Scale Scenario</th>
                    <th>Required RAM</th>
                    <th>Self-Hosted Chroma (AWS EC2 + EBS)</th>
                    <th>Managed Cloud DB (Pinecone / Qdrant)</th>
                    <th>Monthly Net Savings</th>
                    <th>Savings %</th>
                  </tr>
                </thead>
                <tbody>
                  {costData.scenarios.map((s) => (
                    <tr key={s.vectors}>
                      <td><strong>{s.scaleLabel}</strong></td>
                      <td>{s.estimatedMemoryGB} GB</td>
                      <td>
                        <strong>${s.ourStore.ourStoreMonthlyCost.toFixed(2)}/mo</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.ourStore.deployment}</div>
                      </td>
                      <td>
                        <strong>${s.managedStore.monthlyCost.toFixed(2)}/mo</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.managedStore.provider}</div>
                      </td>
                      <td><strong style={{ color: 'var(--accent-emerald)', fontSize: '1.05rem' }}>${s.monthlySavings.toFixed(2)}/mo</strong></td>
                      <td><span className="badge badge-green">{s.savingsPercentage.toFixed(1)}% CHEAPER</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title">Architectural Cost Discussion</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.95rem' }}>
              For lightly-queried indices, managed vector databases charge a baseline subscription fee for always-on dedicated compute pods (e.g., $70–$280/month for Pinecone pods), regardless of query volume. By self-hosting ChromaDB on AWS EC2 with gp3 EBS persistence, infrastructure costs remain tightly bounded to raw hardware compute and EBS storage, delivering <strong>54% to 81% cost savings</strong> at scale.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

export default CostAnalysis;
