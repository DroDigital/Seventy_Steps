// The controllers' worker as it ships, with the clock of its 8 ms look written down.
const looks = [];
const real = globalThis.setInterval;
globalThis.setInterval = (fn, ms, ...a) => (ms === 8 ? real(() => { looks.push(performance.now()); fn(...a); }, ms) : real(fn, ms, ...a));
process.parentPort.on('message', ({ data }) => {
  if (data?.type === 'from') looks.length = 0;
  if (data?.type !== 'tell') return;
  const gaps = looks.slice(1).map((t, i) => t - looks[i]).sort((a, b) => a - b);
  const q = (p) => Number(gaps[Math.min(gaps.length - 1, Math.floor(p * gaps.length))].toFixed(2));
  process.parentPort.postMessage({ type: 'pace', looks: looks.length, perSecond: Number((1000 * gaps.length / (looks.at(-1) - looks[0])).toFixed(1)), p50: q(0.5), p95: q(0.95), p99: q(0.99), p999: q(0.999), max: q(1), over16: gaps.filter((g) => g > 16.7).length });
});
await import(process.argv[2]);
