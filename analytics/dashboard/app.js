const el = (id) => document.getElementById(id);
const number = (value) => value.toLocaleString('en-US');
const date = (day) => new Date(day * 86400000).toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', timeZone: 'UTC',
});
const region = new Intl.DisplayNames(['en'], { type: 'region' });
const periods = document.querySelectorAll('[data-days]');
let days = 7;
let pending;

function ranking(id, values, total) {
  const block = el(id);
  block.replaceChildren();
  const sorted = Object.entries(values).sort((a, b) => b[1] - a[1]);
  if (!sorted.length) block.textContent = id === 'aiBot' ? 'No bots detected.' : 'No views yet.';
  for (const [name, count] of sorted) {
    const row = document.createElement('div');
    row.className = 'row';
    const label = id === 'country' ? (name === 'XX' ? 'Unknown' : region.of(name)) : name;
    const value = document.createElement('strong');
    value.textContent = number(count);
    row.append(label, value);
    const bar = document.createElement('meter');
    bar.max = total;
    bar.value = count;
    bar.setAttribute('aria-label', label);
    block.append(row, bar);
  }
}

function chart(points) {
  el('history').hidden = points.length === 1;
  el('chart').replaceChildren();
  el('start').textContent = date(points[0].day);
  el('end').textContent = date(points.at(-1).day);
  const max = Math.max(1, ...points.map((point) => point.views));
  for (const { day, views, visitors } of points) {
    const button = document.createElement('button');
    const summary = date(day) + ' · Visitors ' + number(visitors) + ' · Views ' + number(views);
    button.setAttribute('aria-label', summary);
    for (const count of [visitors, views]) {
      const bar = document.createElement('i');
      bar.style.height = count / max * 100 + '%';
      button.append(bar);
    }
    function inspect() {
      el('chart').querySelector('.current')?.classList.remove('current');
      button.classList.add('current');
      el('detail').textContent = summary;
    }
    button.onmouseenter = button.onfocus = button.onclick = inspect;
    el('chart').append(button);
  }
  el('chart').lastChild.click();
}

function render({ daily, totals, groups }) {
  for (const metric of ['views', 'visitors', 'aiReferrals', 'aiBots']) {
    el(metric).textContent = number(totals[metric]);
  }
  const hits = totals.aiBots + totals.otherBots;
  el('empty').hidden = Boolean(hits || totals.views);
  el('unknown').textContent = totals.unknown
    ? 'Views excluded from visitor estimates due to unavailable storage — ' + number(totals.unknown) : '';
  chart(daily);
  ranking('country', groups.country, totals.views);
  ranking('source', groups.source, totals.views);
  if (totals.otherBots) groups.aiBot['Other automation'] = totals.otherBots;
  ranking('aiBot', groups.aiBot, hits);
  el('message').textContent = 'Updated ' + new Date().toLocaleTimeString();
  el('board').hidden = false;
}

async function load() {
  pending?.abort();
  const key = location.hash.slice(1);
  el('board').hidden = true;
  if (!/^[a-f0-9]{64}$/.test(key)) {
    el('message').textContent = 'Open your full private bookmark to view traffic.';
    return;
  }
  pending = new AbortController();
  el('message').textContent = 'Loading…';
  try {
    const response = await fetch('/stats?days=' + days, {
      headers: { Authorization: 'Bearer ' + key },
      cache: 'no-store',
      signal: pending.signal,
    });
    if (response.status === 404) {
      el('message').textContent = 'This private link is invalid or has expired.';
      return;
    }
    if (!response.ok) throw new Error();
    render(await response.json());
  } catch (error) {
    if (error.name !== 'AbortError') el('message').textContent = 'Couldn’t load traffic. Try refreshing.';
  }
}

for (const button of periods) {
  button.onclick = () => {
    days = Number(button.dataset.days);
    for (const option of periods) option.setAttribute('aria-pressed', option === button);
    load();
  };
}
window.onhashchange = el('refresh').onclick = load;
load();
