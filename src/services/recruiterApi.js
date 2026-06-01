const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export async function matchJobToPortfolio(portfolio, jobDescription) {
  const response = await fetch(`${API_BASE_URL}/api/match-job`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ portfolio, jobDescription }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || 'Job match analysis failed.');
  }

  const result = await response.json();
  return result.match;
}
