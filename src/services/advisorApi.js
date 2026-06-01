const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

async function postJson(path, body, fallbackMessage) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || fallbackMessage);
  }

  return response.json();
}

export async function analyzePortfolio(portfolio, targetRole) {
  const response = await postJson(
    '/api/analyze-portfolio',
    { portfolio, targetRole },
    'Portfolio analysis failed.',
  );

  return response.analysis;
}

export async function improvePortfolioContent(portfolio, improvementType, targetRole) {
  const response = await postJson(
    '/api/improve-portfolio',
    { portfolio, improvementType, targetRole },
    'Portfolio improvement failed.',
  );

  return response.improvement;
}
