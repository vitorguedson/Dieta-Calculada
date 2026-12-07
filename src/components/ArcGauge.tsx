import React, { useId } from 'react';
import { SemanticTone } from '../engine/dietRecommendationEngine';

export type GaugeTone = SemanticTone | 'neutral';

export const TONE_STYLES: Record<
  GaugeTone,
  {
    stroke: string;
    glow: string;
    text: string;
    badgeBg: string;
    badgeText: string;
    dot: string;
  }
> = {
  optimal: {
    stroke: '#10B981',
    glow: 'rgba(16, 185, 129, 0.35)',
    text: 'text-emerald-600 dark:text-emerald-400',
    badgeBg: 'bg-emerald-500/12 border-emerald-500/25',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  attention: {
    stroke: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.35)',
    text: 'text-amber-600 dark:text-amber-400',
    badgeBg: 'bg-amber-500/12 border-amber-500/25',
    badgeText: 'text-amber-700 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  alert: {
    stroke: '#F43F5E',
    glow: 'rgba(244, 63, 94, 0.38)',
    text: 'text-rose-600 dark:text-rose-400',
    badgeBg: 'bg-rose-500/12 border-rose-500/25',
    badgeText: 'text-rose-700 dark:text-rose-300',
    dot: 'bg-rose-500',
  },
  neutral: {
    stroke: '#64748B',
    glow: 'rgba(100, 116, 139, 0.25)',
    text: 'text-slate-600 dark:text-slate-400',
    badgeBg: 'bg-slate-500/10 border-slate-500/20',
    badgeText: 'text-slate-600 dark:text-slate-300',
    dot: 'bg-slate-400',
  },
};

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

interface ArcGaugeProps {
  /** Progress percentage from 0 to 100 */
  percent: number;
  tone: GaugeTone;
  size?: 'sm' | 'md' | 'lg';
  valueLabel: string;
  subLabel?: string;
  caption?: string;
  showTicks?: boolean;
  muted?: boolean;
}

const SIZE_CONFIG = {
  sm: { box: 96, r: 36, stroke: 7, tickCount: 15, valCls: 'text-base', subCls: 'text-[10px]' },
  md: { box: 132, r: 50, stroke: 9, tickCount: 21, valCls: 'text-2xl', subCls: 'text-[11px]' },
  lg: { box: 156, r: 60, stroke: 10.5, tickCount: 25, valCls: 'text-3xl', subCls: 'text-xs' },
};

export const ArcGauge: React.FC<ArcGaugeProps> = ({
  percent,
  tone,
  size = 'md',
  valueLabel,
  subLabel,
  caption,
  showTicks = true,
  muted = false,
}) => {
  const filterId = useId();
  const cfg = SIZE_CONFIG[size];
  const cx = cfg.box / 2;
  const cy = cfg.box / 2;

  // 240-degree Bevel-style graduated arc (from -120° to +120°)
  const startAngle = -120;
  const totalSweep = 240;
  const clampedPct = Math.max(0, Math.min(100, percent));
  const activeSweep = (clampedPct / 100) * totalSweep;

  const trackPath = describeArc(cx, cy, cfg.r, startAngle, startAngle + totalSweep);
  const activePath =
    activeSweep > 1.5
      ? describeArc(cx, cy, cfg.r, startAngle, startAngle + activeSweep)
      : null;

  const palette = TONE_STYLES[muted ? 'neutral' : tone];

  // Graduated inner ticks
  const ticks = showTicks
    ? Array.from({ length: cfg.tickCount }, (_, i) => {
        const ratio = i / (cfg.tickCount - 1);
        const angle = startAngle + ratio * totalSweep;
        const isMajor = i % 4 === 0;
        const innerR = cfg.r - cfg.stroke / 2 - (isMajor ? 7 : 4.5);
        const outerR = cfg.r - cfg.stroke / 2 - 2;
        const p1 = polarToCartesian(cx, cy, innerR, angle);
        const p2 = polarToCartesian(cx, cy, outerR, angle);
        const lit = ratio * 100 <= clampedPct && clampedPct > 0;
        return { p1, p2, lit, isMajor };
      })
    : [];

  return (
    <div className="relative inline-flex flex-col items-center justify-center">
      <div
        className="relative flex items-center justify-center"
        style={{ width: cfg.box, height: cfg.box }}
      >
        <svg
          width={cfg.box}
          height={cfg.box}
          viewBox={`0 0 ${cfg.box} ${cfg.box}`}
          className="overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <filter id={filterId} x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="3"
                floodColor={palette.glow}
              />
            </filter>
          </defs>

          {/* Background Track */}
          <path
            d={trackPath}
            fill="none"
            stroke="var(--bevel-track)"
            strokeWidth={cfg.stroke}
            strokeLinecap="round"
          />

          {/* Graduated Ticks */}
          {ticks.map((t, idx) => (
            <line
              key={idx}
              x1={t.p1.x}
              y1={t.p1.y}
              x2={t.p2.x}
              y2={t.p2.y}
              stroke={t.lit ? palette.stroke : 'var(--bevel-track)'}
              strokeOpacity={t.lit ? (t.isMajor ? 0.85 : 0.45) : t.isMajor ? 0.9 : 0.45}
              strokeWidth={t.isMajor ? 1.6 : 1}
              strokeLinecap="round"
            />
          ))}

          {/* Active Semantic Arc */}
          {activePath && (
            <path
              d={activePath}
              fill="none"
              stroke={palette.stroke}
              strokeWidth={cfg.stroke}
              strokeLinecap="round"
              filter={`url(#${filterId})`}
              className="transition-all duration-700 ease-out"
            />
          )}
        </svg>

        {/* Center Metric */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-1 text-center">
          <span
            className={`metric-num font-extrabold tracking-tight text-slate-950 dark:text-slate-50 leading-none ${cfg.valCls}`}
          >
            {valueLabel}
          </span>
          {subLabel && (
            <span
              className={`mt-1 font-semibold text-slate-500 dark:text-slate-400 leading-tight ${cfg.subCls}`}
            >
              {subLabel}
            </span>
          )}
        </div>
      </div>

      {caption && (
        <span className="-mt-2 text-[11px] font-bold tracking-tight text-slate-600 dark:text-slate-300">
          {caption}
        </span>
      )}
    </div>
  );
};
