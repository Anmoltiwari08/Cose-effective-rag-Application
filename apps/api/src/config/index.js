import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from root or apps/api directory
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
    embeddingModel: process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004',
    generationModel: process.env.GEMINI_GENERATION_MODEL || 'gemini-2.5-flash',
    judgeModel: process.env.GEMINI_JUDGE_MODEL || 'gemini-2.5-flash',
    temperature: parseFloat(process.env.LLM_TEMPERATURE || '0.2'),
  },

  chunking: {
    defaultSize: parseInt(process.env.CHUNK_SIZE || '500', 10),
    defaultOverlap: parseInt(process.env.CHUNK_OVERLAP || '75', 10),
  },

  retrieval: {
    defaultTopK: parseInt(process.env.TOP_K || '5', 10),
    relevanceThreshold: parseFloat(process.env.RELEVANCE_THRESHOLD || '0.4'),
  },

  chroma: {
    host: process.env.CHROMA_HOST || 'localhost',
    port: parseInt(process.env.CHROMA_PORT || '8000', 10),
    collection: process.env.CHROMA_COLLECTION || 'cost_efficient_rag',
  },

  mongo: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/cost_efficient_rag',
  },
};

export default config;
