import LLMProvider from './LLMProvider.js';

export class MockLLMProvider extends LLMProvider {
  constructor(modelName = 'mock-gemini-llm') {
    super();
    this.modelName = modelName;
  }

  async generateAnswer({ question, contextChunks }) {
    if (!contextChunks || contextChunks.length === 0) {
      return {
        answer: "I don't have enough relevant information in the provided documents to answer this question.",
        inputTokens: 50,
        outputTokens: 20,
        modelName: this.modelName,
      };
    }

    const firstChunk = contextChunks[0];
    const filename = firstChunk.filename || firstChunk.metadata?.filename || 'document.pdf';
    const pageStr = firstChunk.page || firstChunk.metadata?.page ? ` (page ${firstChunk.page || firstChunk.metadata?.page})` : '';
    const secStr = firstChunk.section || firstChunk.metadata?.section ? ` [Section: ${firstChunk.section || firstChunk.metadata?.section}]` : '';

    const summaryText = firstChunk.text.substring(0, 180).trim();
    const answer = `Based on ${filename}${pageStr}${secStr}: ${summaryText}... [Source: ${filename}, Chunk: ${firstChunk.chunkId}]`;

    const inputTokens = Math.ceil((question.length + contextChunks.reduce((acc, c) => acc + c.text.length, 0)) / 4);
    const outputTokens = Math.ceil(answer.length / 4);

    return {
      answer,
      inputTokens,
      outputTokens,
      modelName: this.modelName,
    };
  }

  getModelName() {
    return this.modelName;
  }
}

export default MockLLMProvider;
