import { generateChunkId } from '../../utils/checksum.js';
import config from '../../config/index.js';

export class ChunkingService {
  constructor(options = {}) {
    this.chunkSize = options.chunkSize || config.chunking.defaultSize; // 500
    this.chunkOverlap = options.chunkOverlap || config.chunking.defaultOverlap; // 75
  }

  /**
   * Chunks a normalized document into deterministic chunks.
   * @param {Object} normalizedDoc - Output from DocumentLoader
   * @param {Object} overrideOptions - { chunkSize, chunkOverlap }
   * @returns {Array<Object>} List of chunk objects
   */
  chunkDocument(normalizedDoc, overrideOptions = {}) {
    const size = overrideOptions.chunkSize || this.chunkSize;
    const overlap = overrideOptions.chunkOverlap || this.chunkOverlap;

    const chunks = [];
    let globalChunkIndex = 0;

    // Helper to split a block of text with overlap
    const splitTextBlock = (text, pageNumber = null, sectionName = null) => {
      if (!text || text.trim().length === 0) return;

      const step = size - overlap > 0 ? size - overlap : size;
      let start = 0;

      while (start < text.length) {
        let end = start + size;
        if (end < text.length) {
          // Adjust boundary to nearest space or newline if possible
          const spaceIdx = text.lastIndexOf(' ', end);
          if (spaceIdx > start + Math.floor(size * 0.7)) {
            end = spaceIdx;
          }
        }

        const chunkText = text.substring(start, end).trim();
        if (chunkText.length > 0) {
          const chunkId = generateChunkId({
            documentChecksum: normalizedDoc.checksum,
            chunkIndex: globalChunkIndex,
            chunkSize: size,
            chunkOverlap: overlap,
          });

          chunks.push({
            chunkId,
            documentId: normalizedDoc.documentId,
            chunkIndex: globalChunkIndex,
            text: chunkText,
            filename: normalizedDoc.filename,
            sourceType: normalizedDoc.sourceType,
            page: pageNumber || null,
            section: sectionName || null,
            category: normalizedDoc.metadata.category || 'general',
            documentChecksum: normalizedDoc.checksum,
          });

          globalChunkIndex++;
        }

        if (end >= text.length) break;
        start += step;
      }
    };

    // If PDF pages exist, chunk page-by-page preserving page numbers
    if (normalizedDoc.pages && normalizedDoc.pages.length > 0) {
      for (const pageObj of normalizedDoc.pages) {
        splitTextBlock(pageObj.text, pageObj.pageNumber, null);
      }
    } else if (normalizedDoc.sections && normalizedDoc.sections.length > 0) {
      // If structured sections exist (HTML/MD), chunk section-by-section
      for (const secObj of normalizedDoc.sections) {
        splitTextBlock(secObj.content, null, secObj.sectionName);
      }
    } else {
      // Fallback: chunk full document content
      splitTextBlock(normalizedDoc.content, null, null);
    }

    return chunks;
  }
}

export default ChunkingService;
