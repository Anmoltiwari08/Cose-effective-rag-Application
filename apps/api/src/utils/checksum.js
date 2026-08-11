import crypto from 'crypto';

/**
 * Calculates a SHA-256 checksum for a string or buffer.
 * @param {string | Buffer} input
 * @returns {string} Hexadecimal SHA-256 hash
 */
export function calculateChecksum(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

/**
 * Generates a deterministic chunk ID based on document checksum, chunk index, chunk size, and chunk overlap.
 * @param {Object} params
 * @param {string} params.documentChecksum
 * @param {number} params.chunkIndex
 * @param {number} params.chunkSize
 * @param {number} params.chunkOverlap
 * @returns {string} Deterministic chunk hash
 */
export function generateChunkId({ documentChecksum, chunkIndex, chunkSize, chunkOverlap }) {
  const rawString = `${documentChecksum}:${chunkIndex}:${chunkSize}:${chunkOverlap}`;
  return crypto.createHash('sha256').update(rawString).digest('hex').substring(0, 24);
}
