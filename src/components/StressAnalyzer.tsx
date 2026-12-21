import React, { useEffect, useState } from 'react';
import { analyzeStress2D } from '../math/stress';
import type { StressInput, StressResult, StressUnit } from '../math/types';
import { formatNumber, normalizeAngle90 } from '../math/units';
import { STRESS_VALIDATION_CASES } from '../math/validationCases';
import { MohrsCircleSvg } from './MohrsCircleSvg';
import { StressElementSvg } from './StressElementSvg';

interface StressAnalyzerProps {
  externalInput: StressInput | null;
  onExternalConsumed: () => void;
}

const UNITS: StressUnit[] = ['MPa', 'kPa', 'GPa', 'ksi', 'psi'];

const PRESETS: { id: string; label: string; input: StressInput }[] = [
  {
    id: 'case1',
    label: 'Validation Case 1 (80, 20, +40 MPa)',
    input: STRESS_VALIDATION_CASES[0].input,
  },
  {
    id: 'case2',
    label: 'Validation Case 2 (-40, 80, -25 MPa)',
    input: STRESS_VALIDATION_CASES[1].input,
  },
  {
    id: 'uniaxial',
    label: 'Uniaxial Tension (100, 0, 0 MPa)',
    input: { sigmaX: 100, sigmaY: 0, tauXY: 0, thetaDeg: 30, unit: 'MPa' },
  },
  {
    id: 'pureshear',
    label: 'Pure Shear (0, 0, +40 MPa)',
    input: { sigmaX: 0, sigmaY: 0, tauXY: 40, thetaDeg: 45, unit: 'MPa' },
  },
  {
    id: 'isotropic',
    label: 'Hydrostatic / Isotropic (60, 60, 0 MPa)',
    input: { sigmaX: 60, sigmaY: 60, tauXY: 0, thetaDeg: 25, unit: 'MPa' },
  },
];

