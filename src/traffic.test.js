/* eslint-env jest */
import { sourceFor } from './traffic';

test('classifies referrers by hostname without forwarding paths or search terms', () => {
  expect(sourceFor('https://chatgpt.com/c/private')).toBe('ChatGPT');
  expect(sourceFor('https://chat.openai.com/')).toBe('ChatGPT');
  expect(sourceFor('https://gemini.google.com/app')).toBe('Gemini');
  expect(sourceFor('https://www.google.com/search?q=test')).toBe('Google');
  expect(sourceFor('https://notchatgpt.com/')).toBe('Other sites');
  expect(sourceFor('https://claude.ai.example.com/')).toBe('Other sites');
  expect(sourceFor('')).toBe('Direct / unknown');
});
