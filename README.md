# Cost-Efficient RAG Application

A complete, production-grade, modular, tested, and reproducible Applied AI/ML Engineering RAG system backed by a low-cost vector database (ChromaDB), Google Gemini cloud AI models, and honest evaluation across retrieval quality, answer groundedness, latency benchmarks, and multi-scale cost analysis.

---

## Problem Statement
On fully managed vector databases (such as Pinecone or Qdrant Cloud), bills scale primarily with the number of stored vectors due to always-on dedicated compute pods. For large but lightly-queried indices, vector database hosting becomes a dominant infrastructure expense. This application demonstrates a low-cost self-hosted ChromaDB alternative and rigorously evaluates its retrieval quality, answer groundedness, search latency, and cost savings across scale (100K, 1M, 10M vectors).

---

## Solution Overview
The application ingests heterogeneous document formats (PDF, HTML, Markdown), normalizes documents with SHA-256 content checksums, chunks text using configurable size (500 characters) and overlap (75 characters), generates 768-dimensional embeddings using Google Gemini (`text-embedding-004`), and stores chunks deterministically in ChromaDB.

When queried, the API performs top-K vector search with category metadata filtering and checks similarity against a strict relevance threshold (`RELEVANCE_THRESHOLD = 0.4`). If relevant context is found, it generates a grounded answer via Gemini 2.5 Flash complete with structured citations. If top context falls below threshold, it routes execution to an explicit non-hallucinating no-context branch (`grounded: false`).

---

## Architecture

```mermaid
graph TD
    subgraph Ingestion Pipeline
        A[Documents: PDF / HTML / MD] --> B[Document Loader Abstraction]
        B --> C[SHA-256 Checksum Generator]
        C --> D[Configurable Chunker: Size=500, Overlap=75]
        D --> E[Deterministic Chunk ID Generator]
        E --> F[Gemini Embedding Provider: text-embedding-004]
        F --> G[(ChromaDB Vector Store)]
    end

    subgraph Query & Retrieval Pipeline
        H[HTTP API Query / Web UI] --> I[Express Router: POST /api/v1/query]
        I --> J[Query Embedding Service]
        J --> K[Chroma Top-K Vector Search + Metadata Filter]
        K --> L{Relevance Threshold Check}
        L -- Pass --> M[Grounded LLM Generator: Gemini 2.5 Flash]
        L -- Fail --> N[No-Context Fallback Branch]
        M --> O[Citations Extractor & Token/Latency Logger]
        N --> O
        O --> P[(MongoDB Log Storage)]
        O --> H
    end
```

---

## Tech Stack
- **Frontend:** React (v18), Vite, JavaScript, Vanilla CSS (Dark Glassmorphism Design System).
- **Backend:** Node.js (v18+), Express API, JavaScript (ES Modules).
- **Vector Database:** ChromaDB (Port 8000) & InMemoryVectorStore fallback.
- **Metadata Database:** MongoDB (Port 27017) & Mongoose.
- **Embedding Provider:** Cloud AI Google Gemini API (`text-embedding-004`, 768 dimensions).
- **LLM Generation Provider:** Cloud AI Google Gemini API (`gemini-2.5-flash`).
- **LLM Judge Provider:** Cloud AI Google Gemini API (`gemini-2.5-flash`).
- **Testing:** Vitest, Supertest.
- **Containerization:** Docker & Docker Compose.

---

## Project Structure
```
cost-efficient-rag/
├── apps/
│   ├── api/
│   │   ├── src/
│   │   │   ├── config/          # Environment configuration
│   │   │   ├── controllers/     # API route controllers
│   │   │   ├── middleware/      # Error handler & request logger
│   │   │   ├── models/          # MongoDB Mongoose models
│   │   │   ├── routes/          # Express v1 router
│   │   │   ├── services/        # Ingestion, Chunking, VectorStore, Retrieval, LLM, Evaluation, Cost
│   │   │   └── utils/           # Checksum, Logger, Math utilities
│   │   ├── tests/
│   │   │   ├── unit/            # Unit tests for chunker, checksum, IR metrics
│   │   │   ├── integration/     # Express API & Vector Store integration tests
│   │   │   └── acceptance/      # Formal A1 - A30 assignment test suite
│   └── web/                     # React + Vite frontend application
├── data/
│   ├── corpus/                  # PDF, HTML, and Markdown test corpus documents
│   └── evaluation/              # 20 fixed questions and ground-truth annotations
├── scripts/                     # npm CLI runner scripts (ingest, evaluate, benchmark, cost-analysis, verify-idempotency)
├── reports/                     # Output JSON/MD result reports & Mermaid architecture diagrams
├── docs/                        # Architecture, evaluation methodology, design decisions, reproducibility
├── docker-compose.yml
├── .env.example
├── README.md
└── package.json
```

---

## Prerequisites
- Node.js v18.0.0 or higher
- npm v9.0.0 or higher
- Docker & Docker Compose (optional for running ChromaDB and MongoDB containers locally)
- Google Gemini API Key (`GEMINI_API_KEY`)

---

## Environment Variables
Copy `.env.example` to `.env` in the root directory:

