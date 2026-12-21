import React from 'react';
import type { RosetteResult } from '../math/types';
import { DEG_TO_RAD, formatNumber } from '../math/units';

interface RosetteDiagramSvgProps {
  result: RosetteResult;
}

const CX = 185;
const CY = 155;
const ARM_LEN = 96;

export const RosetteDiagramSvg: React.FC<RosetteDiagramSvgProps> = ({ result }) => {
  const { gaugeAngles, input, thetaP1, thetaP2, isIsotropic, eps1, eps2 } = result;
  const strains = [input.epsA, input.epsB, input.epsC];
  const labels = ['a', 'b', 'c'];

  const p1Rad = -thetaP1 * DEG_TO_RAD;
  const p2Rad = -thetaP2 * DEG_TO_RAD;

  const arcR = 46;
  const showArc = !isIsotropic && Math.abs(thetaP1) > 0.5;
  const arcEndX = CX + arcR * Math.cos(p1Rad);
  const arcEndY = CY + arcR * Math.sin(p1Rad);
  const sweepFlag = thetaP1 >= 0 ? 0 : 1;

  return (
    <div className="viz-svg-wrap">
      <svg
        viewBox="0 0 370 310"
        className="rosette-svg"
        role="img"
        aria-label="Strain rosette gauge geometry and principal strain axes"
      >
        {/* Reference axes */}
        <line x1={25} y1={CY} x2={345} y2={CY} stroke="#E2E8F0" strokeWidth={1.2} strokeDasharray="4 4" />
        <line x1={CX} y1={20} x2={CX} y2={290} stroke="#E2E8F0" strokeWidth={1.2} strokeDasharray="4 4" />
        <text x={342} y={CY - 6} fontSize="11" fill="#64748B" textAnchor="end">+x (0°)</text>
        <text x={CX + 6} y={24} fontSize="11" fill="#64748B">+y (90°)</text>

        {/* Principal strain axes */}
        {!isIsotropic && (
          <g>
            <line
              x1={CX - 115 * Math.cos(p1Rad)}
              y1={CY - 115 * Math.sin(p1Rad)}
              x2={CX + 115 * Math.cos(p1Rad)}
              y2={CY + 115 * Math.sin(p1Rad)}
              stroke="#059669"
              strokeWidth={1.8}
              strokeDasharray="6 3"
            />
            <line
              x1={CX - 95 * Math.cos(p2Rad)}
              y1={CY - 95 * Math.sin(p2Rad)}
              x2={CX + 95 * Math.cos(p2Rad)}
              y2={CY + 95 * Math.sin(p2Rad)}
              stroke="#0D9488"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
            <text
              x={CX + 122 * Math.cos(p1Rad)}
              y={CY + 122 * Math.sin(p1Rad) + 4}
              fontSize="10.5"
              fontWeight="700"
              fill="#059669"
              textAnchor="middle"
            >
              ε₁ ({formatNumber(eps1, 0)})
            </text>
            <text
              x={CX + 104 * Math.cos(p2Rad)}
              y={CY + 104 * Math.sin(p2Rad) + 4}
              fontSize="10"
              fontWeight="600"
              fill="#0D9488"
              textAnchor="middle"
            >
              ε₂ ({formatNumber(eps2, 0)})
            </text>
          </g>
        )}

        {/* Principal angle arc */}
        {showArc && (
          <>
            <path
              d={`M ${CX + arcR} ${CY} A ${arcR} ${arcR} 0 0 ${sweepFlag} ${arcEndX.toFixed(2)} ${arcEndY.toFixed(2)}`}
              fill="none"
              stroke="#059669"
              strokeWidth={1.6}
            />
            <text
              x={CX + (arcR + 15) * Math.cos(p1Rad / 2)}
              y={CY + (arcR + 15) * Math.sin(p1Rad / 2) + 4}
              fontSize="10.5"
              fontWeight="700"
              fill="#059669"
              textAnchor="middle"
            >
              θp1={formatNumber(thetaP1, 1)}°
            </text>
          </>
        )}

        {/* Three strain gauge arms */}
        {gaugeAngles.map((ang, idx) => {
          const val = strains[idx];
          const color = val > 0 ? '#2563EB' : val < 0 ? '#DC2626' : '#475569';
          const bg = val > 0 ? 'rgba(37, 99, 235, 0.12)' : val < 0 ? 'rgba(220, 38, 38, 0.12)' : 'rgba(100, 116, 139, 0.12)';
          const rad = -ang * DEG_TO_RAD;
          const labelX = CX + (ARM_LEN + 24) * Math.cos(rad);
          const labelY = CY + (ARM_LEN + 24) * Math.sin(rad);

          return (
            <g key={labels[idx]}>
              <g transform={`rotate(${-ang}, ${CX}, ${CY})`}>
                <rect
                  x={CX + 18}
                  y={CY - 10}
                  width={ARM_LEN - 20}
                  height={20}
                  rx={4}
                  fill={bg}
                  stroke={color}
                  strokeWidth={1.8}
                />
                {/* Foil grid lines */}
                <path
                  d={`M ${CX + 26} ${CY - 6} v 12 M ${CX + 34} ${CY - 6} v 12 M ${CX + 42} ${CY - 6} v 12 M ${CX + 50} ${CY - 6} v 12 M ${CX + 58} ${CY - 6} v 12 M ${CX + 66} ${CY - 6} v 12 M ${CX + 74} ${CY - 6} v 12`}
                  stroke={color}
                  strokeWidth={1.1}
                  opacity={0.65}
                />
                <line x1={CX} y1={CY} x2={CX + 18} y2={CY} stroke={color} strokeWidth={2} />
              </g>
              <text
                x={labelX}
                y={labelY + 4}
                fontSize="10.5"
                fontWeight="700"
                fill={color}
                textAnchor={Math.cos(rad) > 0.25 ? 'start' : Math.cos(rad) < -0.25 ? 'end' : 'middle'}
              >
                {labels[idx]} ({ang}°): {formatNumber(val, 0)} με
              </text>
            </g>
          );
        })}

        {/* Center hub */}
        <circle cx={CX} cy={CY} r={6} fill="#0F172A" stroke="#FFF" strokeWidth={2} />
      </svg>
      <div className="sign-key">
        <span><i className="dot dot-tension" /> +ε Tension</span>
        <span><i className="dot dot-shear" /> −ε Compression</span>
        <span><i className="dot dot-principal" /> Principal Axes (ε₁, ε₂)</span>
      </div>
    </div>
  );
};
