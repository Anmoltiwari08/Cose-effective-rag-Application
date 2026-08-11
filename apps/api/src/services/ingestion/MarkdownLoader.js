import path from 'path';
import DocumentLoader from './DocumentLoader.js';
import { calculateChecksum } from '../../utils/checksum.js';

export class MarkdownLoader extends DocumentLoader {
  async load(filePath, buffer, extraMetadata = {}) {
    const filename = path.basename(filePath);
    const content = buffer.toString('utf-8');
    const checksum = calculateChecksum(content);
    const documentId = `doc_md_${checksum.substring(0, 12)}`;

    const lines = content.split(/\r?\n/);
    let title = filename;
    const sections = [];
    let currentHeading = 'Overview';
    let currentLines = [];

    for (const line of lines) {
      const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
      if (headingMatch) {
        if (!title || title === filename) {
          if (headingMatch[1] === '#') {
            title = headingMatch[2].trim();
          }
        }

        if (currentLines.length > 0) {
          sections.push({
            sectionName: currentHeading,
            content: currentLines.join('\n').trim(),
          });
          currentLines = [];
        }

        currentHeading = headingMatch[2].trim();
      } else {
        currentLines.push(line);
      }
    }

    if (currentLines.length > 0) {
      sections.push({
        sectionName: currentHeading,
        content: currentLines.join('\n').trim(),
      });
    }

    return this.createNormalizedDocument({
      documentId,
      filename,
      sourceType: 'markdown',
      title,
      content,
      checksum,
      metadata: {
        category: extraMetadata.category || 'general',
        sectionCount: sections.length,
        ...extraMetadata,
      },
      sections,
    });
  }
}

export default MarkdownLoader;
