import { calculateChecksum } from '../../utils/checksum.js';

export class DocumentLoader {
  /**
   * Loads and normalizes a document.
   * @param {string} filePath - Path to file
   * @param {Buffer} buffer - File buffer
   * @param {Object} extraMetadata - Category or additional metadata
   * @returns {Promise<Object>} Normalized document object
   */
  async load(filePath, buffer, extraMetadata = {}) {
    throw new Error('Method load() must be implemented by subclass');
  }

  createNormalizedDocument({ documentId, filename, sourceType, title, content, checksum, metadata = {}, pages = [], sections = [] }) {
    return {
      documentId,
      filename,
      sourceType,
      title: title || filename,
      content,
      checksum,
      metadata: {
        ...metadata,
        filename,
        sourceType,
      },
      pages,
      sections,
    };
  }
}

export default DocumentLoader;
