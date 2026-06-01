import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new globalThis.URL(`../${path}`, import.meta.url), 'utf8');

test('critical application routes are registered', () => {
  const app = read('src/App.jsx');
  for (const route of [
    '/dashboard',
    '/portfolio/create',
    '/portfolio/generate',
    '/portfolio/preview/:portfolioId',
    '/p/:portfolioId',
    '/recruiter',
    '/collaboration',
    '/review/:reviewId',
  ]) {
    assert.match(app, new RegExp(route.replace(/[/:]/g, '\\$&')));
  }
});

test('Firebase rules cover private, public, recruiter, and review access', () => {
  const rules = read('firestore.rules');
  for (const collection of [
    'generatedPortfolios',
    'recruiters',
    'shortlists',
    'reviewRequests',
    'reviews',
    'portfolioFeedback',
    'portfolioVersions',
  ]) {
    assert.match(rules, new RegExp(`match /${collection}`));
  }
  assert.match(rules, /resource\.data\.visibility in \['public', 'unlisted'\]/);
  assert.match(rules, /accessToken/);
});

test('deployment configuration files exist and point to production assets', () => {
  assert.match(read('vercel.json'), /"outputDirectory": "dist"/);
  assert.match(read('render.yaml'), /uvicorn main:app/);
  assert.match(read('firebase.json'), /"rules": "firestore.rules"/);
  assert.match(read('storage.rules'), /image\/jpeg/);
});

test('environment examples include frontend and backend required variables', () => {
  const env = read('.env.example');
  for (const key of [
    'VITE_FIREBASE_API_KEY',
    'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_PROJECT_ID',
    'VITE_FIREBASE_STORAGE_BUCKET',
    'VITE_FIREBASE_MESSAGING_SENDER_ID',
    'VITE_FIREBASE_APP_ID',
  ]) {
    assert.match(env, new RegExp(key));
  }
  assert.match(read('backend/.env.example'), /GROQ_API_KEY/);
  assert.match(read('backend/.env.example'), /ALLOWED_ORIGINS/);
});
