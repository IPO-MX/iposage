import { useState, useRef, useLayoutEffect, type ReactNode } from 'react'
import { scaleLinear } from 'd3-scale'
import { num, pct } from '../../lib/format'
export function useWidth() {
  const ref = useRef<HTMLDivElement>(null),
    [width, set] = useState(520)
  useLayoutEffect(() => {
    const el = ref.current!
    const obs = new ResizeObserver(([r]) => set(Math.round(r.contentRect.width)))
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return { ref, width: Math.max(width, 230) }
}
export type Series = {
  label: string
  color: string
  data: number[]
  dash?: string
  weight?: number
  fill?: boolean
  zero?: { at: number; label: string }
}
interface PlotProps {
  series: Series[]
  height?: number
  labels: [number, string][]
  title: (i: number) => ReactNode
  bands?: { start: number; end: number; label: string; fill: string }[]
  marker?: { at: number; label: string }
  guides?: { at: number; label: string }[]
  compact?: boolean
  aria: string
}
export function LinePlot({
  series,
  height = 300,
  labels,
  title,
  bands = [],
  marker,
  guides = [],
  compact,
  aria,
}: PlotProps) {
  const { width, ref } = useWidth(),
    [hover, set] = useState<number>()
  const n = series[0].data.length
  const left = compact ? 43 : 55,
    right = width - 12,
    top = marker || bands.some((b) => b.label) ? 32 : guides.length ? 23 : 12,
    bottom = height - 27
  const x = scaleLinear([0, n - 1], [left, right])
  const vals = series.flatMap((s) => s.data)
  const lo = Math.min(0, ...vals),
    hi = Math.max(0.01, ...vals)
  const pad = compact ? (hi - lo) * 0.045 : 0
  const y = scaleLinear([lo - pad, hi + pad], [bottom, top])
  if (!compact) y.nice(5)
  const ticks = y.ticks(5)
  const markerX = marker && x(marker.at)
  const pillWidth = marker ? marker.label.length * 6.4 + 16 : 0
  const pillX = Math.max(left, Math.min(right - pillWidth, (markerX ?? 0) - pillWidth / 2))
  // Adjacent tiers can break even less than two screen pixels apart.
  const crossings = series
    .flatMap(({ zero, color }) => (zero && zero.at >= 0 && zero.at <= n - 1 ? [{ ...zero, color }] : []))
    .sort((a, b) => a.at - b.at)
  const spacing = Math.min(94, (right - left) / Math.max(1, crossings.length))
  const labelY = y(0) + (y(0) - top > 70 ? -54 : 54)
  const line = (s: Series) =>
    s.data.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(2) + ',' + y(v).toFixed(2)).join('')
  const at = hover != null ? Math.min(n - 1, hover) : undefined
  const stride = Math.max(1, Math.ceil((labels.length * 52) / (right - left)))
  const origin = Math.max(
    0,
    labels.findIndex(([, label]) => label === '0%'),
  )
  const displayed = labels.filter(
    ([i], j) =>
      j === 0 ||
      j === labels.length - 1 ||
      ((j - origin) % stride === 0 && x(i) >= left + 40 && x(i) < right - 50),
  )
  return (
    <div className="plot" ref={ref}>
      <svg
        width="100%"
        height={height}
        role="img"
        aria-label={aria}
        tabIndex={0}
        onPointerMove={(e) =>
          set(
            Math.max(
              0,
              Math.min(
                n - 1,
                Math.round(x.invert(e.clientX - e.currentTarget.getBoundingClientRect().left)),
              ),
            ),
          )
        }
        onPointerLeave={() => set(undefined)}
        onBlur={() => set(undefined)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault()
            set(Math.max(0, Math.min(n - 1, (at ?? 0) + (e.key === 'ArrowLeft' ? -1 : 1))))
          }
        }}
      >
        {bands.map((b) => (
          <g key={b.label}>
            <rect
              x={x(b.start)}
              width={Math.max(1, x(b.end) - x(b.start))}
              y={top}
              height={bottom - top}
              fill={b.fill}
            />
            <text x={(x(b.start) + x(b.end)) / 2} textAnchor="middle" y={16}>
              {x(b.end) - x(b.start) > b.label.length * 6 ? b.label : b.label.split(' ')[0]}
            </text>
          </g>
        ))}
        {ticks.map((v) => (
          <g key={v}>
            <line
              x1={left}
              x2={right}
              y1={y(v)}
              y2={y(v)}
              stroke={v === 0 ? '#abb7bc' : '#e6eaed'}
              strokeDasharray={v === 0 ? undefined : '3 3'}
            />
            <text x={left - 7} y={y(v) + 4} textAnchor="end">
              {num(v, Math.abs(ticks[1] - ticks[0]) < 1 ? 2 : 0)}%
            </text>
          </g>
        ))}
        {guides.map((g) => (
          <g key={g.label}>
            <line
              x1={x(g.at)}
              x2={x(g.at)}
              y1={top - 4}
              y2={bottom}
              stroke="#a7b5bf"
              strokeDasharray="3 4"
            />
            <text x={x(g.at)} y={12} textAnchor="middle">
              {g.label}
            </text>
          </g>
        ))}
        {displayed.map(([i, label], j) => (
          <text
            key={i}
            x={x(i)}
            y={height - 6}
            textAnchor={j === 0 ? 'start' : j === displayed.length - 1 ? 'end' : 'middle'}
          >
            {label}
          </text>
        ))}
        {series
          .slice()
          .reverse()
          .map((s) => (
            <g key={s.label}>
              {s.fill && (
                <path
                  fill={s.color}
                  opacity=".065"
                  d={line(s) + 'L' + right + ',' + y(0) + 'L' + left + ',' + y(0) + 'Z'}
                />
              )}
              <path
                d={line(s)}
                stroke={s.color}
                strokeWidth={s.weight ?? 1.6}
                strokeDasharray={s.dash}
                fill="none"
                strokeLinejoin="round"
              />
              {compact && <circle cx={right} cy={y(s.data[n - 1])} r={3} fill={s.color} />}
            </g>
          ))}
        {marker && markerX != null && marker.at >= 0 && marker.at <= n - 1 && (
          <g className="closeMarker">
            <line x1={markerX} x2={markerX} y1={24} y2={bottom} stroke="#4b5563" strokeDasharray="4 3" />
            <rect x={pillX} y={2} width={pillWidth} height={22} rx={11} fill="#334155" />
            <text x={pillX + pillWidth / 2} y={17} textAnchor="middle">
              {marker.label}
            </text>
          </g>
        )}
        {crossings.map((point, i) => {
          const shift = (i - (crossings.length - 1) / 2) * spacing
          const cx = x(point.at)
          const tx = Math.max(
            left + (i + 0.5) * spacing,
            Math.min(right - (crossings.length - i - 0.5) * spacing, cx + shift),
          )
          return (
            <g key={point.label} className="crossing">
              <line
                x1={cx}
                y1={y(0)}
                x2={tx}
                y2={labelY + Math.sign(y(0) - labelY) * 10}
                stroke={point.color}
              />
              <circle cx={cx} cy={y(0)} r="2.4" stroke={point.color} strokeWidth="1.5" fill="white" />
              <text x={tx} y={labelY + 4} textAnchor="middle" style={{ fill: point.color }}>
                {point.label}
              </text>
            </g>
          )
        })}
        {at != null && (
          <g>
            <line x1={x(at)} x2={x(at)} y1={top} y2={bottom} stroke="#536373" />
            {series.map((s) => (
              <circle
                key={s.label}
                cx={x(at)}
                cy={y(s.data[at])}
                r="3.5"
                stroke="white"
                fill={s.color}
              />
            ))}
          </g>
        )}
      </svg>
      {at != null && (
        <div
          className="tooltip"
          style={{ left: Math.max(0, Math.min(width - 208, x(at) + (x(at) > width / 2 ? -216 : 12))) }}
        >
          <b>{title(at)}</b>
          {series.map((s) => (
            <div key={s.label}>
              <span>
                <i style={{ background: s.color }} />
                {s.label}
              </span>
              <strong>{pct(s.data[at], 2)}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
