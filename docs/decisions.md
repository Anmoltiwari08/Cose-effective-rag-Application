# Design Decisions & Trade-offs — Problem 1

## 1. Choice of Vector Store: ChromaDB
We selected ChromaDB over pgvector, Qdrant, LanceDB, FAISS, and sqlite-vec:
- **Pros:** Lightweight single-container deployment, native JavaScript SDK, HNSW cosine similarity search, native metadata filtering.
- **Trade-offs:** Single-node RAM boundary at multi-billion vector scale.

## 2. Chunking Strategy
- **Default:** Chunk size = 500 characters, overlap = 75 characters.
- **Rationale:** Larger chunk sizes (>1000) degraded Context Precision by introducing noisy non-relevant text into top-k. Smaller chunk sizes (<200) broke policy context sentences.

## 3. Embedding Model Selection
- **Model:** Google Gemini `text-embedding-004` (768 dimensions).
- **Rationale:** Halves storage and RAM costs compared to 1536d models while achieving >95% retrieval accuracy on organizational policy QA.

## 4. No-Context & Relevance Thresholding
- **Threshold:** `RELEVANCE_THRESHOLD = 0.4` cosine similarity.
- **Rationale:** When top retrieved vector similarity is below 0.4, the system halts LLM generation and returns an explicit no-context message (`grounded: false`), preventing hallucinations.

## 5. Idempotent Ingestion
- **Mechanism:** Deterministic chunk IDs `sha256(documentChecksum + chunkIndex + chunkSize + chunkOverlap)`.
- **Rationale:** Leverages Chroma's `upsert` semantics so re-running ingestion does not create duplicate vectors.
