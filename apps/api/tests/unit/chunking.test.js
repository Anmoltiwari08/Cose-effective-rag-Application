import { describe, it, expect } from 'vitest';
import { ChunkingService } from '../../src/services/chunking/ChunkingService.js';
import { calculateChecksum, generateChunkId } from '../../src/utils/checksum.js';

describe('Chunking & Idempotency Services', () => {
  it('calculateChecksum returns deterministic hex hash', () => {
    const hash1 = calculateChecksum('Hello World');
    const hash2 = calculateChecksum('Hello World');
    expect(hash1).toBe(hash2);
    expect(hash1).toHaveLength(64);
  });

  it('generateChunkId produces deterministic chunk ID from checksum and params', () => {
    const params = {
      documentChecksum: 'abc123def456',
      chunkIndex: 0,
      chunkSize: 500,
      chunkOverlap: 75,
    };
    const id1 = generateChunkId(params);
    const id2 = generateChunkId(params);
    expect(id1).toBe(id2);
    expect(id1).toHaveLength(24);
  });

  it('ChunkingService splits text according to configurable size and overlap', () => {
    const chunker = new ChunkingService({ chunkSize: 100, chunkOverlap: 20 });
    const mockDoc = {
      documentId: 'doc_1',
      checksum: 'chk_123',
      filename: 'test.md',
      sourceType: 'markdown',
      content: 'Paragraph 1 text that is long enough to exceed one hundred characters in total length for proper testing. Paragraph 2 text continuing further.',
      metadata: { category: 'engineering' },
      sections: [],
      pages: [],
    };

    const chunks = chunker.chunkDocument(mockDoc);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0].chunkId).toBeDefined();
    expect(chunks[0].chunkSize).toBeUndefined(); // internal property
    expect(chunks[0].documentId).toBe('doc_1');
    expect(chunks[0].category).toBe('engineering');
  });
});
