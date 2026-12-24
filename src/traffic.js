const sources = [
  ['ChatGPT', ['chatgpt.com', 'chat.openai.com']],
  ['Claude', ['claude.ai']],
  ['Perplexity', ['perplexity.ai']],
  ['Gemini', ['gemini.google.com']],
  ['Copilot', ['copilot.microsoft.com']],
  ['Grok', ['grok.com']],
  ['DeepSeek', ['chat.deepseek.com']],
  ['Google', ['google.com']],
  ['Bing', ['bing.com']],
  ['LinkedIn', ['linkedin.com', 'lnkd.in']],
  ['GitHub', ['github.com']],
  ['Reddit', ['reddit.com']],
  ['X', ['x.com', 'twitter.com', 't.co']],
  ['Same site', ['kingsleyszeto.me']],
];

export function sourceFor(referrer) {
  if (!referrer) return 'Direct / unknown';
  const host = new URL(referrer).hostname;
  const match = sources.find(([, hosts]) => hosts.some((h) => host === h || host.endsWith(`.${h}`)));
  return match ? match[0] : 'Other sites';
}

export async function recordView(endpoint) {
  if (!endpoint || window.location.origin !== 'https://kingsleyszeto.me'
    || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;

  const today = Math.floor(Date.now() / 86400000);
  const key = 'portfolio.lastViewDay';
  const params = new URLSearchParams({ source: sourceFor(document.referrer) });
  try {
    const previous = Number(window.localStorage.getItem(key));
    const gap = today - previous;
    params.set('gap', Number.isInteger(gap) && gap >= 0 ? Math.min(gap, 30) : 30);
  } catch {
    // With storage blocked, count only the page view.
  }

  const response = await fetch(`${endpoint}/view?${params}`, {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
  });
  if (response.ok && params.has('gap')) window.localStorage.setItem(key, today);
}
