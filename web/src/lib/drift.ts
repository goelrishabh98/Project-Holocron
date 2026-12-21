/** Fixed pseudo-random number in [0, 1) for item i and channel k, so drift values are the same on every build. */
export function hash(i: number, k: number): number {
  const v = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

/** Where card j of n sits on the 12-track field: loose, staggered, never a tidy grid. */
export function place(n: number, row: number, j: number): { gc: string; mt: number } {
  if (n === 3) return { gc: ["1 / span 5", "7 / span 6", "3 / span 6"][j], mt: [0, 44, 6][j] };
  if (row % 2) return { gc: j % 2 ? "7 / span 6" : "1 / span 5", mt: j % 2 ? 40 : 0 };
  return { gc: j % 2 ? "8 / span 5" : "2 / span 5", mt: j % 2 ? 0 : 34 };
}

const AMP = [22, 10, 16, 8, 20, 12, 14];
/** How far item i shifts against the pointer, in px. */
export function parallax(i: number): string {
  const a = AMP[i % AMP.length];
  return `${a},${(a * 0.6).toFixed(1)}`;
}
