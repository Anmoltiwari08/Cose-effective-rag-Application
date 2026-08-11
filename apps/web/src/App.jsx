import React, { useState } from 'react';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import AskQuestion from './pages/AskQuestion';
import Documents from './pages/Documents';
import Ingestion from './pages/Ingestion';
import Evaluation from './pages/Evaluation';
import Benchmark from './pages/Benchmark';
import CostAnalysis from './pages/CostAnalysis';

export function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  return (
    <div className="app-container">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="main-content">
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'ask' && <AskQuestion />}
        {activeTab === 'documents' && <Documents />}
        {activeTab === 'ingestion' && <Ingestion />}
        {activeTab === 'evaluation' && <Evaluation />}
        {activeTab === 'benchmark' && <Benchmark />}
        {activeTab === 'cost' && <CostAnalysis />}
      </main>
    </div>
  );
}

export default App;
