// Run with Node 24 from frontend using node --test tests/releasePolicy.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { latestRelease, releaseStatus, currentEvidence, series } from '../engine/releasePolicy.ts';

const today = '2026-12-14';
const release = { reportPeriod: '2026-11', releasedAt: '2026-12-01' };
const reading = { current: 51, previous: 50, observedAt: '2026-11-09' };

test('period outranks revision date and input order', () => {
  const revised = { ...release, releasedAt: '2026-12-02' };
  const older = { reportPeriod: '2026-10', releasedAt: today };
  const list = Object.freeze([release, revised, older]);
  assert.equal(latestRelease(list, today), revised);
  assert.equal(latestRelease([...list].reverse(), today), revised);
});

test('ignore impossible, malformed and future releases', () => {
  for (const releasedAt of ['2026-11-31', '2026-10-01', '2026-12-15', '', 'invalid']) {
    assert.equal(latestRelease([{ ...release, releasedAt }], today), undefined);
  }
  assert.equal(latestRelease([release, release], today), undefined);
  assert.equal(latestRelease([], today), undefined);
});

test('35 days inclusive and shorter limits honoured', () => {
  assert.equal(releaseStatus(reading, today), 'Current');
  assert.equal(releaseStatus({ ...reading, maxAgeDays: 34 }, today), 'Stale');
  assert.equal(releaseStatus({ ...reading, maxAgeDays: 90 }, '2026-12-15'), 'Stale');
  assert.equal(releaseStatus(reading, '2026-11-08'), 'Future release');
  assert.equal(releaseStatus(reading, '2026-11-31'), 'Unavailable');
});

test('no invented comparisons or duplicate votes', () => {
  const rows = series.map(([id]) => ({ ...reading, id }));
  assert.equal(currentEvidence(rows, today).length, 5);
  assert.equal(currentEvidence([...rows, rows[0]], today).length, 4);
  for (const previous of [undefined, null, NaN, Infinity]) {
    assert.equal(releaseStatus({ ...reading, previous }, today), 'Level only');
  }
  assert.equal(currentEvidence(rows, '2026-12-15').length, 0);
});

test('December 2026 snapshot keeps CPI visible without scoring a missing comparison', async () => {
  const datasets = [
    ['ismManufacturing', 'manufacturingPMI', 55.4, 55.5],
    ['ismServices', 'servicesPMI', 55.8, 54.5],
    ['employment', 'nonfarmPayrolls', -6, 144],
    ['inflation', 'cpiYearOverYear', 3.7, null],
    ['housing', 'buildingPermits', 1.295, 1.398],
  ];
  const rows = [];
  for (const [name, key, current, previous] of datasets) {
    const data = await import('../data/evidence/' + name + '.ts');
    const row = latestRelease(data[name + 'History'], today);
    assert.equal(row[key], current);
    assert.equal(row['previous' + key[0].toUpperCase() + key.slice(1)], previous);
    rows.push({ id: series[rows.length][0], current, previous, observedAt: row.releasedAt });
  }
  assert.equal(releaseStatus(rows[3], today), 'Level only');
  assert.equal(currentEvidence(rows, today).length, 4);
  assert.equal(currentEvidence(rows, '2026-12-24').length, 3);
});
