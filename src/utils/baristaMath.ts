const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function normalizeDigitsToAscii(input: string): string {
  return input
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[٫،,]/g, '.')
    .trim();
}

export function parseNumericInput(value: string | number | undefined | null): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (!value) return null;
  const normalized = normalizeDigitsToAscii(value);
  const match = normalized.match(/-?\d+(\.\d+)?/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Extraction Yield formula: EY (%) = [TDS (%) * Beverage Weight (g)] / Dose (g)
 */
export function calculateEY(
  tdsInput: string | number,
  beverageInput: string | number,
  doseInput: string | number,
): number | null {
  const tds = parseNumericInput(tdsInput);
  const bev = parseNumericInput(beverageInput);
  const dose = parseNumericInput(doseInput);
  if (tds === null || bev === null || dose === null || dose <= 0 || tds < 0 || bev <= 0) {
    return null;
  }
  return Number(((tds * bev) / dose).toFixed(2));
}

export function calculateBrewRatio(
  doseInput: string | number,
  yieldInput: string | number,
): string | null {
  const dose = parseNumericInput(doseInput);
  const y = parseNumericInput(yieldInput);
  if (dose === null || y === null || dose <= 0 || y <= 0) {
    return null;
  }
  return `1:${(y / dose).toFixed(2).replace(/\.00$/, '')}`;
}

export interface RepeatabilityStats {
  count: number;
  avg: number;
  min: number;
  max: number;
  range: number;
}

export function computeRepeatabilityStats(
  values: Array<string | number>,
): RepeatabilityStats | null {
  const nums = values
    .map((v) => parseNumericInput(v))
    .filter((v): v is number => v !== null);
  if (nums.length === 0) return null;
  const sum = nums.reduce((acc, n) => acc + n, 0);
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  return {
    count: nums.length,
    avg: Number((sum / nums.length).toFixed(2)),
    min: Number(min.toFixed(2)),
    max: Number(max.toFixed(2)),
    range: Number((max - min).toFixed(2)),
  };
}

/**
 * Extracts average TDS from strings like "9.1 / 9.2 -> 9.15" or "9.1, 9.3"
 */
export function parseAverageTdsFromReadings(readings: string): number | null {
  if (!readings || !readings.trim()) return null;
  const normalized = normalizeDigitsToAscii(readings);
  // If user explicitly wrote an arrow like "9.1 / 9.2 -> 9.15", prefer the value after arrow
  const arrowParts = normalized.split(/->|→|=/);
  if (arrowParts.length > 1) {
    const afterArrow = parseNumericInput(arrowParts[arrowParts.length - 1]);
    if (afterArrow !== null) return afterArrow;
  }
  const matches = normalized.match(/\d+(\.\d+)?/g);
  if (!matches || matches.length === 0) return null;
  const nums = matches.map(Number).filter((n) => Number.isFinite(n) && n > 0 && n <= 30);
  if (nums.length === 0) return null;
  return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
}

export function mapTimeToSvgY(timeSeconds: number): number {
  // Chart Y axis runs from 34s (y=15) down to 22s (y=117)
  const clamped = Math.max(20, Math.min(36, timeSeconds));
  const ratio = (34 - clamped) / (34 - 22);
  return Number((15 + ratio * (117 - 15)).toFixed(1));
}
