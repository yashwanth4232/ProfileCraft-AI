import { portfolioName } from './formatters';

function escapeText(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function linesForReport(portfolio, analysis) {
  const categories = analysis.categoryScores || {};
  return [
    `${portfolioName(portfolio)} - AI Portfolio Advisor Report`,
    `Target Role: ${analysis.targetRole || 'Not selected'}`,
    `Portfolio Score: ${analysis.portfolioScore || 0}/100`,
    `ATS Score: ${analysis.atsScore || 0}/100`,
    `Role Match Score: ${analysis.roleMatchScore || 0}%`,
    '',
    'Category Scores',
    `Professionalism: ${categories.professionalism || 0}/100`,
    `Technical Depth: ${categories.technicalDepth || 0}/100`,
    `Project Quality: ${categories.projectQuality || 0}/100`,
    `Recruiter Appeal: ${categories.recruiterAppeal || 0}/100`,
    `Completeness: ${categories.completeness || 0}/100`,
    `Personal Branding: ${categories.personalBranding || 0}/100`,
    '',
    'Strengths',
    ...(analysis.strengths || []).map((item) => `- ${item}`),
    '',
    'Weaknesses',
    ...(analysis.weaknesses || []).map((item) => `- ${item}`),
    '',
    'Recommendations',
    ...(analysis.recommendations || []).map((item) => `- ${item}`),
    '',
    'ATS Suggestions',
    ...(analysis.atsSuggestions || []).map((item) => `- ${item}`),
    '',
    'Skill Gaps',
    ...(analysis.missingSkills || []).map((item) => `- ${item}`),
  ];
}

export function downloadAdvisorReport(portfolio, analysis) {
  const pageWidth = 612;
  const pageHeight = 792;
  const margin = 54;
  const lineHeight = 16;
  const lines = linesForReport(portfolio, analysis);
  const pages = [];
  let current = [];

  lines.forEach((line) => {
    if (current.length >= 42) {
      pages.push(current);
      current = [];
    }
    current.push(line);
  });
  pages.push(current);

  const objects = [];
  const addObject = (content) => {
    objects.push(content);
    return objects.length;
  };

  const fontId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const pageIds = [];

  pages.forEach((pageLines) => {
    const text = pageLines
      .map((line, index) => `BT /F1 11 Tf ${margin} ${pageHeight - margin - index * lineHeight} Td (${escapeText(line).slice(0, 92)}) Tj ET`)
      .join('\n');
    const contentId = addObject(`<< /Length ${text.length} >>\nstream\n${text}\nendstream`);
    const pageId = addObject(
      `<< /Type /Page /Parent 0 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    pageIds.push(pageId);
  });

  const pagesId = addObject(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`);
  pageIds.forEach((pageId) => {
    objects[pageId - 1] = objects[pageId - 1].replace('/Parent 0 0 R', `/Parent ${pagesId} 0 R`);
  });
  const catalogId = addObject(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const blob = new window.Blob([pdf], { type: 'application/pdf' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${portfolioName(portfolio).toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'portfolio'}-advisor-report.pdf`;
  document.body.appendChild(link);
  link.click();
  URL.revokeObjectURL(link.href);
  link.remove();
}
