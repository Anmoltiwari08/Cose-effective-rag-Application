# System Architecture — Problem 1: Cost-Efficient RAG Application

## Overview
The Cost-Efficient RAG system provides grounded question answering over structured and unstructured document corpora (PDF, HTML, Markdown). It balances low infrastructure hosting cost (self-hosted ChromaDB on AWS EC2 + EBS) with cloud AI capability (Google Gemini API for embeddings, generation, and LLM evaluation).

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

## Component Breakdown

### 1. Document Ingestion Layer
- **DocumentLoader Abstraction:** Base class implemented by `PdfLoader` (using `pdf-parse`), `HtmlLoader` (using `cheerio`), and `MarkdownLoader`.
- **Normalization:** Normalizes document objects containing `documentId`, `filename`, `sourceType`, `title`, `content`, `checksum`, `metadata`, `pages`, and `sections`.
- **SHA-256 Checksum:** Computes deterministic document content checksums for identity and change detection.

### 2. Chunking & Idempotency
- **ChunkingService:** Configurable `CHUNK_SIZE` (default 500) and `CHUNK_OVERLAP` (default 75). Preserves PDF page numbers and HTML/Markdown section headers.
- **Deterministic Chunk IDs:** Computed via `sha256(documentChecksum + chunkIndex + chunkSize + chunkOverlap)`.
- **Idempotency:** ChromaDB `upsert` semantics ensure that re-ingesting the exact same corpus updates existing vectors in-place without producing duplicate vectors.

### 3. Provider Abstractions
- **EmbeddingProvider:** Abstract base class implemented by `GeminiEmbeddingProvider` (`text-embedding-004`, 768 dimensions) and `MockEmbeddingProvider` for offline testing.
- **LLMProvider:** Abstract base class implemented by `GeminiProvider` (`gemini-2.5-flash`) and `MockLLMProvider`.
- **JudgeProvider:** Abstract base class implemented by `GeminiJudgeProvider` and `MockJudgeProvider`.

### 4. Retrieval & Groundedness Logic
- **RetrievalService:** Computes query embedding, searches vector store with `topK` and metadata filters (e.g. `{ category: "security" }`), converts distance to similarity (`1 - cosine_distance`), and compares against `RELEVANCE_THRESHOLD` (0.4).
- **No-Context Branch:** If top retrieved chunk similarity falls below threshold, execution branches directly to a non-hallucinating fallback message (`grounded: false`, empty citations).

### 5. Storage Layer
- **ChromaDB:** Primary vector database storing vector embeddings, chunk text, and metadata.
- **MongoDB:** Application metadata store logging query execution details, latency breakdowns (embedding, retrieval, generation, total), input/output token usage, and evaluation run history.
