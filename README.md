# downsample-lttb-ts

[![npm](https://img.shields.io/npm/v/downsample-lttb-ts)](https://www.npmjs.com/package/downsample-lttb-ts)

Reduce a long series of numbers to far fewer points that keep its overall visual shape, so a
chart can be drawn from a small sample instead of every value.

It is a small TypeScript port of the **Largest-Triangle-Three-Buckets (LTTB)** algorithm
designed by Sveinn Steinarsson. No runtime dependencies, typings included.

## Install

```sh
npm install downsample-lttb-ts
```

```sh
yarn add downsample-lttb-ts
```

## Usage

### `[x, y]` pairs: `downsample`

```ts
import { downsample } from 'downsample-lttb-ts';

// A series as an array of [x, y] pairs, x ascending
const series = [
  [1, 2], [2, 2], [3, 3], [4, 3], [5, 6], [6, 3],
  [7, 3], [8, 5], [9, 4], [10, 4], [11, 1], [12, 2],
];

// Keep 3 points
const sampled = downsample({ series, threshold: 3 });

console.log(sampled);
// [ [ 1, 2 ], [ 5, 6 ], [ 12, 2 ] ]
```

### Plain array of values: `singularDownSample`

When you only have the y values, the array index is used as x:

```ts
import { singularDownSample } from 'downsample-lttb-ts';

const values = [2, 2, 3, 3, 6, 3, 3, 5, 4, 4, 1, 2];

console.log(singularDownSample({ series: values, threshold: 3 }));
// [ 2, 6, 2 ]
```

## API

```ts
downsample({ series, threshold }: { series: number[][]; threshold: number }): number[][]
singularDownSample({ series, threshold }: { series: number[]; threshold: number }): number[]
```

- `series`: for `downsample`, an array of `[x, y]` points sorted by x; for
  `singularDownSample`, an array of y values.
- `threshold`: how many points to return. A fractional value is rounded down.

Behaviour:

- The result has exactly `threshold` points. The first and last points are always kept
  (with `threshold: 1`, only the first). The points in between are the ones that form the
  largest triangle with their neighbours, one per bucket.
- Points whose x or y is `null`, `undefined`, `NaN` or infinite are skipped, so gaps in
  the data are dropped rather than breaking the result. With `singularDownSample` the
  remaining values keep their original index as x.
- x values may be `Date` objects; they are compared as timestamps.
- The returned points are the same array objects as in the input; they are not copied.
- If `threshold` is greater than or equal to the number of usable points, `0` or less, or
  `NaN`, nothing is cut: you get `series` itself back (or, if points were skipped, a new
  array of the usable ones).
- x values should be in ascending order; the algorithm assumes it and does not sort.

## How it works

The series is split into `threshold - 2` buckets between the fixed first and last points.
For each bucket, the algorithm picks the point that makes the largest triangle with the
point chosen in the previous bucket and the average of the next bucket. It runs in a single
pass, O(n). For the full description see Sveinn Steinarsson's thesis,
[Downsampling Time Series for Visual Representation](http://hdl.handle.net/1946/15343).

## Development

The scripts use Yarn 1 and the repository keeps a `yarn.lock`.

```sh
yarn install
yarn build   # eslint, then prettier (rewrites src/ in place), then tsc to dist/
yarn test    # node:test suite in test/, run directly from the TypeScript source
```

The tests need Node.js 22.18 or later, which runs TypeScript files without a compile step.

## Credits

- Author: Gabriel Antelo
- Algorithm and original JavaScript implementation:
  [Sveinn Steinarsson, flot-downsample](https://github.com/sveinn-steinarsson/flot-downsample) (MIT)
- Reference port: [Matej Drolc, downsample-lttb](https://github.com/pingec/downsample-lttb) (MIT)

## License

ISC, as declared in `package.json`.