function parseFinite(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '-' || trimmed === '+' || trimmed === '.') return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export const StressAnalyzer: React.FC<StressAnalyzerProps> = ({
  externalInput,
  onExternalConsumed,
}) => {
  const [sxStr, setSxStr] = useState('80');
  const [syStr, setSyStr] = useState('20');
  const [txyStr, setTxyStr] = useState('40');
  const [thetaStr, setThetaStr] = useState('30');
  const [unit, setUnit] = useState<StressUnit>('MPa');
  const [lastValid, setLastValid] = useState<StressResult>(() =>
    analyzeStress2D(STRESS_VALIDATION_CASES[0].input)
  );

  const applyInput = (inp: StressInput) => {
    setSxStr(String(inp.sigmaX));
    setSyStr(String(inp.sigmaY));
    setTxyStr(String(inp.tauXY));
    setThetaStr(String(inp.thetaDeg));
    setUnit(inp.unit);
    setLastValid(analyzeStress2D(inp));
  };

  useEffect(() => {
    if (externalInput) {
      applyInput(externalInput);
      onExternalConsumed();
    }
  }, [externalInput, onExternalConsumed]);

  const sx = parseFinite(sxStr);
  const sy = parseFinite(syStr);
  const txy = parseFinite(txyStr);
  const theta = parseFinite(thetaStr);

  const hasError = sx === null || sy === null || txy === null || theta === null;

  let currentResult = lastValid;
  if (!hasError) {
    const computed = analyzeStress2D({
      sigmaX: sx,
      sigmaY: sy,
      tauXY: txy,
      thetaDeg: theta,
      unit,
    });
    currentResult = computed;
  }

  useEffect(() => {
    if (!hasError && sx !== null && sy !== null && txy !== null && theta !== null) {
      setLastValid(analyzeStress2D({ sigmaX: sx, sigmaY: sy, tauXY: txy, thetaDeg: theta, unit }));
    }
  }, [hasError, sx, sy, txy, theta, unit]);

  const handleCircleAngleChange = (newTheta: number) => {
    setThetaStr(formatNumber(newTheta, 2));
  };

  const sliderTheta = theta !== null ? Math.max(-90, Math.min(90, normalizeAngle90(theta))) : 0;

  return (
    <div className="analyzer-layout">
      <section className="card controls-card">
        <div className="card-header">
          <h2>2D Stress State Inputs</h2>
          <div className="inline-field">
            <label htmlFor="stress-unit">Display unit</label>
            <select
              id="stress-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as StressUnit)}
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="preset-row">
          <span className="preset-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="preset-btn"
              onClick={() => applyInput(p.input)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="input-grid-4">
          <div className="field">
            <label htmlFor="sigma-x">Normal Stress σx ({unit})</label>
            <input
              id="sigma-x"
              type="text"
              inputMode="decimal"
              value={sxStr}
              onChange={(e) => setSxStr(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="sigma-y">Normal Stress σy ({unit})</label>
            <input
              id="sigma-y"
              type="text"
              inputMode="decimal"
              value={syStr}
              onChange={(e) => setSyStr(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="tau-xy">Shear Stress τxy ({unit})</label>
            <input
              id="tau-xy"
              type="text"
              inputMode="decimal"
              value={txyStr}
              onChange={(e) => setTxyStr(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="plane-theta">Plane Angle θ (° CCW)</label>
            <input
              id="plane-theta"
              type="text"
              inputMode="decimal"
              value={thetaStr}
              onChange={(e) => setThetaStr(e.target.value)}
            />
          </div>
        </div>

        <div className="angle-bar">
          <label htmlFor="theta-slider" className="angle-slider-label">
            Interactive θ: <span className="mono">{formatNumber(currentResult.input.thetaDeg, 2)}°</span>
          </label>
          <input
            id="theta-slider"
            type="range"
            min={-90}
            max={90}
            step={0.5}
            value={sliderTheta}
            onChange={(e) => setThetaStr(e.target.value)}
            className="angle-slider"
          />
          <div className="snap-btns">
            <button type="button" className="snap-btn" onClick={() => setThetaStr('0')}>
              0°
            </button>
            <button
              type="button"
              className="snap-btn"
              disabled={currentResult.isIsotropic}
              onClick={() => setThetaStr(formatNumber(currentResult.thetaP1, 4))}
            >
              θp1 ({formatNumber(currentResult.thetaP1, 1)}°)
            </button>
            <button
              type="button"
              className="snap-btn"
              disabled={currentResult.isIsotropic}
              onClick={() => setThetaStr(formatNumber(currentResult.thetaSPlus, 4))}
            >
              θs+ ({formatNumber(currentResult.thetaSPlus, 1)}°)
            </button>
          </div>
        </div>

        {hasError && (
          <div className="alert-error" role="alert">
            Enter valid finite numbers for σx, σy, τxy, and θ. Showing last valid results.
          </div>
        )}
      </section>

      <div className="viz-grid">
        <section className="card">
          <div className="card-header">
            <h3>Interactive Mohr&apos;s Circle (Stress)</h3>
            <span className="badge badge-neutral">1:1 Aspect · +τ Downward</span>
          </div>
          <MohrsCircleSvg
            mode="stress"
            avg={currentResult.sigmaAvg}
            delta={currentResult.deltaSigma}
            halfShear={currentResult.input.tauXY}
            radius={currentResult.radius}
            principal1={currentResult.sigma1}
            principal2={currentResult.sigma2}
            unitLabel={unit}
            isIsotropic={currentResult.isIsotropic}
            thetaDeg={currentResult.input.thetaDeg}
            activeNormalX={currentResult.sigmaXPrime}
            activeNormalY={currentResult.sigmaYPrime}
            activeHalfShear={currentResult.tauXPrimeYPrime}
            onAngleChange={handleCircleAngleChange}
          />
        </section>

        <section className="card">
          <div className="card-header">
            <h3>Rotated Stress Element</h3>
            <span className="badge badge-neutral">θ ± 180° = same plane</span>
          </div>
          <StressElementSvg result={currentResult} />
        </section>
      </div>

      <div className="results-grid-3">
        <section className="card">
          <h3>Principal Stresses &amp; Directions</h3>
          <dl className="metric-list">
            <div>
              <dt>Major Principal σ₁</dt>
              <dd className="mono">{formatNumber(currentResult.sigma1, 4)} {unit}</dd>
            </div>
            <div>
              <dt>Minor Principal σ₂</dt>
              <dd className="mono">{formatNumber(currentResult.sigma2, 4)} {unit}</dd>
            </div>
            <div>
              <dt>Principal Angle θp₁</dt>
              <dd className="mono">
                {currentResult.isIsotropic ? 'Any plane (isotropic)' : `${formatNumber(currentResult.thetaP1, 4)}°`}
              </dd>
            </div>
            <div>
              <dt>Principal Angle θp₂</dt>
              <dd className="mono">
                {currentResult.isIsotropic ? 'Any plane (isotropic)' : `${formatNumber(currentResult.thetaP2, 4)}°`}
              </dd>
            </div>
          </dl>
        </section>

        <section className="card">
          <h3>Max Shear &amp; Invariants</h3>
          <dl className="metric-list">
            <div>
              <dt>Max In-Plane Shear τmax</dt>
              <dd className="mono">{formatNumber(currentResult.tauMaxInPlane, 4)} {unit}</dd>
            </div>
            <div>
              <dt>Average Stress σavg</dt>
              <dd className="mono">{formatNumber(currentResult.sigmaAvg, 4)} {unit}</dd>
            </div>
            <div>
              <dt>Max Shear Planes θs+ / θs−</dt>
              <dd className="mono">
                {currentResult.isIsotropic
                  ? 'N/A (τmax = 0)'
                  : `${formatNumber(currentResult.thetaSPlus, 2)}° / ${formatNumber(currentResult.thetaSMinus, 2)}°`}
              </dd>
            </div>
            <div>
              <dt>Abs. Max Shear (3D, σ₃=0)</dt>
              <dd className="mono">{formatNumber(currentResult.tauAbsMax, 4)} {unit}</dd>
            </div>
            <div>
              <dt>Von Mises Stress σvm</dt>
              <dd className="mono">{formatNumber(currentResult.vonMises, 4)} {unit}</dd>
            </div>
          </dl>
        </section>

        <section className="card">
          <h3>Selected Plane (θ = {formatNumber(currentResult.input.thetaDeg, 2)}°)</h3>
          <dl className="metric-list">
            <div>
              <dt>Normal Stress σx′</dt>
              <dd className="mono">{formatNumber(currentResult.sigmaXPrime, 4)} {unit}</dd>
            </div>
            <div>
              <dt>Normal Stress σy′</dt>
              <dd className="mono">{formatNumber(currentResult.sigmaYPrime, 4)} {unit}</dd>
            </div>
            <div>
              <dt>Shear Stress τx′y′</dt>
              <dd className="mono">{formatNumber(currentResult.tauXPrimeYPrime, 4)} {unit}</dd>
            </div>
            <div>
              <dt>Trace Invariant (σx′+σy′)</dt>
              <dd className="mono">
                {formatNumber(currentResult.invariantTraceTransformed, 4)} {unit}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
};
