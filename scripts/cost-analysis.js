import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { CostAnalysisService } from '../apps/api/src/services/cost/CostAnalysisService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log('==================================================');
  console.log('    COST ANALYSIS GENERATOR');
  console.log('==================================================');

  const costService = new CostAnalysisService();
  const costData = costService.getCostModel();
  const mdReport = costService.generateMarkdownReport(costData);

  const resultsDir = path.resolve(__dirname, '../reports/results');
  if (!fs.existsSync(resultsDir)) {
    fs.mkdirSync(resultsDir, { recursive: true });
  }

  const jsonPath = path.join(resultsDir, 'cost-comparison.json');
  const mdPath = path.join(resultsDir, 'cost-comparison.md');

  fs.writeFileSync(jsonPath, JSON.stringify(costData, null, 2));
  fs.writeFileSync(mdPath, mdReport);

  console.log(`[Generated] JSON report: ${jsonPath}`);
  console.log(`[Generated] Markdown report: ${mdPath}\n`);

  console.log('SUMMARY TABLE:');
  console.log('--------------------------------------------------');
  for (const s of costData.scenarios) {
    console.log(`${s.scaleLabel.padEnd(14)} | Self-Hosted: $${s.ourStore.ourStoreMonthlyCost.toFixed(2).padStart(7)}/mo | Managed: $${s.managedStore.monthlyCost.toFixed(2).padStart(7)}/mo | Savings: $${s.monthlySavings.toFixed(2).padStart(7)}/mo (${s.savingsPercentage.toFixed(1)}%)`);
  }
  console.log('==================================================\n');
}

main().catch((err) => {
  console.error('Cost analysis failed:', err);
  process.exit(1);
});
