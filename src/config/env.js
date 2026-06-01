const requiredFrontendEnv = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
];

export function getMissingFrontendEnv() {
  return requiredFrontendEnv.filter((key) => !import.meta.env[key]);
}

export function validateFrontendEnv() {
  const missing = getMissingFrontendEnv();
  if (missing.length) {
    const message = `Missing frontend environment variables: ${missing.join(', ')}`;
    globalThis.console.warn(message);
  }

  return missing;
}

export { requiredFrontendEnv };
