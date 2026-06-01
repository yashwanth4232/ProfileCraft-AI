export const REQUIRED_SECTIONS = [
  'Name',
  'Contact Information',
  'Professional Summary',
  'Skills',
  'Education',
  'Projects',
];

export const RECOMMENDED_SECTIONS = ['Experience', 'Certifications', 'GitHub', 'LinkedIn'];

const sectionPatterns = {
  Name: /(^|\n)\s*[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}\s*(\n|$)/,
  'Contact Information': /([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})|(\+?\d[\d\s().-]{7,}\d)/i,
  'Professional Summary': /\b(summary|professional summary|profile|objective|about me)\b/i,
  Skills: /\b(skills|technical skills|core competencies|technologies)\b/i,
  Education: /\b(education|degree|university|college|bachelor|master|b\.tech|m\.tech|mba)\b/i,
  Projects: /\b(projects|project experience|portfolio projects|academic projects)\b/i,
  Experience: /\b(experience|work experience|employment|internship|professional experience)\b/i,
  Certifications: /\b(certifications|certificates|certified|courses)\b/i,
  GitHub: /\bgithub\b|github\.com\//i,
  LinkedIn: /\blinkedin\b|linkedin\.com\//i,
};

function normalizeManualValue(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function validateResumeText(resumeText, manualFields = {}) {
  const text = resumeText || '';
  const sections = [...REQUIRED_SECTIONS, ...RECOMMENDED_SECTIONS];

  const sectionStatus = sections.reduce((status, section) => {
    const pattern = sectionPatterns[section];
    const isPresentInResume = pattern ? pattern.test(text) : false;
    const isProvidedManually = normalizeManualValue(manualFields[section]).length > 0;

    return {
      ...status,
      [section]: isPresentInResume || isProvidedManually,
    };
  }, {});

  const missingRequiredSections = REQUIRED_SECTIONS.filter((section) => !sectionStatus[section]);
  const missingRecommendedSections = RECOMMENDED_SECTIONS.filter((section) => !sectionStatus[section]);
  const missingSections = [...missingRequiredSections, ...missingRecommendedSections];
  const completedSections = sections.length - missingSections.length;
  const readinessScore = Math.round((completedSections / sections.length) * 100);

  return {
    sectionStatus,
    requiredSections: REQUIRED_SECTIONS,
    recommendedSections: RECOMMENDED_SECTIONS,
    missingRequiredSections,
    missingRecommendedSections,
    missingSections,
    readinessScore,
    canContinue: missingRequiredSections.length === 0,
  };
}
