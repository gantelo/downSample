type Point = number[];
type Series = Point[];
type Values = number[];
type Threshold = number;

type Props = {
  series: Series;
  threshold: Threshold;
};

const floor = Math.floor;
const abs = Math.abs;

// A coordinate the algorithm can use: not null or undefined, and a finite number once
// coerced (numbers, and Dates, which the `* 1` below turns into timestamps).
const isUsable = (value: unknown): boolean => value !== null && value !== undefined && Number.isFinite(Number(value));

const isUsablePoint = (point: Point | null | undefined): boolean =>
  point !== null && point !== undefined && isUsable(point[0]) && isUsable(point[1]);

export const singularDownSample = ({ series, threshold }: { series: Values; threshold: Threshold }): Values => {
  const seriesToPoints = series.map((value, idx) => [idx, value]);
  return downsample({
    series: seriesToPoints,
    threshold,
  }).map((point) => point[1]);
};

export const downsample = ({ series, threshold }: Props): Series =>
  largestTriangleThreeBuckets(
    // Points with a missing or non-finite x or y are skipped: they cannot be placed on a chart,
    // and a NaN would poison the triangle areas of its whole bucket.
    series.every(isUsablePoint) ? series : series.filter(isUsablePoint),
    // A fractional threshold is rounded down; a missing or NaN one means no downsampling.
    floor(threshold),
  );

const largestTriangleThreeBuckets = (series: Series, threshold: number): Series => {
  const seriesLength: number = series.length;

  if (!(threshold < seriesLength) || threshold <= 0) {
    return series;
  }

  if (threshold === 1) {
    return [series[0]];
  }

  const sampled: Series = [];
  let sampledIndex = 0;

  const bucketSize = (seriesLength - 2) / (threshold - 2);

  let initialPointInTriangle = 0;
  let maxAreaPoint: Point;
  let maxArea: number;
  let area: number;
  let nextPointInTriangle: number;

  sampled[sampledIndex++] = series[initialPointInTriangle]; // Always add the first point

  for (let i = 0; i < threshold - 2; i++) {
    // Calculate point average for next bucket (containing c)
    let averageX = 0;
    let averageY = 0;
    let avgRangeStart = floor((i + 1) * bucketSize) + 1;
    let avgRangeEnd = floor((i + 2) * bucketSize) + 1;
    avgRangeEnd = avgRangeEnd < seriesLength ? avgRangeEnd : seriesLength;

    const avgRangeLength = avgRangeEnd - avgRangeStart;

    for (; avgRangeStart < avgRangeEnd; avgRangeStart++) {
      averageX += series[avgRangeStart][0] * 1; // * 1 enforces Number (value may be Date)
      averageY += series[avgRangeStart][1] * 1;
    }
    averageX /= avgRangeLength;
    averageY /= avgRangeLength;

    // Get range for bucket
    let rangeOffs = floor((i + 0) * bucketSize) + 1;
    const rangeTo = floor((i + 1) * bucketSize) + 1;

    // Point of triangle
    const pointTriangleX = series[initialPointInTriangle][0] * 1;
    const pointTriangleY = series[initialPointInTriangle][1] * 1;

    maxArea = area = -1;
    // Start from the bucket's first point, so a bucket always yields one even if every
    // area overflows to NaN
    maxAreaPoint = series[rangeOffs];
    nextPointInTriangle = rangeOffs;

    for (; rangeOffs < rangeTo; rangeOffs++) {
      // Calculate triangle area over three buckets
      area =
        abs(
          (pointTriangleX - averageX) * (series[rangeOffs][1] - pointTriangleY) -
            (pointTriangleX - series[rangeOffs][0]) * (averageY - pointTriangleY),
        ) * 0.5;
      if (area > maxArea) {
        maxArea = area;
        maxAreaPoint = series[rangeOffs];
        nextPointInTriangle = rangeOffs;
      }
    }

    sampled[sampledIndex++] = maxAreaPoint; // Pick this point from the bucket
    initialPointInTriangle = nextPointInTriangle; // This a is the next a (chosen b)
  }

  sampled[sampledIndex++] = series[seriesLength - 1]; // Always add last

  return sampled;
};
