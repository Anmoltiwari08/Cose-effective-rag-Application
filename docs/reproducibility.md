# Reproducibility Guide — Problem 1

All results, benchmarks, metrics, and cost comparisons are fully reproducible.

## Execution Checklist

1. **Environment Setup:**
   ```bash
   cp .env.example .env
   npm install
   ```

2. **Start Infrastructure Services:**
   ```bash
   docker-compose up -d
   ```

3. **Ingest Corpus & Verify Idempotency:**
   ```bash
   npm run ingest
   npm run verify:idempotency
   ```

4. **Run Evaluation & Latency Benchmarks:**
   ```bash
   npm run evaluate
   npm run benchmark
   ```

5. **Generate Cost Comparison & Reports:**
   ```bash
   npm run cost-analysis
   npm run generate-report
   ```

6. **Run Automated Test Suite:**
   ```bash
   npm test
   npm run test:assignment
   ```
