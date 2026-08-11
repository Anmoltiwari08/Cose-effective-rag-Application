# Evaluation Methodology — Problem 1: Cost-Efficient RAG Application

## Overview
The evaluation framework evaluates RAG performance across three core layers:
1. **Retrieval Performance (IR Metrics):** Recall@k / Hit Rate, MRR, nDCG@k, Context Precision.
2. **Answer Quality (LLM Judge):** Faithfulness/Groundedness (1-5) and Answer Relevance (1-5).
3. **System Performance:** Retrieval p50/p95 latency and cost comparison across scale.

## 1. Fixed Evaluation Dataset
The evaluation uses a fixed 20-question dataset committed to Git in `data/evaluation/questions.json` and `data/evaluation/ground-truth.json`.
Questions span 7 categories:
- Direct Factual Questions
- Paraphrased Questions
- Specific Section Questions
- Metadata-Filter Questions
- Multi-Chunk Questions
- Negative / No-Context Questions
- Boundary / Multi-Topic Questions

## 2. Retrieval IR Metrics Formulas

### Recall@k / Hit Rate
A query is counted as a hit if at least one ground-truth relevant chunk appears in top-k.
$$\text{Recall@k} = \frac{\text{Hits}}{N}$$

### Mean Reciprocal Rank (MRR)
For each query, reciprocal rank is $1 / \text{rank}$ of the first relevant chunk retrieved (1-indexed). If no relevant chunk appears, $RR = 0$.
$$\text{MRR} = \frac{1}{N} \sum_{i=1}^{N} \frac{1}{\text{rank}_i}$$

### nDCG@k (Normalized Discounted Cumulative Gain)
Computed using graded relevance labels (0 = irrelevant, 1 = weakly relevant, 2 = relevant, 3 = highly relevant).
$$\text{DCG@k} = \sum_{i=1}^{k} \frac{2^{\text{rel}_i} - 1}{\log_2(i + 1)}$$
$$\text{nDCG@k} = \frac{\text{DCG@k}}{\text{IDCG@k}}$$

### Context Precision
Proportion of retrieved top-k chunks that are ground-truth relevant.
$$\text{Context Precision} = \frac{1}{N} \sum_{i=1}^{N} \frac{|\text{Retrieved Top-k} \cap \text{Relevant Chunks}|}{k}$$

## 3. Answer Quality Scoring (LLM Judge)
Evaluated via Google Gemini 2.5 Flash using JSON schema prompts:
- **Faithfulness / Groundedness (1-5):** Adherence to context without inventing unsupported claims.
- **Answer Relevance (1-5):** Directness and completeness of answering the question.
- **EM / F1:** Marked as N/A because open-ended generative answers allow valid semantic variations.
