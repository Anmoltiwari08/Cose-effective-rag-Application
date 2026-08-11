/**
 * Calculates statistical metrics (min, max, mean, p50, p95) from an array of numbers.
 * @param {number[]} values
 * @returns {Object} { count, min, max, mean, p50, p95 }
 */
export function calculateLatencyStats(values) {
  if (!values || values.length === 0) {
    return { count: 0, min: 0, max: 0, mean: 0, p50: 0, p95: 0 };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const count = sorted.length;
  const min = sorted[0];
  const max = sorted[count - 1];
  const sum = sorted.reduce((acc, val) => acc + val, 0);
  const mean = Math.round((sum / count) * 100) / 100;

  const getPercentile = (p) => {
    const index = Math.ceil((p / 100) * count) - 1;
    return sorted[Math.max(0, Math.min(index, count - 1))];
  };

  return {
    count,
    min: Math.round(min * 100) / 100,
    max: Math.round(max * 100) / 100,
    mean,
    p50: Math.round(getPercentile(50) * 100) / 100,
    p95: Math.round(getPercentile(95) * 100) / 100,
  };
}
