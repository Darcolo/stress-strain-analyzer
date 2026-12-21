import type { ModulusUnit, StressUnit } from './types';

export const DEG_TO_RAD = Math.PI / 180;
export const RAD_TO_DEG = 180 / Math.PI;

/** Eliminates signed -0 and tiny floating-point noise around 0. */
export function cleanZero(val: number, eps = 1e-12): number {
  if (!Number.isFinite(val)) return val;
  if (Math.abs(val) <= eps) return 0;
  return val === 0 ? 0 : val;
}

/** Normalizes an angle in degrees into (-180, 180]. */
export function normalizeAngle180(deg: number): number {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  if (Math.abs(a + 180) <= 1e-12) {
    a = 180;
  }
  return cleanZero(a);
}

/** Normalizes an angle in degrees into (-90, 90], mapping -90 to +90. */
export function normalizeAngle90(deg: number): number {
  let a = ((deg + 90) % 180 + 180) % 180 - 90;
  if (Math.abs(a + 90) <= 1e-12) {
    a = 90;
  }
  return cleanZero(a);
}

/** Formats a number to fixed decimals while never printing -0.00 or -0.0000. */
export function formatNumber(val: number, decimals = 2): string {
  if (!Number.isFinite(val)) return '—';
  const threshold = 0.5 * Math.pow(10, -decimals);
  const safe = Math.abs(val) < threshold ? 0 : val;
  const str = safe.toFixed(decimals);
  return str === '-0' || /^-0\.0+$/.test(str) ? str.slice(1) : str;
}

/** Maps a Young's modulus unit to the corresponding output stress unit. */
export function rosetteStressUnit(modulusUnit: ModulusUnit): StressUnit {
  return modulusUnit === 'ksi' ? 'ksi' : 'MPa';
}
