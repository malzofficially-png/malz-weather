const test = require('node:test');
const assert = require('node:assert/strict');
const { runInNewContext } = require('node:vm');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

function setup(defaultUnit) {
  const nodes = {};
  const saved = {};
  const counts = { requests: 0 };
  const app = {
    URLSearchParams,
    $: id => nodes[id] ??= { setAttribute(k, v) { this[k] = v; } },
    read: () => defaultUnit, save: (key, value) => { saved[key] = value; },
    escapeText: String, reveal() {}, document: { querySelectorAll: () => [] },
    fetch: async () => {
      counts.requests++;
      return { ok: true, json: async () => ({
        current: { temperature_2m: 30, time: '2026-01-01T13:00', weather_code: 1 },
        daily: { time: ['2026-01-01'], weather_code: [61],
          temperature_2m_max: [33], temperature_2m_min: [21] }
      }) };
    }
  };
  runInNewContext(readFileSync(join(__dirname, '../js/app.js'), 'utf8'), app);
  return { app, nodes, counts, saved };
}

test('switching both forecasts uses original values without refetching', async () => {
  const { app, nodes, counts, saved } = setup('C');
  await app.forecast({ name: 'Muar' }, { aborted: false });
  assert.equal(nodes.temp.textContent, '30°C');
  nodes.fahrenheit.onclick();
  assert.equal(nodes.temp.textContent, '86°F');
  assert.match(nodes.days.innerHTML, /91° \/ 70°/);
  assert.equal(saved.unit, 'F');
  assert.equal(nodes.fahrenheit['aria-pressed'], 'true');
  nodes.celsius.onclick();
  assert.match(nodes.days.innerHTML, /33° \/ 21°/);
  assert.equal(counts.requests, 1);
});

test('restores Fahrenheit and keeps missing readings distinct from zero', () => {
  const { app } = setup('F');
  assert.equal(app.temperature(0), '32°');
  assert.equal(app.temperature(-40), '-40°');
  for (const invalid of [null, undefined, NaN]) assert.equal(app.temperature(invalid), '—');
});

test('a superseded response cannot update the displayed location', async () => {
  const { app, nodes } = setup('C');
  await app.forecast({ name: 'Muar' }, { aborted: true });
  assert.equal(nodes.place, undefined);
});
