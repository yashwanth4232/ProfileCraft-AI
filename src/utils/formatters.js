export function formatDate(value) {
  if (!value) return 'Not available';

  const date = value?.toDate?.() || new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not available';
  }

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function themeName(themeId, themes) {
  return themes.find((theme) => theme.id === themeId)?.name || themeId || 'Not selected';
}

export function portfolioName(portfolio) {
  return portfolio?.portfolioData?.hero?.name || portfolio?.sourceDraft?.resumeFileName || 'Untitled Portfolio';
}
