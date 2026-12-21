import { describe, expect, it } from 'vitest';
import {
  computeMohrViewport,
  computeStressElementArrows,
  pointerToPlaneAngleDeg,
} from '../geometry';
import { analyzeStrainRosette, validateRosetteInput } from '../rosette';
import { analyzeStress2D } from '../stress';
import { formatNumber } from '../units';
import {
  ROSETTE_VALIDATION_CASES,
  STRESS_VALIDATION_CASES,
  VALIDATION_TOLERANCE,
} from '../validationCases';

describe('2D Stress & Strain Rosette Validation Scenarios', () => {
  it.each(STRESS_VALIDATION_CASES)('$title matches hand calculations within 5e-4', (vc) => {
    const res = analyzeStress2D(vc.input);
    expect(Math.abs(res.sigma1 - vc.expected.sigma1)).toBeLessThanOrEqual(VALIDATION_TOLERANCE);
    expect(Math.abs(res.sigma2 - vc.expected.sigma2)).toBeLessThanOrEqual(VALIDATION_TOLERANCE);
    expect(Math.abs(res.tauMaxInPlane - vc.expected.tauMaxInPlane)).toBeLessThanOrEqual(
      VALIDATION_TOLERANCE
    );
    expect(Math.abs(res.thetaP1 - vc.expected.thetaP1)).toBeLessThanOrEqual(VALIDATION_TOLERANCE);
    expect(Math.abs(res.thetaP2 - vc.expected.thetaP2)).toBeLessThanOrEqual(VALIDATION_TOLERANCE);
    expect(Math.abs(res.sigmaXPrime - vc.expected.sigmaXPrime)).toBeLessThanOrEqual(
      VALIDATION_TOLERANCE
    );
    expect(Math.abs(res.sigmaYPrime - vc.expected.sigmaYPrime)).toBeLessThanOrEqual(
      VALIDATION_TOLERANCE
    );
    expect(Math.abs(res.tauXPrimeYPrime - vc.expected.tauXPrimeYPrime)).toBeLessThanOrEqual(
      VALIDATION_TOLERANCE
    );
    expect(res.invariantError).toBeLessThan(1e-10);
  });

  it.each(ROSETTE_VALIDATION_CASES)('$title matches hand calculations within 5e-4', (vc) => {
    const res = analyzeStrainRosette(vc.input);
    expect(Math.abs(res.epsX - vc.expected.epsX)).toBeLessThanOrEqual(VALIDATION_TOLERANCE);
    expect(Math.abs(res.epsY - vc.expected.epsY)).toBeLessThanOrEqual(VALIDATION_TOLERANCE);
    expect(Math.abs(res.gammaXY - vc.expected.gammaXY)).toBeLessThanOrEqual(VALIDATION_TOLERANCE);
    expect(Math.abs(res.eps1 - vc.expected.eps1)).toBeLessThanOrEqual(VALIDATION_TOLERANCE);
    expect(Math.abs(res.eps2 - vc.expected.eps2)).toBeLessThanOrEqual(VALIDATION_TOLERANCE);
    expect(Math.abs(res.thetaP1 - vc.expected.thetaP1)).toBeLessThanOrEqual(VALIDATION_TOLERANCE);
    expect(Math.abs(res.sigma1 - vc.expected.sigma1)).toBeLessThanOrEqual(VALIDATION_TOLERANCE);
    expect(Math.abs(res.sigma2 - vc.expected.sigma2)).toBeLessThanOrEqual(VALIDATION_TOLERANCE);
    expect(Math.abs(res.tauMaxInPlane - vc.expected.tauMaxInPlane)).toBeLessThanOrEqual(
      VALIDATION_TOLERANCE
    );
  });
});

describe('2D Stress Edge Cases & Sign Conventions', () => {
  it('detects isotropic / hydrostatic stress state (R = 0)', () => {
    const res = analyzeStress2D({
      sigmaX: 50,
      sigmaY: 50,
      tauXY: 0,
      thetaDeg: 35,
      unit: 'MPa',
    });
    expect(res.isIsotropic).toBe(true);
    expect(res.radius).toBe(0);
    expect(res.sigma1).toBe(50);
    expect(res.sigma2).toBe(50);
    expect(res.tauMaxInPlane).toBe(0);
    expect(res.sigmaXPrime).toBe(50);
  });

  it('handles pure shear correctly', () => {
    const res = analyzeStress2D({
      sigmaX: 0,
      sigmaY: 0,
      tauXY: 40,
      thetaDeg: 45,
      unit: 'MPa',
    });
    expect(res.sigma1).toBeCloseTo(40, 9);
    expect(res.sigma2).toBeCloseTo(-40, 9);
    expect(res.thetaP1).toBeCloseTo(45, 9);
    expect(res.sigmaXPrime).toBeCloseTo(40, 9);
    expect(res.tauXPrimeYPrime).toBeCloseTo(0, 9);
  });

  it('handles uniaxial tension and thetaS+ / thetaS- signs', () => {
    const base = { sigmaX: 100, sigmaY: 0, tauXY: 0, thetaDeg: 0, unit: 'MPa' as const };
    const r0 = analyzeStress2D(base);
    expect(r0.thetaP1).toBe(0);
    expect(r0.thetaSPlus).toBe(-45);
    expect(r0.thetaSMinus).toBe(45);

    const rPlus = analyzeStress2D({ ...base, thetaDeg: r0.thetaSPlus });
    expect(rPlus.tauXPrimeYPrime).toBeCloseTo(50, 9);
    const rMinus = analyzeStress2D({ ...base, thetaDeg: r0.thetaSMinus });
    expect(rMinus.tauXPrimeYPrime).toBeCloseTo(-50, 9);
  });

  it('handles signed-zero tauXY (-0 and +0) when sigmaX < sigmaY without returning -90', () => {
    const posZero = analyzeStress2D({
      sigmaX: -20,
      sigmaY: 50,
      tauXY: +0,
      thetaDeg: 0,
      unit: 'MPa',
    });
    const negZero = analyzeStress2D({
      sigmaX: -20,
      sigmaY: 50,
      tauXY: -0,
      thetaDeg: 0,
      unit: 'MPa',
    });
    expect(posZero.thetaP1).toBe(90);
    expect(negZero.thetaP1).toBe(90);
    expect(formatNumber(-0.00001, 4)).toBe('0.0000');
    expect(formatNumber(-0, 2)).toBe('0.00');
  });
});

