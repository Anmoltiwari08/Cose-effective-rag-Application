export class CitationService {
  /**
   * Extracts structured citations from retrieved chunks.
   * @param {Array<Object>} chunks
   * @returns {Array<Object>} List of structured citation objects
   */
  extractCitations(chunks) {
    if (!chunks || !Array.isArray(chunks)) return [];

    const citationMap = new Map();

    for (const c of chunks) {
      const chunkId = c.chunkId || c.id;
      const filename = c.filename || c.metadata?.filename || 'unknown';
      const page = c.page !== undefined && c.page !== null ? c.page : (c.metadata?.page !== undefined && c.metadata?.page !== null ? c.metadata.page : null);
      const section = c.section || c.metadata?.section || null;

      const key = `${filename}:${page}:${section}:${chunkId}`;
      if (!citationMap.has(key)) {
        const citationObj = {
          document: filename,
          chunkId,
        };

        if (page !== null) citationObj.page = page;
        if (section !== null) citationObj.section = section;

        citationMap.set(key, citationObj);
      }
    }

    return Array.from(citationMap.values());
  }
}

export default CitationService;
