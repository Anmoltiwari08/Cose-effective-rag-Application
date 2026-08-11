import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    documentId: { type: String, required: true, unique: true },
    filename: { type: String, required: true },
    sourceType: { type: String, required: true }, // 'pdf' | 'html' | 'markdown'
    title: { type: String },
    category: { type: String, default: 'general' },
    checksum: { type: String, required: true },
    chunkCount: { type: Number, default: 0 },
    metadata: { type: Object, default: {} },
  },
  { timestamps: true }
);

const ingestionRunSchema = new mongoose.Schema(
  {
    runId: { type: String, required: true, unique: true },
    timestamp: { type: Date, default: Date.now },
    documentCount: { type: Number, default: 0 },
    totalChunks: { type: Number, default: 0 },
    vectorCountBefore: { type: Number, default: 0 },
    vectorCountAfter: { type: Number, default: 0 },
    chunkSize: { type: Number, required: true },
    chunkOverlap: { type: Number, required: true },
    embeddingModel: { type: String, required: true },
    embeddingDimension: { type: Number, required: true },
    isIdempotent: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const queryLogSchema = new mongoose.Schema(
  {
    queryId: { type: String, required: true, unique: true },
    timestamp: { type: Date, default: Date.now },
    question: { type: String, required: true },
    topK: { type: Number, required: true },
    filters: { type: Object, default: {} },
    retrievedChunks: { type: Array, default: [] },
    ranking: { type: Array, default: [] },
    scores: { type: Array, default: [] },
    chunkCount: { type: Number, default: 0 },
    latency: {
      embeddingMs: Number,
      retrievalMs: Number,
      generationMs: Number,
      totalMs: Number,
    },
    embeddingModel: String,
    generationModel: String,
    usage: {
      inputTokens: { type: Number, default: 0 },
      outputTokens: { type: Number, default: 0 },
    },
    answer: { type: String },
    grounded: { type: Boolean, default: true },
    citations: { type: Array, default: [] },
  },
  { timestamps: true }
);

const evaluationRunSchema = new mongoose.Schema(
  {
    runId: { type: String, required: true, unique: true },
    timestamp: { type: Date, default: Date.now },
    questionCount: { type: Number, default: 20 },
    topK: { type: Number, default: 5 },
    chunkSize: { type: Number, default: 500 },
    chunkOverlap: { type: Number, default: 75 },
    retrievalMetrics: {
      recallAtK: Number,
      mrr: Number,
      ndcgAtK: Number,
      contextPrecision: Number,
    },
    answerQuality: {
      faithfulness: Number,
      answerRelevance: Number,
      em: String,
      f1: String,
    },
    latencyStats: {
      retrievalP50: Number,
      retrievalP95: Number,
      endToEndP95: Number,
    },
    commitSha: String,
  },
  { timestamps: true }
);

export const DocumentModel = mongoose.models.Document || mongoose.model('Document', documentSchema);
export const IngestionRunModel = mongoose.models.IngestionRun || mongoose.model('IngestionRun', ingestionRunSchema);
export const QueryLogModel = mongoose.models.QueryLog || mongoose.model('QueryLog', queryLogSchema);
export const EvaluationRunModel = mongoose.models.EvaluationRun || mongoose.model('EvaluationRun', evaluationRunSchema);
