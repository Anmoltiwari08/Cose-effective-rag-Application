import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outputDir = path.join(__dirname, '../data/corpus/pdf');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

async function createPdf(filename, title, pagesContent) {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  for (let i = 0; i < pagesContent.length; i++) {
    const pageData = pagesContent[i];
    const page = pdfDoc.addPage([595.28, 841.89]); // A4
    const { width, height } = page.getSize();

    // Page header
    page.drawText(title, {
      x: 50,
      y: height - 50,
      size: 16,
      font: boldFont,
      color: rgb(0.1, 0.2, 0.4),
    });

    page.drawText(`Page ${i + 1} of ${pagesContent.length}`, {
      x: width - 120,
      y: height - 50,
      size: 10,
      font: font,
      color: rgb(0.5, 0.5, 0.5),
    });

    let currentY = height - 90;

    for (const section of pageData.sections) {
      if (section.heading) {
        page.drawText(section.heading, {
          x: 50,
          y: currentY,
          size: 13,
          font: boldFont,
          color: rgb(0.2, 0.3, 0.5),
        });
        currentY -= 22;
      }

      for (const line of section.paragraphs) {
        page.drawText(line, {
          x: 50,
          y: currentY,
          size: 10,
          font: font,
          color: rgb(0.1, 0.1, 0.1),
        });
        currentY -= 16;
      }

      currentY -= 10;
    }
  }

  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync(path.join(outputDir, filename), pdfBytes);
  console.log(`Generated PDF: ${filename}`);
}

async function generateAllPdfs() {
  // 1. Leave Policy PDF
  await createPdf('leave-policy.pdf', 'AcmeCorp Leave Policy', [
    {
      sections: [
        {
          heading: '1. Annual Vacation Leave',
          paragraphs: [
            'All full-time employees accrue paid annual vacation leave based on tenure:',
            '- 0 to 2 years of service: 15 business days per year (accrued at 1.25 days per month).',
            '- 2 to 5 years of service: 20 business days per year (accrued at 1.66 days per month).',
            '- 5+ years of service: 25 business days per year (accrued at 2.08 days per month).',
            'Employees may carry over a maximum of 5 unused vacation days into the following calendar year.',
            'Unused leave beyond 5 days is forfeited on December 31st unless approved by HR.',
          ],
        },
        {
          heading: '2. Sick Leave and Personal Health',
          paragraphs: [
            'AcmeCorp provides 10 days of paid sick leave annually on January 1st.',
            'Sick leave covers personal illness, medical appointments, and caring for immediate family members.',
            'Absences exceeding 3 consecutive days require a note from a licensed medical professional.',
          ],
        },
      ],
    },
    {
      sections: [
        {
          heading: '3. Parental Leave and Family Support',
          paragraphs: [
            'AcmeCorp provides 16 weeks of 100% paid parental leave for all eligible parents following',
            'the birth, adoption, or foster placement of a child. Primary and secondary caregivers',
            'are equally entitled to this leave. Parental leave must be taken within 12 months',
            'of the child birth or placement date.',
          ],
        },
        {
          heading: '4. Bereavement and Compassionate Leave',
          paragraphs: [
            'Employees are entitled to 5 days of paid bereavement leave for the loss of immediate family',
            '(spouse, partner, child, parent, sibling) and 3 days for extended family members.',
          ],
        },
      ],
    },
  ]);

  // 2. Security Policy PDF
  await createPdf('security-policy.pdf', 'AcmeCorp Information Security Policy', [
    {
      sections: [
        {
          heading: '1. Password Complexity and Authentication',
          paragraphs: [
            'All AcmeCorp user accounts must be secured with strong multi-factor authentication (MFA).',
            'Passwords must meet the following mandatory complexity requirements:',
            '- Minimum length of 16 characters.',
            '- Must contain uppercase letters, lowercase letters, numbers, and special symbols.',
            '- Passwords must be rotated every 90 days and cannot match the previous 10 passwords.',
            '- Use of 1Password or Bitwarden corporate password managers is mandatory.',
          ],
        },
        {
          heading: '2. Data Classification and Encryption',
          paragraphs: [
            'Data is classified into Public, Internal, Confidential, and Restricted categories.',
            'All Confidential and Restricted data must be encrypted at rest using AES-256 and',
            'encrypted in transit using TLS 1.3. Plaintext storage of sensitive data is prohibited.',
          ],
        },
      ],
    },
    {
      sections: [
        {
          heading: '3. Access Control and Least Privilege',
          paragraphs: [
            'Access to production systems, databases, and customer records operates strictly on',
            'the Principle of Least Privilege. Access requests require approval from the data owner',
            'and Security Team. Quarterly access reviews are conducted to purge stale permissions.',
          ],
        },
        {
          heading: '4. Physical Security and Clean Desk Policy',
          paragraphs: [
            'Badges must be worn and visible at all times within AcmeCorp office premises.',
            'Laptops must be locked whenever stepping away from desks. Visitors must be escorted.',
          ],
        },
      ],
    },
  ]);

  // 3. Benefits Guide PDF
  await createPdf('benefits-guide.pdf', 'AcmeCorp Employee Benefits Guide', [
    {
      sections: [
        {
          heading: '1. Health, Dental, and Vision Insurance',
          paragraphs: [
            'AcmeCorp pays 100% of health, dental, and vision insurance premiums for full-time employees',
            'and 80% of premiums for eligible dependents. Employees can choose between PPO and High',
            'Deductible Health Plans (HDHP) with HSA contributions.',
            'AcmeCorp contributes $1,000 annually to Health Savings Accounts (HSA) for HDHP enrollees.',
          ],
        },
        {
          heading: '2. Retirement Savings Plan (401k)',
          paragraphs: [
            'AcmeCorp offers a 401(k) retirement plan managed via Fidelity.',
            'The company matches 100% of employee contributions up to 4% of base salary, plus 50%',
            'on the next 2%. Employer matching contributions vest immediately on day one.',
          ],
        },
      ],
    },
    {
      sections: [
        {
          heading: '3. Wellness and Mental Health Benefits',
          paragraphs: [
            'AcmeCorp provides all employees free, confidential access to Modern Health offering 10 free',
            'therapy sessions and 10 coaching sessions per calendar year.',
            'A monthly wellness stipend of $100 is provided for gym memberships, fitness gear, or apps.',
          ],
        },
        {
          heading: '4. Commuter and Transportation Benefits',
          paragraphs: [
            'Pre-tax commuter benefits up to $300/month are available for public transit and parking.',
          ],
        },
      ],
    },
  ]);
}

generateAllPdfs().catch(err => console.error('Failed generating PDFs:', err));
