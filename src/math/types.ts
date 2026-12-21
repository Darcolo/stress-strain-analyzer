export type StressUnit = 'MPa' | 'kPa' | 'GPa' | 'ksi' | 'psi';
export type ModulusUnit = 'GPa' | 'MPa' | 'ksi';
export type RosetteType = 'rectangular' | 'delta';

export interface StressInput {
  sigmaX: number;
  sigmaY: number;
  tauXY: number;
  thetaDeg: number;
  unit: StressUnit;
}

export interface StressResult {
  input: StressInput;
  sigmaAvg: number;
  deltaSigma: number;
  radius: number;
  sigma1: number;
  sigma2: number;
  tauMaxInPlane: number;
  tauAbsMax: number;
  vonMises: number;
  thetaP1: number;
  thetaP2: number;
  thetaSPlus: number;
  thetaSMinus: number;
  isIsotropic: boolean;
  sigmaXPrime: number;
  sigmaYPrime: number;
  tauXPrimeYPrime: number;
  invariantTraceOriginal: number;
  invariantTraceTransformed: number;
  invariantError: number;
}

export interface RosetteInput {
  rosetteType: RosetteType;
  epsA: number;
  epsB: number;
  epsC: number;
  youngsModulus: number;
  modulusUnit: ModulusUnit;
  poissonRatio: number;
}

export interface RosetteValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface GaugeMohrPoint {
  label: 'a' | 'b' | 'c';
  angleDeg: number;
  eps: number;
  halfGamma: number;
}

export interface RosetteResult {
  input: RosetteInput;
  gaugeAngles: [number, number, number];
  epsX: number;
  epsY: number;
  gammaXY: number;
  epsAvg: number;
  deltaEps: number;
  halfGammaXY: number;
  radiusEps: number;
  eps1: number;
  eps2: number;
  gammaMaxInPlane: number;
  epsZ: number;
  thetaP1: number;
  thetaP2: number;
  isIsotropic: boolean;
  stressUnit: StressUnit;
  shearModulusG: number;
  sigma1: number;
  sigma2: number;
  sigmaX: number;
  sigmaY: number;
  tauXY: number;
  tauMaxInPlane: number;
  vonMises: number;
  gaugeMohrPoints: [GaugeMohrPoint, GaugeMohrPoint, GaugeMohrPoint];
}

export interface MohrViewport {
  width: number;
  height: number;
  padding: number;
  pxPerUnit: number;
  domainXMin: number;
  domainXMax: number;
  domainYMin: number;
  domainYMax: number;
  xTicks: number[];
  yTicks: number[];
  originOffChart: 'left' | 'right' | null;
  toSvgX: (u: number) => number;
  toSvgY: (v: number) => number;
}

export interface ArrowSpec {
  visible: boolean;
  sign: -1 | 0 | 1;
  length: number;
}

export interface StressElementArrows {
  normalX: ArrowSpec;
  normalY: ArrowSpec;
  shear: ArrowSpec;
}

export interface ValidationRow {
  label: string;
  unit: string;
  expected: number;
  computed: number;
}

export interface StressValidationCase {
  kind: 'stress';
  id: string;
  title: string;
  subtitle: string;
  input: StressInput;
  expected: {
    sigma1: number;
    sigma2: number;
    tauMaxInPlane: number;
    thetaP1: number;
    thetaP2: number;
    sigmaXPrime: number;
    sigmaYPrime: number;
    tauXPrimeYPrime: number;
  };
}

export interface RosetteValidationCase {
  kind: 'rosette';
  id: string;
  title: string;
  subtitle: string;
  input: RosetteInput;
  expected: {
    epsX: number;
    epsY: number;
    gammaXY: number;
    eps1: number;
    eps2: number;
    thetaP1: number;
    sigma1: number;
    sigma2: number;
    tauMaxInPlane: number;
  };
}

export type ValidationCase = StressValidationCase | RosetteValidationCase;
