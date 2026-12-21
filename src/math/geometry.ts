import type { ArrowSpec, MohrViewport, StressElementArrows } from './types';
import { RAD_TO_DEG, cleanZero, normalizeAngle180, normalizeAngle90 } from './units';

/**
 * Converts a pointer offset (dx, dy) from Mohr's circle center in SVG coordinates
 * (+x right, +y down) into the corresponding physical plane angle theta in (-90, 90].
 */
export function pointerToPlaneAngleDeg(
  deltaSigma: number,
  tauXY: number,
  dx: number,
  dy: number
): number {
  if (Math.hypot(deltaSigma, tauXY) <= 1e-12 || Math.hypot(dx, dy) <= 1e-9) {
    return 0;
  }
  const alpha0 = Math.atan2(cleanZero(tauXY, 0), deltaSigma);
  const alphaPtr = Math.atan2(dy, dx);
  const twoThetaDeg = normalizeAngle180((alpha0 - alphaPtr) * RAD_TO_DEG);
  return normalizeAngle90(twoThetaDeg / 2);
}

/** Computes a clean 1-2-5 * 10^k tick step for a given span. */
export function computeNiceStep(span: number, targetTicks = 6): number {
  if (!Number.isFinite(span) || span <= 0) return 1;
  const rough = span / Math.max(2, targetTicks);
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / mag;
  let niceNorm = 10;
  if (norm <= 1.5) niceNorm = 1;
  else if (norm <= 3) niceNorm = 2;
  else if (norm <= 7) niceNorm = 5;
  return niceNorm * mag;
}

function generateTicks(minVal: number, maxVal: number, step: number): number[] {
  if (step <= 0 || !Number.isFinite(minVal) || !Number.isFinite(maxVal)) return [0];
  const start = Math.ceil((minVal - 1e-9 * step) / step) * step;
  const end = Math.floor((maxVal + 1e-9 * step) / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= end + 1e-9 * step; v += step) {
    ticks.push(cleanZero(v, step * 1e-9));
    if (ticks.length > 40) break;
  }
  return ticks;
}

/**
 * Computes a strict 1:1 aspect-ratio SVG viewport for Mohr's circle.
 * Includes the origin (0,0) only when |avg| <= 3 * radius; otherwise frames the
 * circle cleanly and reports originOffChart = 'left' | 'right'.
 */
export function computeMohrViewport(
  avg: number,
  radius: number,
  width: number,
  height: number,
  padding = 58
): MohrViewport {
  const safeR = Math.max(radius, 0);
  const includeOrigin = safeR <= 1e-12 ? Math.abs(avg) <= 1e-12 : Math.abs(avg) <= 3 * safeR;

  let originOffChart: 'left' | 'right' | null = null;
  if (!includeOrigin) {
    originOffChart = avg > 0 ? 'left' : 'right';
  }

  const circleXMin = avg - safeR;
  const circleXMax = avg + safeR;
  const rawXMin = includeOrigin ? Math.min(circleXMin, 0) : circleXMin;
  const rawXMax = includeOrigin ? Math.max(circleXMax, 0) : circleXMax;

  const baseSpanX = rawXMax - rawXMin;
  const baseSpanY = 2 * safeR;
  const effectiveSpan = Math.max(baseSpanX, baseSpanY, 10);
  const margin = safeR <= 1e-12 ? Math.max(10, effectiveSpan * 0.35) : effectiveSpan * 0.22;

  const neededXMin = rawXMin - margin;
  const neededXMax = rawXMax + margin;
  const neededYMax = Math.max(safeR + margin, margin);
  const neededYMin = -neededYMax;

  const drawW = Math.max(40, width - 2 * padding);
  const drawH = Math.max(40, height - 2 * padding);

  const pxPerUnit = Math.min(drawW / (neededXMax - neededXMin), drawH / (neededYMax - neededYMin));

  const centerXData = (neededXMin + neededXMax) / 2;
  const domainXMin = centerXData - drawW / (2 * pxPerUnit);
  const domainXMax = centerXData + drawW / (2 * pxPerUnit);
  const domainYMin = -drawH / (2 * pxPerUnit);
  const domainYMax = drawH / (2 * pxPerUnit);

  const step = computeNiceStep(Math.max(domainXMax - domainXMin, domainYMax - domainYMin), 6);
  const xTicks = generateTicks(domainXMin, domainXMax, step);
  const yTicks = generateTicks(domainYMin, domainYMax, step);

  const toSvgX = (u: number) => padding + (u - domainXMin) * pxPerUnit;
  // +tau / +gamma/2 points downward in Hibbeler Mohr's circle convention
  const toSvgY = (v: number) => height / 2 + v * pxPerUnit;

  return {
    width,
    height,
    padding,
    pxPerUnit,
    domainXMin,
    domainXMax,
    domainYMin,
    domainYMax,
    xTicks,
    yTicks,
    originOffChart,
    toSvgX,
    toSvgY,
  };
}

function makeArrow(val: number, maxAbs: number, eps: number, minLen: number, maxLen: number): ArrowSpec {
  if (Math.abs(val) <= eps) {
    return { visible: false, sign: 0, length: 0 };
  }
  const sign: -1 | 1 = val > 0 ? 1 : -1;
  const ratio = maxAbs > 0 ? Math.min(1, Math.abs(val) / maxAbs) : 0;
  const length = minLen + (maxLen - minLen) * ratio;
  return { visible: true, sign, length };
}

/**
 * Computes visibility, direction sign, and clamped arrow length for the rotated stress element.
 * Normal: +1 outward (tension), -1 inward (compression).
 * Shear: +1 meets at upper-right & lower-left corners, -1 meets at upper-left & lower-right corners.
 */
export function computeStressElementArrows(
  sigmaXPrime: number,
  sigmaYPrime: number,
  tauXPrimeYPrime: number,
  minLen = 22,
  maxLen = 54
): StressElementArrows {
  const maxAbs = Math.max(
    Math.abs(sigmaXPrime),
    Math.abs(sigmaYPrime),
    Math.abs(tauXPrimeYPrime)
  );
  const eps = 1e-6 * Math.max(1, maxAbs);

  return {
    normalX: makeArrow(sigmaXPrime, maxAbs, eps, minLen, maxLen),
    normalY: makeArrow(sigmaYPrime, maxAbs, eps, minLen, maxLen),
    shear: makeArrow(tauXPrimeYPrime, maxAbs, eps, minLen, maxLen),
  };
}
