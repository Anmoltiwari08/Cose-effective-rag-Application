import React, { useEffect, useState } from 'react';
import { fetchDocuments } from '../services/api';
import { FileText } from 'lucide-react';

export function Documents() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDocuments()
      .then((data) => {
        setDocuments(data.documents || []);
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
        <FileText size={24} /> Corpus Documents
      </div>
      <p className="page-subtitle">Discovered and indexed PDF, HTML, and Markdown corpus documents.</p>

      {loading ? (
        <div className="card">Loading corpus documents...</div>
      ) : (
        <div className="card">
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Document Title / Filename</th>
                  <th>Source Format</th>
                  <th>Category</th>
                  <th>SHA-256 Checksum</th>
                  <th>Metadata Info</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.documentId}>
                    <td>
                      <strong>{doc.title || doc.filename}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{doc.filename}</div>
                    </td>
                    <td>
                      <span className={`badge ${doc.sourceType === 'pdf' ? 'badge-red' : doc.sourceType === 'html' ? 'badge-amber' : 'badge-blue'}`}>
                        {doc.sourceType.toUpperCase()}
                      </span>
                    </td>
                    <td><span className="badge badge-green">{doc.metadata?.category}</span></td>
                    <td><code>{doc.checksum?.substring(0, 16)}...</code></td>
                    <td>
                      {doc.pages?.length ? `${doc.pages.length} Pages` : `${doc.sections?.length || 0} Sections`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default Documents;
