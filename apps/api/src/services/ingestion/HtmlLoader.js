import * as cheerio from 'cheerio';
import path from 'path';
import DocumentLoader from './DocumentLoader.js';
import { calculateChecksum } from '../../utils/checksum.js';

export class HtmlLoader extends DocumentLoader {
  async load(filePath, buffer, extraMetadata = {}) {
    const filename = path.basename(filePath);
    const htmlContent = buffer.toString('utf-8');
    const checksum = calculateChecksum(htmlContent);
    const documentId = `doc_html_${checksum.substring(0, 12)}`;

    const $ = cheerio.load(htmlContent);

    // Extract title
    const title = $('title').text().trim() || $('h1').first().text().trim() || filename;

    const sections = [];
    let fullTextArr = [];

    // Extract structured sections based on headings
    $('h1, h2, h3, section').each((index, element) => {
      const headingText = $(element).is('h1, h2, h3')
        ? $(element).text().trim()
        : $(element).find('h1, h2, h3').first().text().trim();

      const pText = $(element).is('section')
        ? $(element).find('p, li').text().trim()
        : $(element).nextUntil('h1, h2, h3').text().trim();

      if (headingText || pText) {
        sections.push({
          sectionName: headingText || `Section ${index + 1}`,
          content: `${headingText}\n${pText}`.trim(),
        });
      }
    });

    // Extract clean body text
    $('script, style, nav, footer').remove();
    const cleanText = $('body').text().replace(/\s+/g, ' ').trim();

    return this.createNormalizedDocument({
      documentId,
      filename,
      sourceType: 'html',
      title,
      content: cleanText,
      checksum,
      metadata: {
        category: extraMetadata.category || 'general',
        sectionCount: sections.length,
        ...extraMetadata,
      },
      sections: sections.length > 0 ? sections : [{ sectionName: title, content: cleanText }],
    });
  }
}

export default HtmlLoader;
