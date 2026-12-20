import { useState, type ReactNode } from 'react';
import { AnimatedNumber } from '../ui/AnimatedNumber';

/**
 * Lightweight SVG charts (no dependency). Colour roles follow the validated
 * reference palette: single-series blue, ordinal blue steps, fixed status colours.
 * Text always uses text inks, never the series colour. Every chart ships a table view.
 */

export const SERIES_BLUE = '#257de0';
export const ORDINAL_BLUE = ['#1b64be', '#519ced', '#84b9f3'] as const;
export const STATUS = {
  good: '#0aac23',
  critical: '#dc3c3d',
  neutral: '#94a3b8',
  warning: '#fbb315',
} as const;
const GRID = '#e8ebf2';
const TEXT_2 = '#64748b';

export interface Datum {
  label: string;
  value: number;
  /** Optional longer label for the tooltip and table. */
  title?: string;
}

/** Format a number compactly: 1,284 / 12.9K / 4.2M. */
export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (abs >= 10_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return Math.round(value).toLocaleString('en-US');
}

/** Round an axis maximum up to a clean value and return 4 tick values. */
function niceTicks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / 4;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= rough) ?? rough;
  const ticks: number[] = [];
  for (let v = 0; v <= max + step * 0.001; v += step) ticks.push(v);
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

interface ChartCardProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  table?: { headers: [string, string]; rows: Datum[]; format?: (v: number) => string };
  footer?: ReactNode;
  className?: string;
}

