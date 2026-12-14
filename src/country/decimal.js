// ─────────────────────────────────────────────
// decimal.js — exact fixed-point arithmetic for money.
//
// Values are stored as BigInt counts of 1e-10 units, so 0.1 + 0.2 === 0.3
// exactly. Rounding is explicit and always ROUND_HALF_UP (away from zero),
// the convention used for VAT/GST amounts.
//
// No dependency is added: this keeps package.json unchanged. It can be
// swapped for decimal.js/big.js later behind the same small API.
// ─────────────────────────────────────────────

const SCALE_DIGITS = 10;
const SCALE = 10n ** BigInt(SCALE_DIGITS);

/** Divide a by b (BigInt), rounding half away from zero. */
function divRound(a, b) {
  if (b === 0n) throw new RangeError("Division by zero");
  const neg = (a < 0n) !== (b < 0n);
  const absA = a < 0n ? -a : a;
  const absB = b < 0n ? -b : b;
  let q = absA / absB;
  const r = absA % absB;
  if (r * 2n >= absB) q += 1n;
  return neg ? -q : q;
}

function parseToUnits(input) {
  if (input instanceof Dec) return input.units;
  if (typeof input === "bigint") return input * SCALE;
  if (input === null || input === undefined || input === "") return 0n;

  let str;
  if (typeof input === "number") {
    if (!Number.isFinite(input)) throw new RangeError(`Invalid amount: ${input}`);
    // toPrecision(15) avoids binary noise (e.g. 0.1+0.2 → 0.300000000000000)
    str = Number(input.toPrecision(15)).toString();
  } else {
    str = String(input).trim().replace(/,/g, "");
  }

  // Expand exponent notation (e.g. "1e-7")
  const expMatch = /^([+-]?)(\d*\.?\d+)e([+-]?\d+)$/i.exec(str);
  if (expMatch) {
    const [, sign, mantissa, expStr] = expMatch;
    const exp = Number(expStr);
    const [intPart, fracPart = ""] = mantissa.split(".");
    let digits = intPart + fracPart;
    let pointPos = intPart.length + exp;
    if (pointPos <= 0) { digits = "0".repeat(1 - pointPos) + digits; pointPos = 1; }
    if (pointPos > digits.length) digits = digits + "0".repeat(pointPos - digits.length);
    str = `${sign}${digits.slice(0, pointPos)}.${digits.slice(pointPos)}`;
  }

  const m = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(str);
  if (!m || (m[2] === "" && (m[3] === undefined || m[3] === ""))) {
    throw new RangeError(`Invalid amount: ${input}`);
  }
  const [, sign, intDigits, fracDigits = ""] = m;
  let units = BigInt(intDigits || "0") * SCALE;
  if (fracDigits.length <= SCALE_DIGITS) {
    units += BigInt((fracDigits + "0".repeat(SCALE_DIGITS)).slice(0, SCALE_DIGITS) || "0");
  } else {
    // More precision than we keep — round half up at the 10th digit
    const kept = BigInt(fracDigits.slice(0, SCALE_DIGITS));
    const next = Number(fracDigits[SCALE_DIGITS]);
    units += kept + (next >= 5 ? 1n : 0n);
  }
  return sign === "-" ? -units : units;
}

export class Dec {
  constructor(units) { this.units = units; Object.freeze(this); }

  static of(value) { return value instanceof Dec ? value : new Dec(parseToUnits(value)); }
  static zero() { return ZERO; }
  static sum(values) { return values.reduce((acc, v) => acc.plus(v), ZERO); }

  plus(v)  { return new Dec(this.units + parseToUnits(v)); }
  minus(v) { return new Dec(this.units - parseToUnits(v)); }
  times(v) { return new Dec(divRound(this.units * parseToUnits(v), SCALE)); }
  div(v)   { return new Dec(divRound(this.units * SCALE, parseToUnits(v))); }
  neg()    { return new Dec(-this.units); }
  abs()    { return this.units < 0n ? this.neg() : this; }

  /** Round half away from zero to `dp` decimal places. */
  round(dp = 2) {
    if (dp >= SCALE_DIGITS) return this;
    const step = 10n ** BigInt(SCALE_DIGITS - dp);
    return new Dec(divRound(this.units, step) * step);
  }

  cmp(v) { const o = parseToUnits(v); return this.units === o ? 0 : this.units < o ? -1 : 1; }
  eq(v)  { return this.cmp(v) === 0; }
  gt(v)  { return this.cmp(v) > 0; }
  gte(v) { return this.cmp(v) >= 0; }
  lt(v)  { return this.cmp(v) < 0; }
  lte(v) { return this.cmp(v) <= 0; }
  isZero() { return this.units === 0n; }
  isNeg()  { return this.units < 0n; }
  max(v) { return this.gte(v) ? this : Dec.of(v); }
  min(v) { return this.lte(v) ? this : Dec.of(v); }

  /** Fixed string, e.g. toFixed(2) → "1050.00". Rounds half up. */
  toFixed(dp = 2) {
    const r = this.round(dp).units;
    const neg = r < 0n;
    const abs = neg ? -r : r;
    const intPart = abs / SCALE;
    const frac = (abs % SCALE).toString().padStart(SCALE_DIGITS, "0").slice(0, dp);
    const body = dp > 0 ? `${intPart}.${frac}` : `${intPart}`;
    return neg && /[1-9]/.test(body) ? `-${body}` : body;
  }

  toString() { return this.toFixed(SCALE_DIGITS).replace(/\.?0+$/, "") || "0"; }
  toNumber(dp = 2) { return Number(this.toFixed(dp)); }
  toJSON() { return this.toString(); }
}

const ZERO = new Dec(0n);

export const dec = (v) => Dec.of(v);

/**
 * Split `total` across `weights` proportionally, rounded to `dp`,
 * with the rounding remainder assigned to the largest weight so the
 * parts always sum exactly to `total`.
 */
export function allocateProportionally(total, weights, dp = 2) {
  const T = Dec.of(total).round(dp);
  const W = weights.map((w) => Dec.of(w));
  const sumW = Dec.sum(W);
  if (W.length === 0) return [];
  if (sumW.isZero()) return W.map((_, i) => (i === 0 ? T : Dec.zero()));
  const parts = W.map((w) => T.times(w).div(sumW).round(dp));
  const diff = T.minus(Dec.sum(parts));
  if (!diff.isZero()) {
    let idx = 0;
    W.forEach((w, i) => { if (w.gt(W[idx])) idx = i; });
    parts[idx] = parts[idx].plus(diff);
  }
  return parts;
}
