import React, { useState } from 'react';
import { computeStressElementArrows } from '../math/geometry';
import type { StressResult } from '../math/types';
import { DEG_TO_RAD, formatNumber } from '../math/units';

export type ElementViewMode = 'rotated' | 'principal' | 'max-shear';

interface StressElementSvgProps {
  result: StressResult;
}

const CX = 185;
const CY = 160;
const HALF_BOX = 44;

function rotateScreenPoint(
  lx: number,
  ly: number,
  angleDeg: number
): { x: number; y: number } {
  // Physical CCW rotation by angleDeg maps to SVG rotation by -angleDeg
  const rad = -angleDeg * DEG_TO_RAD;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: CX + lx * cos - ly * sin,
    y: CY + lx * sin + ly * cos,
  };
}

export const StressElementSvg: React.FC<StressElementSvgProps> = ({ result }) => {
  const [viewMode, setViewMode] = useState<ElementViewMode>('rotated');
  const { unit } = result.input;

  let displayAngle = result.input.thetaDeg;
  let dispSigmaX = result.sigmaXPrime;
  let dispSigmaY = result.sigmaYPrime;
  let dispTau = result.tauXPrimeYPrime;
  let modeSubtitle = `Plane θ = ${formatNumber(displayAngle, 1)}°`;

  if (viewMode === 'principal') {
    displayAngle = result.thetaP1;
    dispSigmaX = result.sigma1;
    dispSigmaY = result.sigma2;
    dispTau = 0;
    modeSubtitle = result.isIsotropic
      ? 'Isotropic (any plane)'
      : `Principal θp1 = ${formatNumber(displayAngle, 2)}°`;
  } else if (viewMode === 'max-shear') {
    displayAngle = result.thetaSPlus;
    dispSigmaX = result.sigmaAvg;
    dispSigmaY = result.sigmaAvg;
    dispTau = result.tauMaxInPlane;
    modeSubtitle = result.isIsotropic
      ? 'Isotropic (τmax = 0)'
      : `Max Shear θs+ = ${formatNumber(displayAngle, 2)}°`;
  }

  const arrows = computeStressElementArrows(dispSigmaX, dispSigmaY, dispTau, 22, 48);

  // Upright label positions computed in screen coordinates
  const labelOffset = HALF_BOX + (arrows.normalX.visible ? arrows.normalX.length + 18 : 24);
  const labelYOffset = HALF_BOX + (arrows.normalY.visible ? arrows.normalY.length + 18 : 24);
  const xFacePos = rotateScreenPoint(labelOffset, 0, displayAngle);
  const yFacePos = rotateScreenPoint(0, -labelYOffset, displayAngle);
  const shearPos = rotateScreenPoint(HALF_BOX + 14, -HALF_BOX - 14, displayAngle);

  // Angle arc from +x (0 deg) to +x' (-displayAngle in SVG)
  const arcR = 72;
  const showArc = Math.abs(displayAngle) > 0.5;
  const endRad = -displayAngle * DEG_TO_RAD;
  const arcStartX = CX + arcR;
  const arcStartY = CY;
  const arcEndX = CX + arcR * Math.cos(endRad);
  const arcEndY = CY + arcR * Math.sin(endRad);
  const sweepFlag = displayAngle >= 0 ? 0 : 1; // 0 = CCW in SVG
  const largeArc = Math.abs(displayAngle) > 180 ? 1 : 0;
  const midArcRad = endRad / 2;
  const arcLabelX = CX + (arcR + 14) * Math.cos(midArcRad);
  const arcLabelY = CY + (arcR + 14) * Math.sin(midArcRad);

  const shearOffset = HALF_BOX + 10;
  const shearHalfLen = Math.min(34, Math.max(20, arrows.shear.length * 0.72));

  return (
    <div className="element-panel">
      <div className="element-mode-bar" role="group" aria-label="Stress element view mode">
        <button
          type="button"
          className={`mode-pill ${viewMode === 'rotated' ? 'active' : ''}`}
          onClick={() => setViewMode('rotated')}
        >
          Rotated (θ)
        </button>
        <button
          type="button"
          className={`mode-pill ${viewMode === 'principal' ? 'active' : ''}`}
          onClick={() => setViewMode('principal')}
        >
          Principal (θp)
        </button>
        <button
          type="button"
          className={`mode-pill ${viewMode === 'max-shear' ? 'active' : ''}`}
          onClick={() => setViewMode('max-shear')}
        >
          Max Shear (θs)
        </button>
      </div>

      <div className="element-subtitle">{modeSubtitle}</div>

      <svg
        viewBox="0 0 370 320"
        className="element-svg"
        role="img"
        aria-label="Rotated 2D stress element"
      >
        <defs>
          <marker id="arrow-normal-pos" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#2563EB" />
          </marker>
          <marker id="arrow-normal-neg" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#0891B2" />
          </marker>
          <marker id="arrow-shear" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#DC2626" />
          </marker>
        </defs>

        {/* Fixed reference x, y axes */}
        <line x1={30} y1={CY} x2={340} y2={CY} stroke="#CBD5E1" strokeWidth={1.2} strokeDasharray="5 4" />
        <line x1={CX} y1={25} x2={CX} y2={295} stroke="#CBD5E1" strokeWidth={1.2} strokeDasharray="5 4" />
        <text x={343} y={CY + 4} fontSize="11" fill="#64748B" fontWeight="600">x</text>
        <text x={CX + 5} y={24} fontSize="11" fill="#64748B" fontWeight="600">y</text>

        {/* Rotated x', y' axes */}
        <g transform={`rotate(${-displayAngle}, ${CX}, ${CY})`}>
          <line x1={CX - 125} y1={CY} x2={CX + 125} y2={CY} stroke="#94A3B8" strokeWidth={1.2} />
          <line x1={CX} y1={CY - 120} x2={CX} y2={CY + 120} stroke="#94A3B8" strokeWidth={1.2} />
        </g>

        {/* CCW angle arc */}
        {showArc && (
          <>
            <path
              d={`M ${arcStartX.toFixed(2)} ${arcStartY.toFixed(2)} A ${arcR} ${arcR} 0 ${largeArc} ${sweepFlag} ${arcEndX.toFixed(2)} ${arcEndY.toFixed(2)}`}
              fill="none"
              stroke="#EA580C"
              strokeWidth={1.6}
            />
            <text
              x={arcLabelX}
              y={arcLabelY + 4}
              fontSize="10.5"
              fontWeight="700"
              fill="#C2410C"
              textAnchor="middle"
            >
              {formatNumber(displayAngle, 1)}°
            </text>
          </>
        )}

        {/* Rotated square element + stress arrows */}
        <g transform={`rotate(${-displayAngle}, ${CX}, ${CY})`}>
          <rect
            x={CX - HALF_BOX}
            y={CY - HALF_BOX}
            width={HALF_BOX * 2}
            height={HALF_BOX * 2}
            fill="#F8FAFC"
            stroke="#0F172A"
            strokeWidth={2}
            rx={2}
          />
          <text x={CX + HALF_BOX - 13} y={CY + 4} fontSize="10" fill="#475569" fontWeight="600">
            x′
          </text>
          <text x={CX} y={CY - HALF_BOX + 13} fontSize="10" fill="#475569" fontWeight="600" textAnchor="middle">
            y′
          </text>

          {/* Normal stress on +/- x' faces */}
          {arrows.normalX.visible && (() => {
            const len = arrows.normalX.length;
            const isTension = arrows.normalX.sign > 0;
            const marker = isTension ? 'url(#arrow-normal-pos)' : 'url(#arrow-normal-neg)';
            const color = isTension ? '#2563EB' : '#0891B2';
            const rx1 = isTension ? CX + HALF_BOX : CX + HALF_BOX + len;
            const rx2 = isTension ? CX + HALF_BOX + len : CX + HALF_BOX + 2;
            const lx1 = isTension ? CX - HALF_BOX : CX - HALF_BOX - len;
            const lx2 = isTension ? CX - HALF_BOX - len : CX - HALF_BOX - 2;
            return (
              <g>
                <line x1={rx1} y1={CY} x2={rx2} y2={CY} stroke={color} strokeWidth={2.2} markerEnd={marker} />
                <line x1={lx1} y1={CY} x2={lx2} y2={CY} stroke={color} strokeWidth={2.2} markerEnd={marker} />
              </g>
            );
          })()}

          {/* Normal stress on +/- y' faces */}
          {arrows.normalY.visible && (() => {
            const len = arrows.normalY.length;
            const isTension = arrows.normalY.sign > 0;
            const marker = isTension ? 'url(#arrow-normal-pos)' : 'url(#arrow-normal-neg)';
            const color = isTension ? '#2563EB' : '#0891B2';
            const ty1 = isTension ? CY - HALF_BOX : CY - HALF_BOX - len;
            const ty2 = isTension ? CY - HALF_BOX - len : CY - HALF_BOX - 2;
            const by1 = isTension ? CY + HALF_BOX : CY + HALF_BOX + len;
            const by2 = isTension ? CY + HALF_BOX + len : CY + HALF_BOX + 2;
            return (
              <g>
                <line x1={CX} y1={ty1} x2={CX} y2={ty2} stroke={color} strokeWidth={2.2} markerEnd={marker} />
                <line x1={CX} y1={by1} x2={CX} y2={by2} stroke={color} strokeWidth={2.2} markerEnd={marker} />
              </g>
            );
          })()}

          {/* Shear stress arrows on all 4 faces */}
          {arrows.shear.visible && (() => {
            const pos = arrows.shear.sign > 0;
            // Positive shear: +x' face points upward (-y in SVG), +y' face points right (+x)
            return (
              <g>
                {/* +x' face */}
                <line
                  x1={CX + shearOffset}
                  y1={pos ? CY + shearHalfLen : CY - shearHalfLen}
                  x2={CX + shearOffset}
                  y2={pos ? CY - shearHalfLen : CY + shearHalfLen}
                  stroke="#DC2626"
                  strokeWidth={2}
                  markerEnd="url(#arrow-shear)"
                />
                {/* -x' face */}
                <line
                  x1={CX - shearOffset}
                  y1={pos ? CY - shearHalfLen : CY + shearHalfLen}
                  x2={CX - shearOffset}
                  y2={pos ? CY + shearHalfLen : CY - shearHalfLen}
                  stroke="#DC2626"
                  strokeWidth={2}
                  markerEnd="url(#arrow-shear)"
                />
                {/* +y' (top) face */}
                <line
                  x1={pos ? CX - shearHalfLen : CX + shearHalfLen}
                  y1={CY - shearOffset}
                  x2={pos ? CX + shearHalfLen : CX - shearHalfLen}
                  y2={CY - shearOffset}
                  stroke="#DC2626"
                  strokeWidth={2}
                  markerEnd="url(#arrow-shear)"
                />
                {/* -y' (bottom) face */}
                <line
                  x1={pos ? CX + shearHalfLen : CX - shearHalfLen}
                  y1={CY + shearOffset}
                  x2={pos ? CX - shearHalfLen : CX + shearHalfLen}
                  y2={CY + shearOffset}
                  stroke="#DC2626"
                  strokeWidth={2}
                  markerEnd="url(#arrow-shear)"
                />
              </g>
            );
          })()}
        </g>

        {/* Upright numeric labels outside rotated element */}
        <text x={xFacePos.x} y={xFacePos.y + 4} fontSize="11" fontWeight="700" fill="#1E40AF" textAnchor="middle">
          σx′={formatNumber(dispSigmaX, 1)} {unit}
        </text>
        <text x={yFacePos.x} y={yFacePos.y + 4} fontSize="11" fontWeight="700" fill="#1E40AF" textAnchor="middle">
          σy′={formatNumber(dispSigmaY, 1)} {unit}
        </text>
        <text x={shearPos.x} y={shearPos.y} fontSize="10.5" fontWeight="700" fill="#B91C1C" textAnchor="middle">
          τx′y′={formatNumber(dispTau, 1)} {unit}
        </text>
      </svg>

      <div className="sign-key">
        <span><i className="dot dot-tension" /> +σ Tension (outward)</span>
        <span><i className="dot dot-comp" /> −σ Compression (inward)</span>
        <span><i className="dot dot-shear" /> +τ Upper-right / lower-left</span>
      </div>
    </div>
  );
};
