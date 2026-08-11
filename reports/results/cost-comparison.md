# Problem 1 — Cost Comparison Across Scale

**Pricing Source:** AWS EC2 / EBS On-Demand Pricing vs Pinecone Pod/Serverless Vector DB Pricing (As of August 2026)

## Key Storage & Infrastructure Assumptions
- **Embedding Dimension:** 768
- **Vector Precision:** Float32 (4 bytes/dim) = ~3.07 KB raw vector size
- **Index & Metadata Overhead:** HNSW multiplier 1.5x + 1.4 KB metadata = ~6 KB per stored vector
- **Expected Monthly Query Volume:** 5,00,000 queries
- **Note:** Vector store hosting cost is strictly isolated from embedding and LLM token costs.

## Monthly Cost Comparison Table

| Vector Count | Self-Hosted Store (Chroma) | Managed Vector DB (Pinecone/Qdrant) | Monthly Savings ($) | Savings (%) |
| :--- | :--- | :--- | :--- | :--- |
| **100K Vectors** | $31.96/mo | $70.00/mo | **$38.04/mo** | **54.3%** |
| **1M Vectors** | $129.44/mo | $280.00/mo | **$150.56/mo** | **53.8%** |
| **10M Vectors** | $407.92/mo | $2240.00/mo | **$1832.08/mo** | **81.8%** |

## Infrastructure Details by Scale

### 100K Vectors (0.6 GB Required Index/RAM)
- **Self-Hosted Setup:** Single EC2 t3.medium (2 vCPU, 4GB RAM) + 20GB gp3 EBS ($31.96/mo)
- **Managed Cloud Setup:** Pinecone / Qdrant Managed Cloud (Standard tier, 1 pod equivalent) ($70.00/mo)
- **Net Monthly Savings:** $38.04/mo (54.3% cheaper)

### 1M Vectors (6 GB Required Index/RAM)
- **Self-Hosted Setup:** Single EC2 t3.xlarge (4 vCPU, 16GB RAM) + 100GB gp3 EBS ($129.44/mo)
- **Managed Cloud Setup:** Pinecone / Qdrant Managed Cloud (s1.x1 2-pod cluster) ($280.00/mo)
- **Net Monthly Savings:** $150.56/mo (53.8% cheaper)

### 10M Vectors (60 GB Required Index/RAM)
- **Self-Hosted Setup:** Single EC2 r6i.xlarge (4 vCPU, 64GB RAM) + 500GB gp3 EBS ($407.92/mo)
- **Managed Cloud Setup:** Pinecone / Qdrant Managed Cloud (p1/s1 8-pod dedicated cluster) ($2240.00/mo)
- **Net Monthly Savings:** $1832.08/mo (81.8% cheaper)

