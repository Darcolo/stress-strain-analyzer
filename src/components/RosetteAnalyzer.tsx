import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { analyzeStrainRosette, validateRosetteInput } from '../math/rosette';
import type { ModulusUnit, RosetteInput, RosetteResult, RosetteType, StressInput } from '../math/types';
import { formatNumber } from '../math/units';
import { ROSETTE_VALIDATION_CASES } from '../math/validationCases';
import { MohrsCircleSvg } from './MohrsCircleSvg';
import { RosetteDiagramSvg } from './RosetteDiagramSvg';

interface RosetteAnalyzerProps {
  externalInput: RosetteInput | null;
  onExternalConsumed: () => void;
  onTransferToStress: (stressInput: StressInput) => void;
}

const MATERIALS: { name: string; e: number; unit: ModulusUnit; nu: number }[] = [
  { name: 'Structural Steel', e: 200, unit: 'GPa', nu: 0.3 },
  { name: 'Aluminum 6061', e: 70, unit: 'GPa', nu: 0.33 },
  { name: 'Ti-6Al-4V', e: 114, unit: 'GPa', nu: 0.34 },
  { name: 'Brass (C360)', e: 100, unit: 'GPa', nu: 0.34 },
];

function parseFinite(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '-' || trimmed === '+' || trimmed === '.') return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export const RosetteAnalyzer: React.FC<RosetteAnalyzerProps> = ({
  externalInput,
  onExternalConsumed,
  onTransferToStress,
}) => {
  const [rosetteType, setRosetteType] = useState<RosetteType>('rectangular');
  const [eaStr, setEaStr] = useState('400');
  const [ebStr, setEbStr] = useState('500');
  const [ecStr, setEcStr] = useState('-200');
  const [eStr, setEStr] = useState('200');
  const [modulusUnit, setModulusUnit] = useState<ModulusUnit>('GPa');
  const [nuStr, setNuStr] = useState('0.3');
  const [lastValid, setLastValid] = useState<RosetteResult>(() =>
    analyzeStrainRosette(ROSETTE_VALIDATION_CASES[0].input)
  );

  const applyInput = (inp: RosetteInput) => {
    setRosetteType(inp.rosetteType);
    setEaStr(String(inp.epsA));
    setEbStr(String(inp.epsB));
    setEcStr(String(inp.epsC));
    setEStr(String(inp.youngsModulus));
    setModulusUnit(inp.modulusUnit);
    setNuStr(String(inp.poissonRatio));
    setLastValid(analyzeStrainRosette(inp));
  };

  useEffect(() => {
    if (externalInput) {
      applyInput(externalInput);
      onExternalConsumed();
    }
  }, [externalInput, onExternalConsumed]);

  const ea = parseFinite(eaStr);
  const eb = parseFinite(ebStr);
  const ec = parseFinite(ecStr);
  const eVal = parseFinite(eStr);
  const nuVal = parseFinite(nuStr);

  const parsedInput: RosetteInput | null =
    ea !== null && eb !== null && ec !== null && eVal !== null && nuVal !== null
      ? {
          rosetteType,
          epsA: ea,
          epsB: eb,
          epsC: ec,
          youngsModulus: eVal,
          modulusUnit,
          poissonRatio: nuVal,
        }
      : null;

  const validation = parsedInput
    ? validateRosetteInput(parsedInput)
    : {
        valid: false,
        errors: ['Enter valid finite numbers for all strains, E, and ν.'],
        warnings: [],
      };

  const currentResult =
    parsedInput && validation.valid ? analyzeStrainRosette(parsedInput) : lastValid;

  useEffect(() => {
    if (
      ea !== null &&
      eb !== null &&
      ec !== null &&
      eVal !== null &&
      nuVal !== null &&
      validation.valid
    ) {
      setLastValid(
        analyzeStrainRosette({
          rosetteType,
          epsA: ea,
          epsB: eb,
          epsC: ec,
          youngsModulus: eVal,
          modulusUnit,
          poissonRatio: nuVal,
        })
      );
    }
  }, [rosetteType, ea, eb, ec, eVal, modulusUnit, nuVal, validation.valid]);

  const angleLabels = rosetteType === 'rectangular' ? ['0°', '45°', '90°'] : ['0°', '60°', '120°'];

  const handleTransfer = () => {
    onTransferToStress({
      sigmaX: Number(currentResult.sigmaX.toFixed(6)),
      sigmaY: Number(currentResult.sigmaY.toFixed(6)),
      tauXY: Number(currentResult.tauXY.toFixed(6)),
      thetaDeg: 0,
      unit: currentResult.stressUnit,
    });
  };

  return (
    <div className="analyzer-layout">
      <section className="card controls-card">
        <div className="card-header">
          <div>
            <h2>Strain Rosette Inputs</h2>
            <p className="subtle-note">
              Gauge a aligns with +x (0°); gauge angles are measured counterclockwise (CCW).
            </p>
          </div>
          <div className="segmented" role="group" aria-label="Rosette type">
            <button
              type="button"
              className={rosetteType === 'rectangular' ? 'active' : ''}
              onClick={() => setRosetteType('rectangular')}
            >
              Rectangular (0° / 45° / 90°)
            </button>
            <button
              type="button"
              className={rosetteType === 'delta' ? 'active' : ''}
              onClick={() => setRosetteType('delta')}
            >
              Delta (0° / 60° / 120°)
            </button>
          </div>
        </div>

        <div className="preset-row">
          <span className="preset-label">Validation &amp; Materials:</span>
          <button
            type="button"
            className="preset-btn"
            onClick={() => applyInput(ROSETTE_VALIDATION_CASES[0].input)}
          >
            Rect Case 1 (Steel)
          </button>
          <button
            type="button"
            className="preset-btn"
            onClick={() => applyInput(ROSETTE_VALIDATION_CASES[1].input)}
          >
            Delta Case 2 (Al 6061)
          </button>
          {MATERIALS.map((m) => (
            <button
              key={m.name}
              type="button"
              className="preset-btn"
              onClick={() => {
                setEStr(String(m.e));
                setModulusUnit(m.unit);
                setNuStr(String(m.nu));
              }}
            >
              {m.name}
            </button>
          ))}
        </div>

        <div className="input-grid-5">
          <div className="field">
            <label htmlFor="eps-a">Gauge a ({angleLabels[0]}) [με]</label>
            <input
              id="eps-a"
              type="text"
              inputMode="decimal"
              value={eaStr}
              onChange={(e) => setEaStr(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="eps-b">Gauge b ({angleLabels[1]}) [με]</label>
            <input
              id="eps-b"
              type="text"
              inputMode="decimal"
              value={ebStr}
              onChange={(e) => setEbStr(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="eps-c">Gauge c ({angleLabels[2]}) [με]</label>
            <input
              id="eps-c"
              type="text"
              inputMode="decimal"
              value={ecStr}
              onChange={(e) => setEcStr(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="youngs-e">Young&apos;s Modulus E</label>
            <div className="input-with-unit">
              <input
                id="youngs-e"
                type="text"
                inputMode="decimal"
                value={eStr}
                onChange={(e) => setEStr(e.target.value)}
              />
              <select
                aria-label="Modulus unit"
                value={modulusUnit}
                onChange={(e) => setModulusUnit(e.target.value as ModulusUnit)}
              >
                <option value="GPa">GPa</option>
                <option value="MPa">MPa</option>
                <option value="ksi">ksi</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="poisson-nu">Poisson&apos;s Ratio ν</label>
            <input
              id="poisson-nu"
              type="text"
              inputMode="decimal"
              value={nuStr}
              onChange={(e) => setNuStr(e.target.value)}
            />
          </div>
        </div>

        <div className="transfer-row">
          <button type="button" className="primary-btn" onClick={handleTransfer}>
            <span>Send Stress State to 2D Stress Analyzer</span>
            <ArrowRight size={16} />
          </button>
          <span className="subtle-note">
            Transfers (σx, σy, τxy) in {currentResult.stressUnit} with θ = 0°
          </span>
        </div>

        {!validation.valid && (
          <div className="alert-error" role="alert">
            {validation.errors[0]} Showing last valid results.
          </div>
        )}
        {validation.valid && validation.warnings.length > 0 && (
          <div className="alert-warn" role="status">
            {validation.warnings[0]}
          </div>
        )}
      </section>

      <div className="viz-grid">
        <section className="card">
          <div className="card-header">
            <h3>Rosette Geometry &amp; Principal Axes</h3>
            <span className="badge badge-neutral">
              {currentResult.input.rosetteType === 'rectangular' ? '0° / 45° / 90°' : '0° / 60° / 120°'}
            </span>
          </div>
          <RosetteDiagramSvg result={currentResult} />
        </section>

        <section className="card">
          <div className="card-header">
            <h3>Mohr&apos;s Circle (Strain)</h3>
            <span className="badge badge-neutral">1:1 Aspect · +γ/2 Downward</span>
          </div>
          <MohrsCircleSvg
            mode="strain"
            avg={currentResult.epsAvg}
            delta={currentResult.deltaEps}
            halfShear={currentResult.halfGammaXY}
            radius={currentResult.radiusEps}
            principal1={currentResult.eps1}
            principal2={currentResult.eps2}
            unitLabel="με"
            isIsotropic={currentResult.isIsotropic}
            gaugePoints={currentResult.gaugeMohrPoints}
          />
        </section>
      </div>

      <div className="results-grid-3">
        <section className="card">
          <h3>Cartesian Strain Components</h3>
          <dl className="metric-list">
            <div>
              <dt>Normal Strain εx</dt>
              <dd className="mono">{formatNumber(currentResult.epsX, 4)} με</dd>
            </div>
            <div>
              <dt>Normal Strain εy</dt>
              <dd className="mono">{formatNumber(currentResult.epsY, 4)} με</dd>
            </div>
            <div>
              <dt>Eng. Shear Strain γxy</dt>
              <dd className="mono">{formatNumber(currentResult.gammaXY, 4)} μrad</dd>
            </div>
            <div>
              <dt>Tensor Shear γxy/2</dt>
              <dd className="mono">{formatNumber(currentResult.halfGammaXY, 4)} μrad</dd>
            </div>
            <div>
              <dt>Out-of-Plane εz (σz=0)</dt>
              <dd className="mono">{formatNumber(currentResult.epsZ, 4)} με</dd>
            </div>
          </dl>
        </section>

        <section className="card">
          <h3>Principal Strains &amp; Directions</h3>
          <dl className="metric-list">
            <div>
              <dt>Major Principal ε₁</dt>
              <dd className="mono">{formatNumber(currentResult.eps1, 4)} με</dd>
            </div>
            <div>
              <dt>Minor Principal ε₂</dt>
              <dd className="mono">{formatNumber(currentResult.eps2, 4)} με</dd>
            </div>
            <div>
              <dt>Max In-Plane Shear γmax</dt>
              <dd className="mono">{formatNumber(currentResult.gammaMaxInPlane, 4)} μrad</dd>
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
          <h3>Plane-Stress Principal &amp; Cartesian Stresses</h3>
          <dl className="metric-list">
            <div>
              <dt>Principal Stress σ₁</dt>
              <dd className="mono">{formatNumber(currentResult.sigma1, 4)} {currentResult.stressUnit}</dd>
            </div>
            <div>
              <dt>Principal Stress σ₂</dt>
              <dd className="mono">{formatNumber(currentResult.sigma2, 4)} {currentResult.stressUnit}</dd>
            </div>
            <div>
              <dt>Max In-Plane Shear τmax</dt>
              <dd className="mono">{formatNumber(currentResult.tauMaxInPlane, 4)} {currentResult.stressUnit}</dd>
            </div>
            <div>
              <dt>Cartesian (σx, σy, τxy)</dt>
              <dd className="mono">
                {formatNumber(currentResult.sigmaX, 2)}, {formatNumber(currentResult.sigmaY, 2)}, {formatNumber(currentResult.tauXY, 2)} {currentResult.stressUnit}
              </dd>
            </div>
            <div>
              <dt>Von Mises σvm / Shear Mod G</dt>
              <dd className="mono">
                {formatNumber(currentResult.vonMises, 2)} / {formatNumber(currentResult.shearModulusG, 1)} {currentResult.stressUnit}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
};
