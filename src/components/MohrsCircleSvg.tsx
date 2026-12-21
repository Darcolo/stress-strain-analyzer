import React, { useRef, useState } from 'react';
import { computeMohrViewport, pointerToPlaneAngleDeg } from '../math/geometry';
import type { GaugeMohrPoint } from '../math/types';
import { DEG_TO_RAD, formatNumber } from '../math/units';

export interface MohrsCircleSvgProps {
  mode: 'stress' | 'strain';
  avg: number;
  delta: number;
  halfShear: number;
  radius: number;
  principal1: number;
  principal2: number;
  unitLabel: string;
  isIsotropic: boolean;
  // Interactive stress-plane props
  thetaDeg?: number;
  activeNormalX?: number;
  activeNormalY?: number;
  activeHalfShear?: number;
  onAngleChange?: (thetaDeg: number) => void;
  // Strain rosette gauge markers
  gaugePoints?: [GaugeMohrPoint, GaugeMohrPoint, GaugeMohrPoint];
}

const SVG_W = 540;
const SVG_H = 420;
const PADDING = 58;

function buildArcPath(
  cx: number,
  cy: number,
  rArc: number,
  startRad: number,
  endRad: number,
  ccwPhysical: boolean
): string {
  // In SVG (+x right, +y down), increasing atan2 angle is CW, decreasing is CCW.
  const sx = cx + rArc * Math.cos(startRad);
  const sy = cy + rArc * Math.sin(startRad);
  const ex = cx + rArc * Math.cos(endRad);
  const ey = cy + rArc * Math.sin(endRad);

  let diff = endRad - startRad;
  while (diff <= -Math.PI) diff += 2 * Math.PI;
  while (diff > Math.PI) diff -= 2 * Math.PI;

  const largeArc = Math.abs(diff) > Math.PI ? 1 : 0;
  // sweepFlag: 0 = CCW in SVG, 1 = CW in SVG
  const sweepFlag = ccwPhysical ? (diff <= 0 ? 0 : 1) : diff >= 0 ? 1 : 0;
  return `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${rArc.toFixed(2)} ${rArc.toFixed(2)} 0 ${largeArc} ${sweepFlag} ${ex.toFixed(2)} ${ey.toFixed(2)}`;
}

