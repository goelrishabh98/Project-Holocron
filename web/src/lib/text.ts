const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** Small counts as words ("seven projects"), larger ones as digits. */
export function countWord(n: number): string {
  return WORDS[n] ?? String(n);
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return n === 1 ? one : many;
}

/** "PCB Design" stays as written; sentence text gets its first letter lowered so it can follow a lead-in. */
export function lowerFirst(s: string): string {
  if (s.length < 2) return s.toLowerCase();
  // Leave acronyms and names such as "FPGA-driven" or "UM Solar Car" alone.
  return /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
}

/** First four-digit year in a free-form date such as "2022 - Present". */
export function firstYear(date: string): number {
  const m = /\d{4}/.exec(date);
  return m ? Number(m[0]) : 0;
}

/** "2022 - Present" reads better as "2022 to present" in running labels. */
export function dateRange(date: string): string {
  return date.replace(/\s*[-–]\s*/g, " to ").replace(/Present/g, "present");
}
