import type { RosetteValidationCase, StressValidationCase, ValidationCase } from './types';

export const VALIDATION_TOLERANCE = 5e-4;

export const STRESS_VALIDATION_CASES: StressValidationCase[] = [
  {
    kind: 'stress',
    id: 'stress-case-1',
    title: '2D Stress Case 1 — General Biaxial & Positive Shear (3-4-5 Circle)',
    subtitle: 'σx = 80 MPa, σy = 20 MPa, τxy = +40 MPa, θ = +30°',
    input: {
      sigmaX: 80,
      sigmaY: 20,
      tauXY: 40,
      thetaDeg: 30,
      unit: 'MPa',
    },
    expected: {
      sigma1: 100.0,
      sigma2: 0.0,
      tauMaxInPlane: 50.0,
      thetaP1: 26.5651,
      thetaP2: -63.4349,
      sigmaXPrime: 99.6410,
      sigmaYPrime: 0.3590,
      tauXPrimeYPrime: -5.9808,
    },
  },
  {
    kind: 'stress',
    id: 'stress-case-2',
    title: '2D Stress Case 2 — Mixed Tension-Compression & Negative Shear (5-12-13 Circle)',
    subtitle: 'σx = -40 MPa, σy = 80 MPa, τxy = -25 MPa, θ = -20° (Quadrant III atan2)',
    input: {
      sigmaX: -40,
      sigmaY: 80,
      tauXY: -25,
      thetaDeg: -20,
      unit: 'MPa',
    },
    expected: {
      sigma1: 85.0,
      sigma2: -45.0,
      tauMaxInPlane: 65.0,
      thetaP1: -78.6901,
      thetaP2: 11.3099,
      sigmaXPrime: -9.8930,
      sigmaYPrime: 49.8930,
      tauXPrimeYPrime: -57.7184,
    },
  },
];

export const ROSETTE_VALIDATION_CASES: RosetteValidationCase[] = [
  {
    kind: 'rosette',
    id: 'rosette-rect-1',
    title: 'Rosette Case 1 — Rectangular (0°, 45°, 90°) on Structural Steel',
    subtitle: 'εa = 400 με, εb = 500 με, εc = -200 με, E = 200 GPa, ν = 0.30',
    input: {
      rosetteType: 'rectangular',
      epsA: 400,
      epsB: 500,
      epsC: -200,
      youngsModulus: 200,
      modulusUnit: 'GPa',
      poissonRatio: 0.3,
    },
    expected: {
      epsX: 400.0,
      epsY: -200.0,
      gammaXY: 800.0,
      eps1: 600.0,
      eps2: -400.0,
      thetaP1: 26.5651,
      sigma1: 105.4945,
      sigma2: -48.3516,
      tauMaxInPlane: 76.9231,
    },
  },
  {
    kind: 'rosette',
    id: 'rosette-delta-1',
    title: 'Rosette Case 2 — Delta (0°, 60°, 120°) on Aluminum 6061 (εx = εy Edge Case)',
    subtitle: 'εa = 300 με, εb = 50 με, εc = 550 με, E = 70 GPa, ν = 0.33',
    input: {
      rosetteType: 'delta',
      epsA: 300,
      epsB: 50,
      epsC: 550,
      youngsModulus: 70,
      modulusUnit: 'GPa',
      poissonRatio: 0.33,
    },
    expected: {
      epsX: 300.0,
      epsY: 300.0,
      gammaXY: -577.3503,
      eps1: 588.6751,
      eps2: 11.3249,
      thetaP1: -45.0,
      sigma1: 46.5367,
      sigma2: 16.1499,
      tauMaxInPlane: 15.1934,
    },
  },
];

export const ALL_VALIDATION_CASES: ValidationCase[] = [
  ...STRESS_VALIDATION_CASES,
  ...ROSETTE_VALIDATION_CASES,
];
