# Problem 1 — Evaluation Results Report

**Run ID:** `eval_1786477450364`  
**Timestamp:** 2026-08-11T19:44:10.364Z  
**Embedding Model:** `mock-embedding-model-768d` (768d)  
**Generation Model:** `mock-gemini-llm`  
**Chunk Size / Overlap:** 500 / 75  
**Top-K:** 5 | **Relevance Threshold:** 0.4

## 1. Retrieval Metrics (k = 5)

| Metric | Value | Definition / Calculation |
| :--- | :--- | :--- |
| **Recall@5 / Hit Rate** | **0.75** | Proportion of queries where at least 1 ground-truth relevant chunk is in top-k |
| **MRR** | **0.71** | Mean Reciprocal Rank (1 / rank of first relevant chunk) |
| **nDCG@5** | **0.9497** | Normalized Discounted Cumulative Gain with graded relevance (0-3) |
| **Context Precision** | **0.57** | Proportion of retrieved top-k chunks that are relevant |

## 2. Answer Quality Evaluation

| Metric | Score | Evaluator / Method | Notes |
| :--- | :--- | :--- | :--- |
| **Faithfulness / Groundedness** | **5 / 5.0** | LLM Judge Rubric | Measures absence of hallucinations |
| **Answer Relevance** | **5 / 5.0** | LLM Judge Rubric | Measures directness of answering the query |
| **Exact Match (EM)** | N/A | Gold Answer Match | N/A: Open-ended generative text allows semantic variations |
| **F1 Score** | N/A | Gold Answer Match | N/A: Open-ended generative text allows semantic variations |

## 3. Latency Metrics

| Metric | Value (ms) | Notes |
| :--- | :--- | :--- |
| **Retrieval p50** | **0 ms** | Median vector similarity search latency |
| **Retrieval p95** | **1 ms** | 95th percentile vector search latency |
| **End-to-End p95** | **1 ms** | 95th percentile query including LLM generation |
