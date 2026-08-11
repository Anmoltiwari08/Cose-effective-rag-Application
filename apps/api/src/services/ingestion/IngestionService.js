import fs from 'fs';
import path from 'path';
import PdfLoader from './PdfLoader.js';
import HtmlLoader from './HtmlLoader.js';
import MarkdownLoader from './MarkdownLoader.js';
import { logger } from '../../utils/logger.js';

export class IngestionService {
  constructor() {
    this.loaders = {
      pdf: new PdfLoader(),
      html: new HtmlLoader(),
      markdown: new MarkdownLoader(),
      md: new MarkdownLoader(),
    };
  }

  /**
   * Reads and normalizes a file based on extension.
   * @param {string} filePath
   * @param {Object} extraMetadata
   * @returns {Promise<Object>} Normalized document object
   */
  async loadDocument(filePath, extraMetadata = {}) {
    const ext = path.extname(filePath).toLowerCase().replace('.', '');
    const loader = this.loaders[ext];

    if (!loader) {
      throw new Error(`Unsupported document extension .${ext} for file ${filePath}`);
    }

    const buffer = fs.readFileSync(filePath);
    const category = extraMetadata.category || this.deduceCategoryFromFilename(path.basename(filePath));

    return await loader.load(filePath, buffer, { ...extraMetadata, category });
  }

  /**
   * Loads all documents from a folder (recursively scanning pdf, html, md subfolders).
   * @param {string} corpusDir
   * @returns {Promise<Array<Object>>} List of normalized documents
   */
  async loadCorpusDirectory(corpusDir) {
    const documents = [];

    const scanDirectory = async (dir, category = 'general') => {
      if (!fs.existsSync(dir)) return;
      const entries = fs.readdirSync(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          const subCategory = ['pdf', 'html', 'markdown', 'md'].includes(entry.name.toLowerCase())
            ? category
            : entry.name.toLowerCase();
          await scanDirectory(fullPath, subCategory);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          if (['.pdf', '.html', '.htm', '.md', '.markdown'].includes(ext)) {
            try {
              const fileCategory = this.deduceCategoryFromFilename(entry.name);
              const doc = await this.loadDocument(fullPath, { category: fileCategory });
              documents.push(doc);
            } catch (err) {
              logger.error(`Failed loading document ${fullPath}: ${err.message}`);
            }
          }
        }
      }
    };

    await scanDirectory(corpusDir);
    return documents;
  }

  deduceCategoryFromFilename(filename) {
    const name = filename.toLowerCase();
    if (name.includes('leave') || name.includes('handbook') || name.includes('employee')) return 'hr';
    if (name.includes('security') || name.includes('incident') || name.includes('response')) return 'security';
    if (name.includes('engineering')) return 'engineering';
    if (name.includes('benefits')) return 'benefits';
    if (name.includes('product') || name.includes('remote')) return 'product';
    return 'general';
  }
}

export default IngestionService;
