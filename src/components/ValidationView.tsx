import React from 'react';
import { CheckCircle2, Play } from 'lucide-react';
import { analyzeStrainRosette } from '../math/rosette';
import { analyzeStress2D } from '../math/stress';
import type { RosetteInput, StressInput, ValidationRow } from '../math/types';
import { formatNumber } from '../math/units';
import {
  ROSETTE_VALIDATION_CASES,
  STRESS_VALIDATION_CASES,
  VALIDATION_TOLERANCE,
} from '../math/validationCases';

interface ValidationViewProps {
  onLoadStressCase: (input: StressInput) => void;
  onLoadRosetteCase: (input: RosetteInput) => void;
}

export const ValidationView: React.FC<ValidationViewProps> = ({
  onLoadStressCase,
  onLoadRosetteCase,
}) => {
  return (
    <div className="validation-layout">
      <section className="card">
        <h2>Hand-Calculated Validation Scenarios</h2>
        <p className="subtle-note">
          Each scenario below compares independent hand calculations against the live TypeScript solver
          using an absolute tolerance of {VALIDATION_TOLERANCE} (5×10⁻⁴). Canonical principal angles lie in (−90°, 90°].
        </p>
      </section>

      {STRESS_VALIDATION_CASES.map((vc) => {
        const res = analyzeStress2D(vc.input);
        const rows: ValidationRow[] = [
          { label: 'Major Principal σ₁', unit: vc.input.unit, expected: vc.expected.sigma1, computed: res.sigma1 },
          { label: 'Minor Principal σ₂', unit: vc.input.unit, expected: vc.expected.sigma2, computed: res.sigma2 },
          { label: 'Max In-Plane Shear τmax', unit: vc.input.unit, expected: vc.expected.tauMaxInPlane, computed: res.tauMaxInPlane },
          { label: 'Principal Angle θp₁', unit: '°', expected: vc.expected.thetaP1, computed: res.thetaP1 },
          { label: 'Principal Angle θp₂', unit: '°', expected: vc.expected.thetaP2, computed: res.thetaP2 },
          { label: 'Transformed σx′', unit: vc.input.unit, expected: vc.expected.sigmaXPrime, computed: res.sigmaXPrime },
          { label: 'Transformed σy′', unit: vc.input.unit, expected: vc.expected.sigmaYPrime, computed: res.sigmaYPrime },
          { label: 'Transformed τx′y′', unit: vc.input.unit, expected: vc.expected.tauXPrimeYPrime, computed: res.tauXPrimeYPrime },
        ];
        const allPass = rows.every((r) => Math.abs(r.computed - r.expected) <= VALIDATION_TOLERANCE);

        return (
          <section key={vc.id} className="card validation-card">
            <div className="card-header">
              <div>
                <h3>{vc.title}</h3>
                <p className="subtle-note mono">{vc.subtitle}</p>
              </div>
              <div className="validation-actions">
                <span className={`badge ${allPass ? 'badge-pass' : 'badge-fail'}`}>
                  <CheckCircle2 size={14} />
                  {allPass ? 'PASS' : 'FAIL'}
                </span>
                <button
                  type="button"
                  className="preset-btn"
                  onClick={() => onLoadStressCase(vc.input)}
                >
                  <Play size={13} /> Load in Analyzer
                </button>
              </div>
            </div>

            <div className="table-wrap">
              <table className="val-table">
                <thead>
                  <tr>
                    <th>Quantity</th>
                    <th>Hand Calc (Expected)</th>
                    <th>App (Computed)</th>
                    <th>|Diff|</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const diff = Math.abs(r.computed - r.expected);
                    const pass = diff <= VALIDATION_TOLERANCE;
                    return (
                      <tr key={r.label}>
                        <td>{r.label}</td>
                        <td className="mono">{formatNumber(r.expected, 4)} {r.unit}</td>
                        <td className="mono">{formatNumber(r.computed, 4)} {r.unit}</td>
                        <td className="mono">{diff.toExponential(2)}</td>
                        <td>
                          <span className={`badge ${pass ? 'badge-pass' : 'badge-fail'}`}>
                            {pass ? 'PASS' : 'FAIL'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      {ROSETTE_VALIDATION_CASES.map((vc) => {
        const res = analyzeStrainRosette(vc.input);
        const rows: ValidationRow[] = [
          { label: 'Normal Strain εx', unit: 'με', expected: vc.expected.epsX, computed: res.epsX },
          { label: 'Normal Strain εy', unit: 'με', expected: vc.expected.epsY, computed: res.epsY },
          { label: 'Eng. Shear Strain γxy', unit: 'μrad', expected: vc.expected.gammaXY, computed: res.gammaXY },
          { label: 'Principal Strain ε₁', unit: 'με', expected: vc.expected.eps1, computed: res.eps1 },
          { label: 'Principal Strain ε₂', unit: 'με', expected: vc.expected.eps2, computed: res.eps2 },
          { label: 'Principal Angle θp₁', unit: '°', expected: vc.expected.thetaP1, computed: res.thetaP1 },
          { label: 'Principal Stress σ₁', unit: res.stressUnit, expected: vc.expected.sigma1, computed: res.sigma1 },
          { label: 'Principal Stress σ₂', unit: res.stressUnit, expected: vc.expected.sigma2, computed: res.sigma2 },
          { label: 'Max In-Plane Shear τmax', unit: res.stressUnit, expected: vc.expected.tauMaxInPlane, computed: res.tauMaxInPlane },
        ];
        const allPass = rows.every((r) => Math.abs(r.computed - r.expected) <= VALIDATION_TOLERANCE);

        return (
          <section key={vc.id} className="card validation-card">
            <div className="card-header">
              <div>
                <h3>{vc.title}</h3>
                <p className="subtle-note mono">{vc.subtitle}</p>
              </div>
              <div className="validation-actions">
                <span className={`badge ${allPass ? 'badge-pass' : 'badge-fail'}`}>
                  <CheckCircle2 size={14} />
                  {allPass ? 'PASS' : 'FAIL'}
                </span>
                <button
                  type="button"
                  className="preset-btn"
                  onClick={() => onLoadRosetteCase(vc.input)}
                >
                  <Play size={13} /> Load in Analyzer
                </button>
              </div>
            </div>

            <div className="table-wrap">
              <table className="val-table">
                <thead>
                  <tr>
                    <th>Quantity</th>
                    <th>Hand Calc (Expected)</th>
                    <th>App (Computed)</th>
                    <th>|Diff|</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const diff = Math.abs(r.computed - r.expected);
                    const pass = diff <= VALIDATION_TOLERANCE;
                    return (
                      <tr key={r.label}>
                        <td>{r.label}</td>
                        <td className="mono">{formatNumber(r.expected, 4)} {r.unit}</td>
                        <td className="mono">{formatNumber(r.computed, 4)} {r.unit}</td>
                        <td className="mono">{diff.toExponential(2)}</td>
                        <td>
                          <span className={`badge ${pass ? 'badge-pass' : 'badge-fail'}`}>
                            {pass ? 'PASS' : 'FAIL'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      <section className="card theory-card">
        <h3>Sign Conventions, Equations &amp; Assumptions</h3>
        <div className="theory-grid">
          <div>
            <h4>Sign Conventions (Hibbeler)</h4>
            <ul>
              <li>Normal stress σ &gt; 0 is tension (outward); σ &lt; 0 is compression (inward).</li>
              <li>Shear stress τxy &gt; 0 acts in +y on the +x face and +x on the +y face.</li>
              <li>Plane angle θ &gt; 0 is counterclockwise (CCW) from +x to +x′; canonical principal angles lie in (−90°, 90°].</li>
              <li>Mohr&apos;s circle plots σ (or ε) horizontally (+ right) and τ (or γ/2) vertically (<strong>+ downward</strong>), so CCW +θ maps to CCW +2θ.</li>
              <li>Rosette gauge <em>a</em> aligns with +x (0°); angles are measured CCW.</li>
            </ul>
          </div>
          <div>
            <h4>Assumptions &amp; Governing Equations</h4>
            <ul>
              <li>Plane stress (σz = τxz = τyz = 0), isotropic linear elasticity (−1 &lt; ν &lt; 0.5), small strains.</li>
              <li>Rectangular (0°/45°/90°): εx = εa, εy = εc, γxy = 2εb − εa − εc.</li>
              <li>Delta (0°/60°/120°): εx = εa, εy = (2εb + 2εc − εa)/3, γxy = (2/√3)(εb − εc).</li>
              <li>Hooke&apos;s Law: σ₁ = [E/(1−ν²)](ε₁ + νε₂), σ₂ = [E/(1−ν²)](ε₂ + νε₁).</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