/** Card wrapper with title, subtitle, chart, optional footer and a collapsible table view. */
export function ChartCard({ title, subtitle, children, table, footer, className = '' }: ChartCardProps) {
  return (
    <section className={`card card-interactive flex flex-col gap-4 p-5 ${className}`}>
      <div>
        <h3 className="section-title">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex-1">{children}</div>
      {footer}
      {table && table.rows.length > 0 && (
        <details className="no-print group text-xs">
          <summary className="cursor-pointer select-none font-medium text-slate-600 hover:text-slate-900">
            Show table
          </summary>
          <table className="mt-2 w-full text-left">
            <thead className="text-slate-500">
              <tr>
                <th className="py-1 font-medium">{table.headers[0]}</th>
                <th className="py-1 text-right font-medium">{table.headers[1]}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {table.rows.map((row) => (
                <tr key={row.label}>
                  <td className="py-1">{row.title ?? row.label}</td>
                  <td className="py-1 text-right tabular-nums">
                    {(table.format ?? formatCompact)(row.value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  );
}

interface TooltipState {
  x: number;
  y: number;
  label: string;
  value: string;
}

function Tooltip({ tip }: { tip: TooltipState | null }) {
  if (!tip) return null;
  return (
    <div
      role="presentation"
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white shadow-lift"
      style={{ left: `${tip.x}%`, top: `calc(${tip.y}% - 6px)` }}
    >
      <p className="font-medium">{tip.value}</p>
      <p className="text-slate-300">{tip.label}</p>
    </div>
  );
}

interface ColumnChartProps {
  data: Datum[];
  ariaLabel: string;
  color?: string;
  valueLabel?: string;
  format?: (v: number) => string;
  highlightMax?: boolean;
  height?: number;
}

/** Single-series column chart with a hover tooltip and the maximum labelled. */
export function ColumnChart({
  data,
  ariaLabel,
  color = SERIES_BLUE,
  valueLabel = '',
  format = formatCompact,
  highlightMax = true,
  height = 200,
}: ColumnChartProps) {
  const [tip, setTip] = useState<TooltipState | null>(null);
  const width = 640;
  const pad = { top: 22, right: 8, bottom: 26, left: 36 };
  const max = Math.max(0, ...data.map((d) => d.value));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1] || 1;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const band = innerW / Math.max(1, data.length);
  const barW = Math.min(24, band * 0.62);
  const maxIdx = data.findIndex((d) => d.value === max);
  const y = (v: number) => pad.top + innerH - (v / top) * innerH;
  const labelEvery = data.length > 12 ? Math.ceil(data.length / 12) : 1;

  return (
    <div className="relative" onMouseLeave={() => setTip(null)}>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel} className="h-auto w-full">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
            <text x={pad.left - 6} y={y(t) + 3.5} textAnchor="end" fontSize={10} fill={TEXT_2}>
              {format(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = pad.left + band * i + band / 2;
          const h = Math.max(0, y(0) - y(d.value));
          const x = cx - barW / 2;
          const r = Math.min(4, h);
          const path =
            h <= 0
              ? ''
              : `M${x},${y(0)} V${y(d.value) + r} Q${x},${y(d.value)} ${x + r},${y(d.value)} H${x + barW - r} Q${x + barW},${y(d.value)} ${x + barW},${y(d.value) + r} V${y(0)} Z`;
          return (
            <g key={d.label}>
              {path && (
                <path
                  d={path}
                  fill={color}
                  className="grow-y transition-opacity"
                  style={{ animationDelay: `${i * 35}ms` }}
                  opacity={tip && tip.label !== (d.title ?? d.label) ? 0.45 : 1}
                />
              )}
              {highlightMax && i === maxIdx && max > 0 && (
                <text x={cx} y={y(d.value) - 6} textAnchor="middle" fontSize={10.5} fontWeight={600} fill="#0f172a">
                  {format(d.value)}
                </text>
              )}
              {i % labelEvery === 0 && (
                <text x={cx} y={height - 8} textAnchor="middle" fontSize={10} fill={TEXT_2}>
                  {d.label}
                </text>
              )}
              <rect
                aria-hidden="true"
                x={pad.left + band * i}
                y={pad.top}
                width={band}
                height={innerH}
                fill="transparent"
                onMouseEnter={() =>
                  setTip({
                    x: (cx / width) * 100,
                    y: (y(d.value) / height) * 100,
                    label: d.title ?? d.label,
                    value: `${format(d.value)}${valueLabel ? ` ${valueLabel}` : ''}`,
                  })
                }
              />
            </g>
          );
        })}
        <line x1={pad.left} x2={width - pad.right} y1={y(0)} y2={y(0)} stroke="#cbd5e1" strokeWidth={1} />
      </svg>
      <Tooltip tip={tip} />
    </div>
  );
}

interface LineChartProps {
  data: Datum[];
  ariaLabel: string;
  color?: string;
  valueLabel?: string;
  referenceLabel?: string;
  height?: number;
}

/** Single-series line chart with area wash, average reference line and crosshair tooltip. */
export function LineChart({
  data,
  ariaLabel,
  color = SERIES_BLUE,
  valueLabel = '',
  referenceLabel = 'Average',
  height = 200,
}: LineChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const width = 640;
  const pad = { top: 22, right: 70, bottom: 26, left: 36 };
  const max = Math.max(0, ...data.map((d) => d.value));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1] || 1;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const x = (i: number) => pad.left + (data.length <= 1 ? innerW / 2 : (innerW * i) / (data.length - 1));
  const y = (v: number) => pad.top + innerH - (v / top) * innerH;
  const avg = data.length > 0 ? data.reduce((sum, d) => sum + d.value, 0) / data.length : 0;
  const line = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(d.value)}`).join(' ');
  const area = data.length > 0 ? `${line} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z` : '';
  const last = data[data.length - 1];
  const labelEvery = data.length > 12 ? Math.ceil(data.length / 12) : 1;
  const hovered = hover !== null ? data[hover] : null;

  return (
    <div className="relative" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel} className="h-auto w-full">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
            <text x={pad.left - 6} y={y(t) + 3.5} textAnchor="end" fontSize={10} fill={TEXT_2}>
              {formatCompact(t)}
            </text>
          </g>
        ))}
        {area && <path d={area} fill={color} opacity={0.1} />}
        {data.length > 0 && (
          <g>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={y(avg)}
              y2={y(avg)}
              stroke={TEXT_2}
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            <text x={width - pad.right + 4} y={y(avg) + 3.5} fontSize={10} fill={TEXT_2}>
              {referenceLabel} {avg.toFixed(1)}
            </text>
          </g>
        )}
        <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className="draw-line" />
        {last && (
          <circle cx={x(data.length - 1)} cy={y(last.value)} r={4.5} fill={color} stroke="#fff" strokeWidth={2} />
        )}
        {data.map((d, i) =>
          i % labelEvery === 0 ? (
            <text key={d.label} x={x(i)} y={height - 8} textAnchor="middle" fontSize={10} fill={TEXT_2}>
              {d.label}
            </text>
          ) : null,
        )}
        {hovered && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={y(0)} stroke="#94a3b8" strokeWidth={1} />
            <circle cx={x(hover)} cy={y(hovered.value)} r={5} fill={color} stroke="#fff" strokeWidth={2} />
          </g>
        )}
        {data.map((d, i) => {
          const step = data.length <= 1 ? innerW : innerW / (data.length - 1);
          return (
            <rect
              key={`hit-${d.label}`}
              aria-hidden="true"
              x={x(i) - step / 2}
              y={pad.top}
              width={step}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          );
        })}
      </svg>
      {hovered && hover !== null && (
        <Tooltip
          tip={{
            x: (x(hover) / width) * 100,
            y: (y(hovered.value) / height) * 100,
            label: hovered.title ?? hovered.label,
            value: `${formatCompact(hovered.value)}${valueLabel ? ` ${valueLabel}` : ''}`,
          }}
        />
      )}
    </div>
  );
}

interface BarListProps {
  data: Datum[];
  color?: string;
  format?: (v: number) => string;
  ariaLabel: string;
}

/** Horizontal ranked bars (single series) with the value at each bar's tip. */
export function BarList({ data, color = SERIES_BLUE, format = formatCompact, ariaLabel }: BarListProps) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul aria-label={ariaLabel} className="space-y-2.5">
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[minmax(5rem,9rem)_1fr] items-center gap-3 text-xs">
          <span className="truncate font-medium text-slate-700" title={d.title ?? d.label}>
            {d.label}
          </span>
          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="grow-x h-3 rounded-r-[4px]"
              style={{ width: `${Math.max(2, (d.value / max) * 85)}%`, backgroundColor: color }}
            />
            <span className="tabular-nums text-slate-800">{format(d.value)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export interface Segment {
  label: string;
  value: number;
  color: string;
  icon?: ReactNode;
}

/** 100% stacked bar with 2px surface gaps and a legend carrying label, count and share. */
export function StackedBar({ segments, ariaLabel }: { segments: Segment[]; ariaLabel: string }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const visible = segments.filter((s) => s.value > 0);
  return (
    <div className="space-y-3">
      <div role="img" aria-label={ariaLabel} className="flex h-3.5 w-full gap-[2px] overflow-hidden rounded-[4px] bg-slate-100">
        {total > 0 &&
          visible.map((s) => (
            <span
              key={s.label}
              title={`${s.label}: ${s.value}`}
              className="h-full"
              style={{ width: `${(s.value / total) * 100}%`, backgroundColor: s.color }}
            />
          ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-700">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[3px]" style={{ backgroundColor: s.color }} />
            {s.icon}
            <span className="font-medium text-slate-900">{s.label}</span>
            <span className="tabular-nums">
              {s.value}
              {total > 0 && ` · ${Math.round((s.value / total) * 100)}%`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface StatTileProps {
  label: string;
  value: string;
  /** When given, the value counts up to this number (formatted with `format`). */
  numeric?: number;
  format?: (v: number) => string;
  hint?: string;
  accent?: ReactNode;
}

/** KPI stat tile: sentence-case label, semibold value, optional hint. */
export function StatTile({ label, value, numeric, format, hint, accent }: StatTileProps) {
  return (
    <div className="card card-interactive group relative overflow-hidden p-4">
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-brand-600 to-sky-500 transition-transform duration-300 group-hover:scale-x-100"
      />
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
        {numeric !== undefined ? <AnimatedNumber value={numeric} format={format} /> : value}
      </p>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      {accent && <div className="absolute right-3 top-3">{accent}</div>}
    </div>
  );
}
