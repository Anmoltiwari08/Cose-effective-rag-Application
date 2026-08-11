import pdfParse from 'pdf-parse';
import path from 'path';
import DocumentLoader from './DocumentLoader.js';
import { calculateChecksum } from '../../utils/checksum.js';

export class PdfLoader extends DocumentLoader {
  async load(filePath, buffer, extraMetadata = {}) {
    const filename = path.basename(filePath);
    const checksum = calculateChecksum(buffer);
    const documentId = `doc_pdf_${checksum.substring(0, 12)}`;

    const pages = [];
    let fullText = '';

    try {
      // Use pagerender callback to preserve per-page text & page numbers
      const data = await pdfParse(buffer, {
        pagerender: function (pageData) {
          return pageData.getTextContent().then(function (textContent) {
            let lastY, text = '';
            for (let item of textContent.items) {
              if (lastY == item.transform[5] || !lastY) {
                text += item.str + ' ';
              } else {
                text += '\n' + item.str + ' ';
              }
              lastY = item.transform[5];
            }
            pages.push({
              pageNumber: pageData.pageIndex + 1,
              text: text.trim(),
            });
            return text;
          });
        },
      });

      fullText = data.text;
    } catch (err) {
      // Fallback if custom page render fails
      const data = await pdfParse(buffer);
      fullText = data.text;
      pages.push({ pageNumber: 1, text: fullText });
    }

    // Deduce title from first line or filename
    const titleMatch = fullText.trim().split('\n')[0];
    const title = titleMatch && titleMatch.length < 80 ? titleMatch.trim() : filename;

    return this.createNormalizedDocument({
      documentId,
      filename,
      sourceType: 'pdf',
      title,
      content: fullText,
      checksum,
      metadata: {
        category: extraMetadata.category || 'general',
        pageCount: pages.length,
        ...extraMetadata,
      },
      pages,
    });
  }
}

export default PdfLoader;