describe('Strain Rosette Consistency & Validation', () => {
  it('matches 2D stress analyzer when transferring Cartesian stresses', () => {
    for (const vc of ROSETTE_VALIDATION_CASES) {
      const ros = analyzeStrainRosette(vc.input);
      const stress = analyzeStress2D({
        sigmaX: ros.sigmaX,
        sigmaY: ros.sigmaY,
        tauXY: ros.tauXY,
        thetaDeg: 0,
        unit: ros.stressUnit,
      });
      expect(stress.sigma1).toBeCloseTo(ros.sigma1, 8);
      expect(stress.sigma2).toBeCloseTo(ros.sigma2, 8);
      expect(stress.tauMaxInPlane).toBeCloseTo(ros.tauMaxInPlane, 8);
      expect(stress.thetaP1).toBeCloseTo(ros.thetaP1, 8);
    }
  });

  it('rejects invalid Youngs modulus and Poissons ratio', () => {
    expect(
      validateRosetteInput({
        rosetteType: 'rectangular',
        epsA: 100,
        epsB: 100,
        epsC: 100,
        youngsModulus: 0,
        modulusUnit: 'GPa',
        poissonRatio: 0.3,
      }).valid
    ).toBe(false);

    expect(
      validateRosetteInput({
        rosetteType: 'rectangular',
        epsA: 100,
        epsB: 100,
        epsC: 100,
        youngsModulus: 200,
        modulusUnit: 'GPa',
        poissonRatio: 0.5,
      }).valid
    ).toBe(false);

    expect(
      validateRosetteInput({
        rosetteType: 'rectangular',
        epsA: 100,
        epsB: 100,
        epsC: 100,
        youngsModulus: 200,
        modulusUnit: 'GPa',
        poissonRatio: -1,
      }).valid
    ).toBe(false);

    expect(() =>
      analyzeStrainRosette({
        rosetteType: 'delta',
        epsA: 100,
        epsB: 100,
        epsC: 100,
        youngsModulus: 200,
        modulusUnit: 'GPa',
        poissonRatio: 0.6,
      })
    ).toThrow();
  });
});

describe('Interactive SVG Geometry Helpers', () => {
  it('round-trips pointerToPlaneAngleDeg for Case 1 and Case 2 across angles', () => {
    const testAngles = [0, 30, -20, 89, -89];
    for (const vc of STRESS_VALIDATION_CASES) {
      const base = analyzeStress2D(vc.input);
      for (const theta of testAngles) {
        const atTheta = analyzeStress2D({ ...vc.input, thetaDeg: theta });
        const dx = atTheta.sigmaXPrime - base.sigmaAvg;
        const dy = atTheta.tauXPrimeYPrime; // +tau downward in SVG
        const recovered = pointerToPlaneAngleDeg(base.deltaSigma, vc.input.tauXY, dx, dy);
        expect(recovered).toBeCloseTo(theta, 8);
      }
    }
  });

  it('computes stress element arrows with correct signs, clamping, and zero omission', () => {
    const pos = computeStressElementArrows(100, -50, 25, 22, 54);
    expect(pos.normalX.visible).toBe(true);
    expect(pos.normalX.sign).toBe(1); // tension outward
    expect(pos.normalX.length).toBe(54);

    expect(pos.normalY.visible).toBe(true);
    expect(pos.normalY.sign).toBe(-1); // compression inward
    expect(pos.normalY.length).toBeGreaterThanOrEqual(22);
    expect(pos.normalY.length).toBeLessThanOrEqual(54);

    expect(pos.shear.visible).toBe(true);
    expect(pos.shear.sign).toBe(1); // meets at upper-right and lower-left

    const zeros = computeStressElementArrows(0, 0, 0, 22, 54);
    expect(zeros.normalX.visible).toBe(false);
    expect(zeros.normalX.length).toBe(0);
    expect(zeros.normalY.visible).toBe(false);
    expect(zeros.shear.visible).toBe(false);
  });

  it('frames Mohr viewport with smart origin exclusion when |avg| > 3R', () => {
    const offChart = computeMohrViewport(500, 1, 520, 400);
    expect(offChart.originOffChart).toBe('left');
    expect(offChart.domainXMin).toBeGreaterThan(490);
    expect(1 * offChart.pxPerUnit).toBeGreaterThan(30); // circle is well-sized, not a dot

    const withOrigin = computeMohrViewport(50, 50, 520, 400);
    expect(withOrigin.originOffChart).toBeNull();
    expect(withOrigin.domainXMin).toBeLessThanOrEqual(0);
    expect(withOrigin.domainXMax).toBeGreaterThanOrEqual(0);
  });
});
