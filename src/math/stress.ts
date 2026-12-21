import type { StressInput, StressResult } from './types';
import { DEG_TO_RAD, RAD_TO_DEG, cleanZero, normalizeAngle90 } from './units';

/**
 * Performs 2D plane-stress transformation and Mohr's circle analysis
 * using Hibbeler sign conventions (+sigma tension, +tau CCW on +x face, +theta CCW).
 */
export function analyzeStress2D(input: StressInput): StressResult {
  const { sigmaX, sigmaY, tauXY, thetaDeg } = input;
  if (
    !Number.isFinite(sigmaX) ||
    !Number.isFinite(sigmaY) ||
    !Number.isFinite(tauXY) ||
    !Number.isFinite(thetaDeg)
  ) {
    throw new Error('All 2D stress inputs (σx, σy, τxy, θ) must be finite numbers.');
  }

  const sigmaAvg = cleanZero((sigmaX + sigmaY) / 2);
  const deltaSigma = cleanZero((sigmaX - sigmaY) / 2);
  const radius = cleanZero(Math.hypot(deltaSigma, tauXY));

  const sigma1 = cleanZero(sigmaAvg + radius);
  const sigma2 = cleanZero(sigmaAvg - radius);
  const tauMaxInPlane = radius;

  // 3D plane-stress (sigma3 = 0) absolute maximum shear stress
  const sMax3D = Math.max(sigma1, sigma2, 0);
  const sMin3D = Math.min(sigma1, sigma2, 0);
  const tauAbsMax = cleanZero((sMax3D - sMin3D) / 2);

  const vonMises = cleanZero(
    Math.sqrt(Math.max(0, sigma1 * sigma1 - sigma1 * sigma2 + sigma2 * sigma2))
  );

  const isIsotropic = radius <= 1e-12 * Math.max(1, Math.abs(sigmaAvg));

  // cleanZero(..., 0) converts -0 to +0 so atan2(-0, -1) does not yield -pi
  const thetaP1 = isIsotropic
    ? 0
    : normalizeAngle90(0.5 * Math.atan2(cleanZero(tauXY, 0), deltaSigma) * RAD_TO_DEG);
  const thetaP2 = isIsotropic ? 90 : normalizeAngle90(thetaP1 + 90);
  const thetaSPlus = isIsotropic ? 0 : normalizeAngle90(thetaP1 - 45);
  const thetaSMinus = isIsotropic ? 0 : normalizeAngle90(thetaP1 + 45);

  const twoTheta = 2 * thetaDeg * DEG_TO_RAD;
  const cos2 = Math.cos(twoTheta);
  const sin2 = Math.sin(twoTheta);

  const sigmaXPrime = cleanZero(sigmaAvg + deltaSigma * cos2 + tauXY * sin2);
  const sigmaYPrime = cleanZero(sigmaAvg - deltaSigma * cos2 - tauXY * sin2);
  const tauXPrimeYPrime = cleanZero(-deltaSigma * sin2 + tauXY * cos2);

  const invariantTraceOriginal = cleanZero(sigmaX + sigmaY);
  const invariantTraceTransformed = cleanZero(sigmaXPrime + sigmaYPrime);
  const invariantError = Math.abs(invariantTraceTransformed - invariantTraceOriginal);

  return {
    input,
    sigmaAvg,
    deltaSigma,
    radius,
    sigma1,
    sigma2,
    tauMaxInPlane,
    tauAbsMax,
    vonMises,
    thetaP1,
    thetaP2,
    thetaSPlus,
    thetaSMinus,
    isIsotropic,
    sigmaXPrime,
    sigmaYPrime,
    tauXPrimeYPrime,
    invariantTraceOriginal,
    invariantTraceTransformed,
    invariantError,
  };
}
