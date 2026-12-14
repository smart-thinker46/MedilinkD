/**
 * Zero-dependency arbitrary-scale fixed-point Decimal arithmetic for
 * Medilink-Desktop financial calculations, receipt printing, and exports.
 * Uses BigInt scaled integer arithmetic internally so UI calculations
 * never suffer IEEE-754 binary floating-point drift (e.g. 0.1 + 0.2,
 * Math.round(1.005 * 100)).
 */

const INTERNAL_SCALE = 8;
const INTERNAL_FACTOR = 10n ** BigInt(INTERNAL_SCALE);

const CURRENCY_DECIMALS: Record<string, number> = {
  JPY: 0,
  KRW: 0,
  VND: 0,
  RWF: 0,
  BIF: 0,
  XAF: 0,
  XOF: 0,
  BHD: 3,
  IQD: 3,
  JOD: 3,
  KWD: 3,
  LYD: 3,
  OMR: 3,
  TND: 3,
};

export function resolveDesktopCurrencyScale(
  currencyOrPrecision?: string | number | null,
  fallback = 2,
): number {
  if (typeof currencyOrPrecision === "number" && Number.isFinite(currencyOrPrecision)) {
    return Math.max(0, Math.min(4, Math.trunc(currencyOrPrecision)));
  }
  const code = String(currencyOrPrecision || "").trim().toUpperCase();
  if (code && Object.prototype.hasOwnProperty.call(CURRENCY_DECIMALS, code)) {
    return CURRENCY_DECIMALS[code];
  }
  return Math.max(0, Math.min(4, Math.trunc(fallback)));
}

/** Parses decimal input into scaled BigInt at INTERNAL_SCALE (10^8). */
function parseToScaled(value: unknown): bigint {
  if (value === null || value === undefined || value === "") return 0n;
  const raw = typeof value === "number"
    ? (Number.isFinite(value) ? value.toString() : "0")
    : String(value).trim();
  if (!raw) return 0n;

  // Handle scientific notation safely if emitted by JSON numbers
  let normalized = raw.replace(/,/g, "");
  if (/[eE]/.test(normalized)) {
    const n = Number(normalized);
    if (!Number.isFinite(n)) return 0n;
    normalized = n.toFixed(INTERNAL_SCALE + 2);
  }

  const m = normalized.match(/^([+-])?(\d*)(?:\.(\d*))?$/);
  if (!m) return 0n;

  const sign = m[1] === "-" ? -1n : 1n;
  const intPart = m[2] || "0";
  const fracPart = m[3] || "";

  const paddedFrac = (fracPart + "0".repeat(INTERNAL_SCALE + 1)).slice(0, INTERNAL_SCALE);
  const nextDigit = Number((fracPart + "0".repeat(INTERNAL_SCALE + 1)).charAt(INTERNAL_SCALE) || "0");
  let magnitude = BigInt(intPart) * INTERNAL_FACTOR + BigInt(paddedFrac || "0");
  if (nextDigit >= 5) {
    magnitude += 1n;
  }
  return sign * magnitude;
}

/** Rounds a scaled INTERNAL_SCALE BigInt using ROUND_HALF_UP to target scale. */
function roundScaled(scaled: bigint, targetScale: number): bigint {
  const s = Math.max(0, Math.min(INTERNAL_SCALE, Math.trunc(targetScale)));
  const drop = INTERNAL_SCALE - s;
  if (drop === 0) return scaled;
  const divisor = 10n ** BigInt(drop);
  const sign = scaled < 0n ? -1n : 1n;
  const abs = scaled < 0n ? -scaled : scaled;
  const q = abs / divisor;
  const r = abs % divisor;
  const rounded = r * 2n >= divisor ? q + 1n : q;
  return sign * rounded * divisor;
}

function scaledToNumber(scaled: bigint, scale = 2): number {
  const rounded = roundScaled(scaled, scale);
  const s = Math.max(0, Math.min(INTERNAL_SCALE, Math.trunc(scale)));
  const divisor = 10n ** BigInt(INTERNAL_SCALE - s);
  const shifted = rounded / divisor;
  const sign = shifted < 0n ? "-" : "";
  const absStr = (shifted < 0n ? -shifted : shifted).toString();
  if (s === 0) return Number(`${sign}${absStr}`);
  const padded = absStr.padStart(s + 1, "0");
  const intPart = padded.slice(0, -s);
  const fracPart = padded.slice(-s);
  return Number(`${sign}${intPart}.${fracPart}`);
}

export function decRound(value: unknown, currencyOrScale: string | number = 2): number {
  const scale = resolveDesktopCurrencyScale(currencyOrScale, 2);
  return scaledToNumber(parseToScaled(value), scale);
}

export function decSum(values: ReadonlyArray<unknown>, currencyOrScale: string | number = 2): number {
  const scale = resolveDesktopCurrencyScale(currencyOrScale, 2);
  let acc = 0n;
  for (const val of values) {
    acc += parseToScaled(val);
  }
  return scaledToNumber(acc, scale);
}

export function decAdd(a: unknown, b: unknown, currencyOrScale: string | number = 2): number {
  return decSum([a, b], currencyOrScale);
}

export function decSub(a: unknown, b: unknown, currencyOrScale: string | number = 2): number {
  const scale = resolveDesktopCurrencyScale(currencyOrScale, 2);
  return scaledToNumber(parseToScaled(a) - parseToScaled(b), scale);
}

export function decMul(a: unknown, b: unknown, currencyOrScale: string | number = 2): number {
  const scale = resolveDesktopCurrencyScale(currencyOrScale, 2);
  const sa = parseToScaled(a);
  const sb = parseToScaled(b);
  // (sa * sb) / INTERNAL_FACTOR with half-up rounding
  const prod = sa * sb;
  const sign = prod < 0n ? -1n : 1n;
  const abs = prod < 0n ? -prod : prod;
  const q = abs / INTERNAL_FACTOR;
  const r = abs % INTERNAL_FACTOR;
  const unscaled = sign * (r * 2n >= INTERNAL_FACTOR ? q + 1n : q);
  return scaledToNumber(unscaled, scale);
}

export function decLineTotal(
  quantity: unknown,
  unitPrice: unknown,
  discountPercent: unknown = 0,
  currencyOrScale: string | number = 2,
): number {
  const scale = resolveDesktopCurrencyScale(currencyOrScale, 2);
  const gross = parseToScaled(decMul(quantity, unitPrice, 4));
  const pct = parseToScaled(discountPercent);
  if (pct <= 0n) return scaledToNumber(gross, scale);
  const hundred = 100n * INTERNAL_FACTOR;
  const clampedPct = pct > hundred ? hundred : pct;
  const net = (gross * (hundred - clampedPct)) / hundred;
  return scaledToNumber(net, scale);
}

export function formatMoneyExact(
  value: unknown,
  options?: { currency?: string; precision?: number; prefix?: string },
): string {
  const scale = resolveDesktopCurrencyScale(options?.precision ?? options?.currency, 2);
  const rounded = decRound(value, scale);
  const prefix = options?.prefix ?? (options?.currency ? `${options.currency} ` : "Ksh ");
  return `${prefix}${rounded.toLocaleString("en-KE", {
    minimumFractionDigits: scale,
    maximumFractionDigits: scale,
  })}`;
}

export function validateMonetaryInput(raw: unknown, allowNegative = false): number {
  const trimmed = String(raw ?? "").trim().replace(/,/g, "");
  if (!trimmed) return 0;
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return 0;
  if (!allowNegative && num < 0) return 0;
  return decRound(trimmed, 4);
}
