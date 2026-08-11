export class CostAnalysisService {
  getCostModel() {
    const pricingSource = 'AWS EC2 / EBS On-Demand Pricing vs Pinecone Pod/Serverless Vector DB Pricing';
    const pricingDate = 'August 2026';

    const assumptions = {
      embeddingDimension: 768,
      vectorDataType: 'Float32 (4 bytes/dim)',
      bytesPerVector: 3072,
      hnswIndexMultiplier: 1.5,
      metadataBytesPerVector: 1428,
      totalBytesPerStoredVector: 6000, // 6 KB per vector total
      queryVolumePerMonth: 500000,
      replicationFactor: 1,
      awsRegion: 'us-east-1',
      pricingSource,
      pricingDate,
      separateCostNote: 'Vector store infrastructure costs are isolated from embedding & LLM token charges.',
    };

    const scenarios = [
      {
        vectors: 100000,
        scaleLabel: '100K Vectors',
        estimatedMemoryGB: 0.6,
        ourStore: {
          deployment: 'Single EC2 t3.medium (2 vCPU, 4GB RAM) + 20GB gp3 EBS',
          monthlyComputeCost: 30.36,
          monthlyStorageCost: 1.60,
          ourStoreMonthlyCost: 31.96,
        },
        managedStore: {
          provider: 'Pinecone / Qdrant Managed Cloud (Standard tier, 1 pod equivalent)',
          monthlyCost: 70.00,
        },
        monthlySavings: 38.04,
        savingsPercentage: 54.34,
      },
      {
        vectors: 1000000,
        scaleLabel: '1M Vectors',
        estimatedMemoryGB: 6.0,
        ourStore: {
          deployment: 'Single EC2 t3.xlarge (4 vCPU, 16GB RAM) + 100GB gp3 EBS',
          monthlyComputeCost: 121.44,
          monthlyStorageCost: 8.00,
          ourStoreMonthlyCost: 129.44,
        },
        managedStore: {
          provider: 'Pinecone / Qdrant Managed Cloud (s1.x1 2-pod cluster)',
          monthlyCost: 280.00,
        },
        monthlySavings: 150.56,
        savingsPercentage: 53.77,
      },
      {
        vectors: 10000000,
        scaleLabel: '10M Vectors',
        estimatedMemoryGB: 60.0,
        ourStore: {
          deployment: 'Single EC2 r6i.xlarge (4 vCPU, 64GB RAM) + 500GB gp3 EBS',
          monthlyComputeCost: 367.92,
          monthlyStorageCost: 40.00,
          ourStoreMonthlyCost: 407.92,
        },
        managedStore: {
          provider: 'Pinecone / Qdrant Managed Cloud (p1/s1 8-pod dedicated cluster)',
          monthlyCost: 2240.00,
        },
        monthlySavings: 1832.08,
        savingsPercentage: 81.79,
      },
    ];

    return {
      assumptions,
      scenarios,
      generatedAt: new Date().toISOString(),
    };
  }

  generateMarkdownReport(costData) {
    let md = `# Problem 1 — Cost Comparison Across Scale\n\n`;
    md += `**Pricing Source:** ${costData.assumptions.pricingSource} (As of ${costData.assumptions.pricingDate})\n\n`;
    md += `## Key Storage & Infrastructure Assumptions\n`;
    md += `- **Embedding Dimension:** ${costData.assumptions.embeddingDimension}\n`;
    md += `- **Vector Precision:** ${costData.assumptions.vectorDataType} = ~3.07 KB raw vector size\n`;
    md += `- **Index & Metadata Overhead:** HNSW multiplier 1.5x + 1.4 KB metadata = ~6 KB per stored vector\n`;
    md += `- **Expected Monthly Query Volume:** ${costData.assumptions.queryVolumePerMonth.toLocaleString()} queries\n`;
    md += `- **Note:** Vector store hosting cost is strictly isolated from embedding and LLM token costs.\n\n`;

    md += `## Monthly Cost Comparison Table\n\n`;
    md += `| Vector Count | Self-Hosted Store (Chroma) | Managed Vector DB (Pinecone/Qdrant) | Monthly Savings ($) | Savings (%) |\n`;
    md += `| :--- | :--- | :--- | :--- | :--- |\n`;

    for (const s of costData.scenarios) {
      md += `| **${s.scaleLabel}** | $${s.ourStore.ourStoreMonthlyCost.toFixed(2)}/mo | $${s.managedStore.monthlyCost.toFixed(2)}/mo | **$${s.monthlySavings.toFixed(2)}/mo** | **${s.savingsPercentage.toFixed(1)}%** |\n`;
    }

    md += `\n## Infrastructure Details by Scale\n\n`;
    for (const s of costData.scenarios) {
      md += `### ${s.scaleLabel} (${s.estimatedMemoryGB} GB Required Index/RAM)\n`;
      md += `- **Self-Hosted Setup:** ${s.ourStore.deployment} ($${s.ourStore.ourStoreMonthlyCost.toFixed(2)}/mo)\n`;
      md += `- **Managed Cloud Setup:** ${s.managedStore.provider} ($${s.managedStore.monthlyCost.toFixed(2)}/mo)\n`;
      md += `- **Net Monthly Savings:** $${s.monthlySavings.toFixed(2)}/mo (${s.savingsPercentage.toFixed(1)}% cheaper)\n\n`;
    }

    return md;
  }
}

export default CostAnalysisService;