export const MohrsCircleSvg: React.FC<MohrsCircleSvgProps> = ({
  mode,
  avg,
  delta,
  halfShear,
  radius,
  principal1,
  principal2,
  unitLabel,
  isIsotropic,
  thetaDeg = 0,
  activeNormalX,
  activeNormalY,
  activeHalfShear,
  onAngleChange,
  gaugePoints,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const vp = computeMohrViewport(avg, radius, SVG_W, SVG_H, PADDING);
  const cx = vp.toSvgX(avg);
  const cy = vp.toSvgY(0);
  const rPx = radius * vp.pxPerUnit;

  const horizSym = mode === 'stress' ? 'σ' : 'ε';
  const vertSym = mode === 'stress' ? 'τ' : 'γ/2';

  const ax = vp.toSvgX(avg + delta);
  const ay = vp.toSvgY(halfShear);
  const bx = vp.toSvgX(avg - delta);
  const by = vp.toSvgY(-halfShear);

  const interactive = mode === 'stress' && typeof onAngleChange === 'function' && !isIsotropic;

  const updateAngleFromPointer = (clientX: number, clientY: number) => {
    if (!svgRef.current || !onAngleChange) return;
    const svg = svgRef.current;
    let svgX: number;
    let svgY: number;

    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const localPt = pt.matrixTransform(ctm.inverse());
      svgX = localPt.x;
      svgY = localPt.y;
    } else {
      const rect = svg.getBoundingClientRect();
      svgX = ((clientX - rect.left) / Math.max(1, rect.width)) * SVG_W;
      svgY = ((clientY - rect.top) / Math.max(1, rect.height)) * SVG_H;
    }

    const theta = pointerToPlaneAngleDeg(delta, halfShear, svgX - cx, svgY - cy);
    onAngleChange(theta);
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateAngleFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || !isDragging) return;
    updateAngleFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  };

  // Active rotated plane point A' and B'
  const hasActive =
    mode === 'stress' &&
    activeNormalX !== undefined &&
    activeNormalY !== undefined &&
    activeHalfShear !== undefined;
  const apx = hasActive ? vp.toSvgX(activeNormalX!) : ax;
  const apy = hasActive ? vp.toSvgY(activeHalfShear!) : ay;
  const bpx = hasActive ? vp.toSvgX(activeNormalY!) : bx;
  const bpy = hasActive ? vp.toSvgY(-activeHalfShear!) : by;

  // 2*theta arc from CA to CA'
  const showTwoThetaArc =
    hasActive && !isIsotropic && Math.abs(thetaDeg) > 0.25 && rPx > 28;
  const alpha0 = Math.atan2(halfShear, delta);
  const alphaActive = hasActive ? Math.atan2(activeHalfShear!, activeNormalX! - avg) : alpha0;
  const arcR = Math.min(34, Math.max(16, rPx * 0.32));
  const twoThetaArcPath = showTwoThetaArc
    ? buildArcPath(cx, cy, arcR, alpha0, alphaActive, thetaDeg >= 0)
    : '';
  const midAngle = alpha0 - thetaDeg * DEG_TO_RAD;
  const arcLabelX = cx + (arcR + 14) * Math.cos(midAngle);
  const arcLabelY = cy + (arcR + 14) * Math.sin(midAngle);

  const zeroX = vp.toSvgX(0);
  const showYAxisAtZero =
    vp.originOffChart === null && zeroX >= PADDING - 2 && zeroX <= SVG_W - PADDING + 2;
  const yAxisX = showYAxisAtZero ? zeroX : PADDING;

  return (
    <div className="viz-svg-wrap">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className={`mohr-svg ${interactive ? 'is-interactive' : ''} ${isDragging ? 'is-dragging' : ''}`}
        role="img"
        aria-label={
          mode === 'stress'
            ? "Interactive Mohr's Circle for 2D Stress"
            : "Mohr's Circle for Strain"
        }
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <defs>
          <marker
            id={`axis-arrow-${mode}`}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#475569" />
          </marker>
        </defs>

        {/* Grid lines */}
        <g className="mohr-grid">
          {vp.xTicks.map((t) => {
            const x = vp.toSvgX(t);
            return (
              <line
                key={`gx-${t}`}
                x1={x}
                y1={PADDING - 12}
                x2={x}
                y2={SVG_H - PADDING + 12}
                stroke={Math.abs(t) < 1e-9 ? '#CBD5E1' : '#F1F5F9'}
                strokeWidth={Math.abs(t) < 1e-9 ? 1.2 : 1}
              />
            );
          })}
          {vp.yTicks.map((t) => {
            const y = vp.toSvgY(t);
            return (
              <line
                key={`gy-${t}`}
                x1={PADDING - 12}
                y1={y}
                x2={SVG_W - PADDING + 12}
                y2={y}
                stroke={Math.abs(t) < 1e-9 ? '#CBD5E1' : '#F1F5F9'}
                strokeWidth={Math.abs(t) < 1e-9 ? 1.2 : 1}
              />
            );
          })}
        </g>

        {/* Principal Axes */}
        <line
          x1={PADDING - 14}
          y1={cy}
          x2={SVG_W - PADDING + 22}
          y2={cy}
          stroke="#475569"
          strokeWidth={1.5}
          markerEnd={`url(#axis-arrow-${mode})`}
        />
        <line
          x1={yAxisX}
          y1={PADDING - 16}
          x2={yAxisX}
          y2={SVG_H - PADDING + 24}
          stroke="#475569"
          strokeWidth={1.5}
          markerEnd={`url(#axis-arrow-${mode})`}
        />

        {/* Tick labels */}
        <g className="mohr-ticks" fontSize="10" fill="#64748B">
          {vp.xTicks.map((t) => {
            const x = vp.toSvgX(t);
            if (x < PADDING - 6 || x > SVG_W - PADDING + 6) return null;
            return (
              <g key={`tx-${t}`}>
                <line x1={x} y1={cy - 3} x2={x} y2={cy + 3} stroke="#64748B" strokeWidth={1} />
                <text x={x} y={cy + 15} textAnchor="middle">
                  {formatNumber(t, Math.abs(t) < 1 && t !== 0 ? 1 : 0)}
                </text>
              </g>
            );
          })}
          {vp.yTicks.map((t) => {
            if (Math.abs(t) < 1e-9) return null;
            const y = vp.toSvgY(t);
            if (y < PADDING - 6 || y > SVG_H - PADDING + 6) return null;
            return (
              <g key={`ty-${t}`}>
                <line
                  x1={yAxisX - 3}
                  y1={y}
                  x2={yAxisX + 3}
                  y2={y}
                  stroke="#64748B"
                  strokeWidth={1}
                />
                <text x={yAxisX - 7} y={y + 3.5} textAnchor="end">
                  {formatNumber(t, Math.abs(t) < 1 ? 1 : 0)}
                </text>
              </g>
            );
          })}
        </g>

        {/* Axis titles with explicit sign convention */}
        <text x={SVG_W - PADDING + 16} y={cy - 10} fontSize="11.5" fontWeight="600" fill="#0F172A" textAnchor="end">
          {horizSym} ({unitLabel}) →
        </text>
        <text
          x={yAxisX + 8}
          y={SVG_H - PADDING + 22}
          fontSize="11"
          fontWeight="600"
          fill="#0F172A"
          textAnchor="start"
        >
          +{vertSym} ({unitLabel}) downward (Hibbeler)
        </text>
        <text
          x={yAxisX + 8}
          y={PADDING - 16}
          fontSize="10"
          fill="#64748B"
          textAnchor="start"
        >
          −{vertSym}
        </text>

        {/* Off-chart origin badge */}
        {vp.originOffChart && (
          <g transform={`translate(${vp.originOffChart === 'left' ? PADDING + 4 : SVG_W - PADDING - 118}, ${PADDING - 32})`}>
            <rect width="114" height="22" rx="4" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1" />
            <text x="57" y="14.5" textAnchor="middle" fontSize="10" fontWeight="600" fill="#92400E">
              {vp.originOffChart === 'left' ? '← Origin (0,0) off-chart' : 'Origin (0,0) off-chart →'}
            </text>
          </g>
        )}

        {/* Mohr's circle */}
        {!isIsotropic && (
          <circle
            cx={cx}
            cy={cy}
            r={rPx}
            fill="rgba(37, 99, 235, 0.06)"
            stroke="#2563EB"
            strokeWidth={2.2}
          />
        )}

        {/* Center C */}
        <circle cx={cx} cy={cy} r={4} fill="#0F172A" />
        <text x={cx + 6} y={cy - 7} fontSize="11" fontWeight="600" fill="#0F172A">
          C ({formatNumber(avg, 1)})
        </text>

        {isIsotropic ? (
          <g transform={`translate(${SVG_W / 2 - 95}, ${PADDING - 6})`}>
            <rect width="190" height="24" rx="5" fill="#EFF6FF" stroke="#93C5FD" />
            <text x="95" y="15.5" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1D4ED8">
              Isotropic state (R = 0): single point
            </text>
          </g>
        ) : (
          <>
            {/* Principal & Max Shear Markers */}
            <circle cx={vp.toSvgX(principal1)} cy={cy} r={4.5} fill="#059669" stroke="#FFF" strokeWidth={1.5} />
            <text x={vp.toSvgX(principal1) + 7} y={cy - 8} fontSize="10.5" fontWeight="600" fill="#059669">
              {horizSym}₁={formatNumber(principal1, 1)}
            </text>

            <circle cx={vp.toSvgX(principal2)} cy={cy} r={4.5} fill="#059669" stroke="#FFF" strokeWidth={1.5} />
            <text x={vp.toSvgX(principal2) - 7} y={cy - 8} fontSize="10.5" fontWeight="600" fill="#059669" textAnchor="end">
              {horizSym}₂={formatNumber(principal2, 1)}
            </text>

            <circle cx={cx} cy={vp.toSvgY(radius)} r={4} fill="#DC2626" stroke="#FFF" strokeWidth={1.2} />
            <text x={cx + 7} y={vp.toSvgY(radius) + 4} fontSize="10" fontWeight="600" fill="#DC2626">
              +{mode === 'stress' ? 'τmax' : 'γmax/2'}={formatNumber(radius, 1)}
            </text>

            <circle cx={cx} cy={vp.toSvgY(-radius)} r={4} fill="#DC2626" stroke="#FFF" strokeWidth={1.2} />

            {/* Reference diameter A-B */}
            <line
              x1={ax}
              y1={ay}
              x2={bx}
              y2={by}
              stroke="#64748B"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <circle cx={ax} cy={ay} r={4.5} fill="#475569" stroke="#FFF" strokeWidth={1.2} />
            <text x={ax + 7} y={ay + (ay >= cy ? 13 : -7)} fontSize="10.5" fontWeight="600" fill="#334155">
              A(x)
            </text>
            <circle cx={bx} cy={by} r={4} fill="#64748B" stroke="#FFF" strokeWidth={1.2} />
            <text x={bx - 7} y={by + (by >= cy ? 13 : -7)} fontSize="10" fill="#475569" textAnchor="end">
              B(y)
            </text>

            {/* 2*theta arc */}
            {showTwoThetaArc && (
              <>
                <path d={twoThetaArcPath} fill="none" stroke="#EA580C" strokeWidth={1.8} />
                <text
                  x={arcLabelX}
                  y={arcLabelY}
                  fontSize="10.5"
                  fontWeight="700"
                  fill="#C2410C"
                  textAnchor="middle"
                >
                  2θ={formatNumber(2 * thetaDeg, 1)}°
                </text>
              </>
            )}

            {/* Active rotated plane diameter A'-B' */}
            {hasActive && (
              <>
                <line
                  x1={apx}
                  y1={apy}
                  x2={bpx}
                  y2={bpy}
                  stroke="#EA580C"
                  strokeWidth={2.2}
                />
                <circle
                  cx={apx}
                  cy={apy}
                  r={10}
                  fill="rgba(234, 88, 12, 0.16)"
                  stroke="#EA580C"
                  strokeWidth={1.5}
                  className="mohr-handle-ring"
                />
                <circle cx={apx} cy={apy} r={5} fill="#EA580C" stroke="#FFF" strokeWidth={1.5} />
                <text
                  x={apx + (apx >= cx ? 12 : -12)}
                  y={apy + (apy >= cy ? 14 : -10)}
                  fontSize="11"
                  fontWeight="700"
                  fill="#C2410C"
                  textAnchor={apx >= cx ? 'start' : 'end'}
                >
                  A′ ({formatNumber(activeNormalX!, 1)}, {formatNumber(activeHalfShear!, 1)})
                </text>
                <circle cx={bpx} cy={bpy} r={4} fill="#F97316" stroke="#FFF" strokeWidth={1.2} />
                <text
                  x={bpx + (bpx >= cx ? 8 : -8)}
                  y={bpy + (bpy >= cy ? 12 : -8)}
                  fontSize="10"
                  fontWeight="600"
                  fill="#C2410C"
                  textAnchor={bpx >= cx ? 'start' : 'end'}
                >
                  B′
                </text>
              </>
            )}

            {/* Strain rosette gauge points */}
            {mode === 'strain' && gaugePoints && (
              <g>
                <polygon
                  points={gaugePoints
                    .map((g) => `${vp.toSvgX(g.eps).toFixed(1)},${vp.toSvgY(g.halfGamma).toFixed(1)}`)
                    .join(' ')}
                  fill="rgba(124, 58, 237, 0.08)"
                  stroke="#7C3AED"
                  strokeWidth={1.4}
                  strokeDasharray="3 2"
                />
                {gaugePoints.map((g) => {
                  const gx = vp.toSvgX(g.eps);
                  const gy = vp.toSvgY(g.halfGamma);
                  return (
                    <g key={g.label}>
                      <circle cx={gx} cy={gy} r={5} fill="#7C3AED" stroke="#FFF" strokeWidth={1.5} />
                      <text
                        x={gx + (gx >= cx ? 8 : -8)}
                        y={gy + (gy >= cy ? 13 : -8)}
                        fontSize="10.5"
                        fontWeight="700"
                        fill="#5B21B6"
                        textAnchor={gx >= cx ? 'start' : 'end'}
                      >
                        {g.label} ({g.angleDeg}°)
                      </text>
                    </g>
                  );
                })}
              </g>
            )}
          </>
        )}
      </svg>
      {interactive && (
        <div className="viz-hint">
          Drag anywhere on Mohr&apos;s circle to rotate plane angle θ ∈ (−90°, 90°].
        </div>
      )}
    </div>
  );
};
