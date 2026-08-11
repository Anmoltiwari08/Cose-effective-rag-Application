# Methodology & Cost Modeling — Problem 1: Cost-Efficient RAG Application

## Cost Analysis Methodology
Vector database costs scale primarily with the number of stored vectors due to in-memory HNSW index requirements.

### Storage & RAM Estimation Formulas
1. **Raw Vector Size:**
   $$\text{Raw Bytes} = \text{Dimension} \times 4 \text{ bytes (Float32)}$$
   For 768 dimensions: $768 \times 4 = 3,072 \text{ bytes} \approx 3.07 \text{ KB}$.

2. **HNSW Index Overhead:**
   HNSW graphs introduce ~1.5x memory overhead over raw vector data.

3. **Metadata Storage:**
   Metadata overhead per vector is estimated at ~1.4 KB.

4. **Total Stored Size per Vector:**
   $$\text{Total Size} \approx (3.07 \text{ KB} \times 1.5) + 1.4 \text{ KB} \approx 6.0 \text{ KB per vector}$$

### Cost Comparison Framework
- **Self-Hosted Chroma (AWS EC2 + gp3 EBS):** Single-node instance equipped with sufficient RAM to hold the entire vector index in memory.
- **Managed Vector DB (Pinecone/Qdrant Cloud):** Managed dedicated pods/nodes based on published vendor cloud pricing (August 2026).
- **Scale Scenarios:**
  - 100K vectors: ~0.6 GB RAM -> EC2 t3.medium ($31.96/mo) vs Managed ($70.00/mo) -> 54.3% savings.
  - 1M vectors: ~6 GB RAM -> EC2 t3.xlarge ($129.44/mo) vs Managed ($280.00/mo) -> 53.8% savings.
  - 10M vectors: ~60 GB RAM -> EC2 r6i.xlarge ($407.92/mo) vs Managed ($2,240.00/mo) -> 81.8% savings.
