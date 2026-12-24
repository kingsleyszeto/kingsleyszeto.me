import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, report } from './traffic.js';

test('AI referrals count as views, automated agents do not', () => {
  assert.deepEqual(classify('Mozilla/5.0', 'Claude', 'HK', '3'), {
    country: 'HK', source: 'Claude', gap: '3',
  });
  assert.deepEqual(classify('Mozilla/5.0 (compatible; GPTBot/1.1)', 'Claude', 'US', '0'),
    { aiBot: 'OpenAI' });
  assert.deepEqual(classify('Googlebot', '', 'CA', '0'), { otherBot: 'Other automation' });
});

test('untrusted labels cannot add arbitrary buckets', () => {
  assert.deepEqual(classify('Mozilla', 'constructor', 'Palo Alto', '-5'), {
    country: 'XX', source: 'Direct / unknown', gap: 'unknown',
  });
});

test('a returning browser counts once per window even with repeat views', () => {
  const rows = [
    { day: 3, metric: 'gap', label: '30', count: 1 },
    { day: 5, metric: 'gap', label: '2', count: 1 },
    { day: 7, metric: 'gap', label: '2', count: 1 },
    { day: 7, metric: 'gap', label: '0', count: 2 },
    { day: 7, metric: 'gap', label: 'unknown', count: 1 },
    { day: 7, metric: 'aiBot', label: 'OpenAI', count: 2 },
    { day: 7, metric: 'source', label: 'ChatGPT', count: 1 },
  ];
  for (const days of [1, 7, 30]) {
    const { totals, daily } = report(rows, 7, days);
    assert.deepEqual(totals, {
      visitors: 1, views: days === 1 ? 4 : 6, unknown: 1,
      aiBots: 2, otherBots: 0, aiReferrals: 1,
    });
    assert.deepEqual(daily.at(-1), { day: 7, views: 4, visitors: 1 });
    assert.equal(daily.length, days);
  }
});
