import { test } from 'node:test';
import assert from 'node:assert/strict';
import { downsample, singularDownSample } from '../src/index.ts';

const series = [
  [1, 2], [2, 2], [3, 3], [4, 3], [5, 6], [6, 3],
  [7, 3], [8, 5], [9, 4], [10, 4], [11, 1], [12, 2],
];
const values = series.map((point) => point[1]);
const copy = () => series.map((point) => point.slice());

test('keeps the largest-triangle point of each bucket', () => {
  assert.deepEqual(downsample({ series, threshold: 3 }), [[1, 2], [5, 6], [12, 2]]);
  assert.deepEqual(downsample({ series, threshold: 5 }), [[1, 2], [2, 2], [5, 6], [11, 1], [12, 2]]);
});

test('returns exactly threshold points, first and last included', () => {
  for (let threshold = 1; threshold < series.length; threshold++) {
    const sampled = downsample({ series, threshold });
    assert.equal(sampled.length, threshold);
    assert.equal(sampled[0], series[0]);
    if (threshold > 1) assert.equal(sampled[threshold - 1], series[series.length - 1]);
  }
});

test('returns the input itself when there is nothing to cut', () => {
  for (const threshold of [0, -1, series.length, series.length + 1, Infinity, NaN]) {
    assert.equal(downsample({ series, threshold }), series);
  }
  assert.deepEqual(downsample({ series: [], threshold: 3 }), []);
});

test('rounds a fractional threshold down', () => {
  assert.deepEqual(downsample({ series, threshold: 3.5 }), downsample({ series, threshold: 3 }));
  assert.deepEqual(downsample({ series, threshold: 2.5 }), [[1, 2], [12, 2]]);
  assert.equal(downsample({ series, threshold: 10.5 }).length, 10);
});

test('skips points with a NaN, null or infinite coordinate', () => {
  const withGaps: number[][] = copy();
  withGaps[5][1] = NaN;
  withGaps[6][1] = null as unknown as number;
  withGaps[7][0] = Infinity;
  const clean = series.filter((_, idx) => idx < 5 || idx > 7);
  assert.deepEqual(downsample({ series: withGaps, threshold: 5 }), downsample({ series: clean, threshold: 5 }));

  const firstMissing = copy();
  firstMissing[0][1] = NaN;
  assert.deepEqual(downsample({ series: firstMissing, threshold: 3 })[0], [2, 2]);

  assert.deepEqual(downsample({ series: [[0, NaN], [1, NaN]], threshold: 3 }), []);
});

test('accepts Date x values', () => {
  const dated = series.map(([x, y]) => [new Date(Date.UTC(2020, 0, x)) as unknown as number, y]);
  const sampled = downsample({ series: dated, threshold: 3 });
  assert.deepEqual(sampled.map((point) => point[1]), [2, 6, 2]);
});

test('singularDownSample uses the index as x', () => {
  assert.deepEqual(singularDownSample({ series: values, threshold: 3 }), [2, 6, 2]);
  assert.deepEqual(singularDownSample({ series: values, threshold: 1 }), [2]);
});

test('singularDownSample skips missing values', () => {
  const withGaps = values.slice();
  withGaps[1] = NaN;
  withGaps[3] = null as unknown as number;
  assert.deepEqual(singularDownSample({ series: withGaps, threshold: 3 }), [2, 6, 2]);
});
