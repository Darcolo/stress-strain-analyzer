import type {
  GaugeMohrPoint,
  RosetteInput,
  RosetteResult,
  RosetteValidationResult,
} from './types';
import {
  DEG_TO_RAD,
  RAD_TO_DEG,
  cleanZero,
  normalizeAngle90,
  rosetteStressUnit,
} from './units';

/** Validates strain rosette inputs and isotropic elastic constants. */
export function validateRosetteInput(input: RosetteInput): RosetteValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (
    !Number.isFinite(input.epsA) ||
    !Number.isFinite(input.epsB) ||
    !Number.isFinite(input.epsC)
  ) {
    errors.push('All three gauge strains (εa, εb, εc) must be finite numbers.');
  }
  if (!Number.isFinite(input.youngsModulus) || input.youngsModulus <= 0) {
    errors.push("Young's modulus (E) must be a positive finite number.");
  }
  if (
    !Number.isFinite(input.poissonRatio) ||
    input.poissonRatio <= -1 ||
    input.poissonRatio >= 0.5
  ) {
    errors.push("Poisson's ratio (ν) must satisfy -1 < ν < 0.5 for isotropic elasticity.");
  } else if (input.poissonRatio < 0) {
    warnings.push("Auxetic material: negative Poisson's ratio (ν < 0).");
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Computes Cartesian strains, principal strains/directions, and plane-stress
 * principal/Cartesian stresses for Rectangular (0/45/90) or Delta (0/60/120) rosettes.
 */
export function analyzeStrainRosette(input: RosetteInput): RosetteResult {
  const validation = validateRosetteInput(input);
  if (!validation.valid) {
    throw new Error(validation.errors[0]);
  }

  const { rosetteType, epsA, epsB, epsC, youngsModulus, modulusUnit, poissonRatio } = input;

  let gaugeAngles: [number, number, number];
  let epsX: number;
  let epsY: number;
  let gammaXY: number;

  if (rosetteType === 'rectangular') {
    gaugeAngles = [0, 45, 90];
    epsX = epsA;
    epsY = epsC;
    gammaXY = 2 * epsB - epsA - epsC;
  } else {
    gaugeAngles = [0, 60, 120];
    epsX = epsA;
    epsY = (2 * epsB + 2 * epsC - epsA) / 3;
    gammaXY = (2 / Math.sqrt(3)) * (epsB - epsC);
  }

  epsX = cleanZero(epsX);
  epsY = cleanZero(epsY);
  gammaXY = cleanZero(gammaXY);

  const epsAvg = cleanZero((epsX + epsY) / 2);
  const deltaEps = cleanZero((epsX - epsY) / 2);
  const halfGammaXY = cleanZero(gammaXY / 2);
  const radiusEps = cleanZero(Math.hypot(deltaEps, halfGammaXY));

  const eps1 = cleanZero(epsAvg + radiusEps);
  const eps2 = cleanZero(epsAvg - radiusEps);
  const gammaMaxInPlane = cleanZero(2 * radiusEps);

  const isIsotropic = radiusEps <= 1e-12 * Math.max(1, Math.abs(epsAvg));

  const thetaP1 = isIsotropic
    ? 0
    : normalizeAngle90(0.5 * Math.atan2(cleanZero(gammaXY, 0), epsX - epsY) * RAD_TO_DEG);
  const thetaP2 = isIsotropic ? 90 : normalizeAngle90(thetaP1 + 90);

  const epsZ = cleanZero(-(poissonRatio / (1 - poissonRatio)) * (epsX + epsY));

  const stressUnit = rosetteStressUnit(modulusUnit);
  const eInStressUnit = modulusUnit === 'GPa' ? youngsModulus * 1000 : youngsModulus;
  const factor = (eInStressUnit * 1e-6) / (1 - poissonRatio * poissonRatio);

  const sigma1 = cleanZero(factor * (eps1 + poissonRatio * eps2));
  const sigma2 = cleanZero(factor * (eps2 + poissonRatio * eps1));
  const sigmaX = cleanZero(factor * (epsX + poissonRatio * epsY));
  const sigmaY = cleanZero(factor * (epsY + poissonRatio * epsX));

  const shearModulusG = cleanZero(eInStressUnit / (2 * (1 + poissonRatio)));
  const tauXY = cleanZero(shearModulusG * gammaXY * 1e-6);
  const tauMaxInPlane = cleanZero((sigma1 - sigma2) / 2);
  const vonMises = cleanZero(
    Math.sqrt(Math.max(0, sigma1 * sigma1 - sigma1 * sigma2 + sigma2 * sigma2))
  );

  const labels: ['a', 'b', 'c'] = ['a', 'b', 'c'];
  const gaugeMohrPoints = gaugeAngles.map((angleDeg, idx) => {
    const twoPhi = 2 * angleDeg * DEG_TO_RAD;
    const eps = cleanZero(
      epsAvg + deltaEps * Math.cos(twoPhi) + halfGammaXY * Math.sin(twoPhi)
    );
    const halfGamma = cleanZero(
      -deltaEps * Math.sin(twoPhi) + halfGammaXY * Math.cos(twoPhi)
    );
    return {
      label: labels[idx],
      angleDeg,
      eps,
      halfGamma,
    };
  }) as [GaugeMohrPoint, GaugeMohrPoint, GaugeMohrPoint];

  return {
    input,
    gaugeAngles,
    epsX,
    epsY,
    gammaXY,
    epsAvg,
    deltaEps,
    halfGammaXY,
    radiusEps,
    eps1,
    eps2,
    gammaMaxInPlane,
    epsZ,
    thetaP1,
    thetaP2,
    isIsotropic,
    stressUnit,
    shearModulusG,
    sigma1,
    sigma2,
    sigmaX,
    sigmaY,
    tauXY,
    tauMaxInPlane,
    vonMises,
    gaugeMohrPoints,
  };
}