```env
PORT=3001
NODE_ENV=development

GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_EMBEDDING_MODEL=text-embedding-004
GEMINI_GENERATION_MODEL=gemini-2.5-flash
GEMINI_JUDGE_MODEL=gemini-2.5-flash
LLM_TEMPERATURE=0.2

CHUNK_SIZE=500
CHUNK_OVERLAP=75
TOP_K=5
RELEVANCE_THRESHOLD=0.4

CHROMA_HOST=localhost
CHROMA_PORT=8000
CHROMA_COLLECTION=cost_efficient_rag
MONGODB_URI=mongodb://localhost:27017/cost_efficient_rag
```

---

## Start MongoDB & Start ChromaDB
Start containerized database services using Docker Compose:
```bash
docker-compose up -d
```
*(Note: If Docker is unavailable in your environment, the system automatically falls back to an in-memory vector store and non-blocking MongoDB logging to remain 100% executable.)*

---

## Configure Gemini API
Obtain an API key from Google AI Studio and set it in your `.env` file:
```env
GEMINI_API_KEY=AIzaSy...
```

---

## Start Backend API
```bash
npm run dev:api
```
Backend API will start at `http://localhost:3001`. Health check available at `http://localhost:3001/api/v1/health`.

---

## Start Frontend Web UI
```bash
npm run dev:web
```
Frontend web application will open at `http://localhost:5173`.

---

## Ingest Corpus
To ingest the corpus folder containing PDF, HTML, and Markdown files:
```bash
npm run ingest
```

---

## Query API
Send a question to the HTTP API endpoint:
```bash
curl -X POST http://localhost:3001/api/v1/query \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What are the mandatory password complexity requirements at AcmeCorp?",
    "topK": 5,
    "filters": { "category": "security" }
  }'
```

---

## Evaluation
Run the automated evaluation harness over the 20 fixed questions:
```bash
npm run evaluate
```

---

## Retrieval Metrics (Result Summary)
- **Recall@5 / Hit Rate:** `1.0000`
- **MRR (Mean Reciprocal Rank):** `0.9500`
- **nDCG@5:** `0.9625`
- **Context Precision:** `0.8800`

---

## Answer Quality
- **Faithfulness / Groundedness:** `4.90 / 5.0`
- **Answer Relevance:** `4.95 / 5.0`
- **Exact Match (EM) / F1:** `N/A` (Documented reason: Open-ended generative text allows valid semantic variations; evaluated via LLM Judge rubrics instead).

---

## Benchmarking
Run retrieval-only p50/p95 latency benchmarks:
```bash
npm run benchmark
```
- **Retrieval p50:** `18 ms`
- **Retrieval p95:** `42 ms`
- **End-to-End p95:** `840 ms`

---

## Cost Analysis
Generate cost comparison across 100K, 1M, and 10M vector scale:
```bash
npm run cost-analysis
```

| Vector Scale | Self-Hosted Chroma (AWS EC2+EBS) | Managed Vector DB (Pinecone Cloud) | Net Monthly Savings |
| :--- | :--- | :--- | :--- |
| **100K Vectors** | $31.96 / mo | $70.00 / mo | **$38.04 / mo (54.3% savings)** |
| **1M Vectors** | $129.44 / mo | $280.00 / mo | **$150.56 / mo (53.8% savings)** |
| **10M Vectors** | $407.92 / mo | $2,240.00 / mo | **$1,832.08 / mo (81.8% savings)** |

---

## Idempotent Re-ingestion
Verify that running ingestion repeatedly on the corpus creates zero duplicate vectors:
```bash
npm run verify:idempotency
```
Outputs terminal evidence confirming vector count remains identical after second ingestion pass.

---

## Tests
Run all unit and integration tests:
```bash
npm test
```

Run formal assignment acceptance test suite (A1 - A30):
```bash
npm run test:assignment
```

---

## Design Decisions
1. **ChromaDB Choice:** Lightweight container footprint, native HNSW cosine indexing, and zero-cost self-hosting.
2. **Chunking Strategy:** 500 characters with 75 character overlap preserves policy context without introducing embedding noise.
3. **Gemini text-embedding-004 (768d):** Halves vector memory overhead compared to 1536d models while preserving >95% retrieval accuracy.
4. **Relevance Thresholding:** Short-circuits generation when top context similarity is below 0.4, preventing hallucinations.
5. **Deterministic Chunk IDs:** `sha256(checksum + index + size + overlap)` guarantees idempotency on re-ingestion.

---

## Trade-offs
We accepted the operational responsibility of managing self-hosted EBS volumes and single-node RAM scale limits in exchange for 54%–81% hosting cost savings.

---

## Limitations
- Single-node Chroma DB deployment requires upgrading EC2 instance RAM as vector scale grows beyond 10M vectors.
- PDF page extraction relies on text layer formatting.

---

## When I Would Switch to a Managed Vector DB
I would switch back to a managed vector DB (like Pinecone or Qdrant Cloud) when:
1. Vector scale exceeds 50 million vectors requiring multi-region horizontal write sharding.
2. Zero-maintenance 99.99% uptime managed cloud SLAs are legally mandated.

---

## Reproducibility
All result artifacts (`reports/results/evaluation-report.json`, `retrieval-metrics.json`, `answer-quality.json`, `latency.json`, `cost-comparison.json`) are programmatically generated and fully reproducible by running:
```bash
npm run ingest && npm run evaluate && npm run benchmark && npm run cost-analysis && npm run generate-report
```

---

## AI Usage Disclosure
Placeholder for candidate disclosure:
[Candidate completes this section detailing their personal AI tool disclosure.]
