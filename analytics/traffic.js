const aiSources = ['ChatGPT', 'Claude', 'Perplexity', 'Gemini', 'Copilot', 'Grok', 'DeepSeek'];
const sources = [...aiSources, 'Google', 'Bing', 'LinkedIn', 'GitHub', 'Reddit', 'X',
  'Other sites', 'Same site', 'Direct / unknown'];

const agents = [
  [/GPTBot|OAI-SearchBot|ChatGPT-User/i, 'OpenAI'],
  [/Claude(Bot|Web|-User|-SearchBot)|anthropic-ai/i, 'Anthropic'],
  [/Perplexity(Bot|-User)/i, 'Perplexity'],
  [/Google-CloudVertexBot|GoogleAgent-Mariner|Google-NotebookLM/i, 'Google AI'],
  [/Bytespider|DeepSeekBot|Amazonbot|cohere-ai|Meta-External(Agent|Fetcher)/i, 'Other possible AI'],
];

export function classify(userAgent, source, country, gap) {
  const agent = agents.find(([pattern]) => pattern.test(userAgent));
  if (agent) return { aiBot: agent[1] };
  if (!userAgent || /bot|crawler|spider|slurp|headless|preview|facebookexternalhit|lighthouse|curl\/|wget\//i.test(userAgent)) {
    return { otherBot: 'Other automation' };
  }
  return {
    country: /^[A-Z]{2}$/.test(country) ? country : 'XX',
    source: sources.includes(source) ? source : 'Direct / unknown',
    gap: /^(?:[0-9]|[12][0-9]|30)$/.test(gap) ? gap : 'unknown',
  };
}

export function report(rows, today, days) {
  const start = today - days + 1;
  const daily = Array.from({ length: days }, (_, i) => ({ day: start + i, views: 0, visitors: 0 }));
  const totals = { views: 0, visitors: 0, unknown: 0, aiReferrals: 0, aiBots: 0, otherBots: 0 };
  const groups = { country: {}, source: {}, aiBot: {} };
  for (const { day, metric, label, count } of rows) {
    const point = daily[day - start];
    if (!point) continue;
    if (metric === 'gap') {
      totals.views += count;
      point.views += count;
      // A browser's first view in this window has no prior view within it.
      if (label === 'unknown') totals.unknown += count;
      else if (day - Number(label) < start) totals.visitors += count;
      if (Number(label) > 0) point.visitors += count;
    } else if (metric === 'otherBot') {
      totals.otherBots += count;
    } else {
      const group = groups[metric];
      group[label] = (group[label] || 0) + count;
      if (metric === 'aiBot') totals.aiBots += count;
      if (metric === 'source' && aiSources.includes(label)) totals.aiReferrals += count;
    }
  }
  return { daily, totals, groups };
}
