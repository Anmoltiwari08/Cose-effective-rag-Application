import React from 'react';
import { Database, Search, FileText, Upload, BarChart3, Zap, DollarSign } from 'lucide-react';

export function Navbar({ activeTab, setActiveTab }) {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: Database },
    { id: 'ask', label: 'Ask Question', icon: Search },
    { id: 'documents', label: 'Documents', icon: FileText },
    { id: 'ingestion', label: 'Ingestion', icon: Upload },
    { id: 'evaluation', label: 'Evaluation', icon: BarChart3 },
    { id: 'benchmark', label: 'Benchmark', icon: Zap },
    { id: 'cost', label: 'Cost Analysis', icon: DollarSign },
  ];

  return (
    <nav className="navbar">
      <div className="brand">
        <Database className="brand-icon" size={24} />
        <span>Cost-Efficient RAG</span>
      </div>
      <ul className="nav-links">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <li
              key={tab.id}
              className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <Icon size={16} />
                {tab.label}
              </span>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default Navbar;
