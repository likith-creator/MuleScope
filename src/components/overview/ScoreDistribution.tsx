import { Bar, BarChart, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis } from "recharts";
import { GlassCard } from "../ui";
import { thresholdPositions } from "../../lib/overview";
import type { OverviewData } from "../../lib/overview";

export interface ScoreDistributionProps {
  data: OverviewData;
}

const FILL_LOW = "rgba(244,244,242,0.18)";
const FILL_MEDIUM = "#FFB020";
const FILL_HIGH = "#FF4D4D";
const TICK_FILL = "#9A9CA3";
const BUCKET_WIDTH = 10;
/** Height of the category axis band; reference lines stop above it so they do not cross the tick labels. */
const AXIS_HEIGHT_PX = 30;
/** Horizontal nudge applied to a count label whose bucket centre sits on a reference line. */
const LABEL_NUDGE_PX = 12;
/** A bucket centre within this many score units of a threshold counts as sitting on that line. */
const NEAR_THRESHOLD_SCORE = 2;

/** One row per 10-point bucket. Real counts are kept for the tooltip; *Plotted are square-root values for the bars. */
interface ChartRow {
  label: string;
  /** Bucket centre on the 0-100 score scale (from + 5). */
  centre: number;
  low: number;
  medium: number;
  high: number;
  total: number;
  lowPlotted: number;
  mediumPlotted: number;
  highPlotted: number;
}

interface ScoreTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: ChartRow }>;
}

function ScoreTooltip({ active, payload }: ScoreTooltipProps) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div
      style={{
        background: "#121418",
        border: "1px solid rgba(255,255,255,0.07)",
        color: "#F4F4F2",
        padding: "6px 8px",
        fontSize: 12,
      }}
    >
      <div>{row.label}</div>
      <div>
        low {row.low} · medium {row.medium} · high {row.high}
      </div>
    </div>
  );
}

interface TopLabelProps {
  x?: number;
  y?: number;
  width?: number;
  index?: number;
}

/** Thresholds drawn as overlay lines. Values come from the shared config, never hard-coded. */
const REFERENCE_LINES: { name: string; value: number }[] = [
  { name: "medium", value: thresholdPositions.medium },
  { name: "high", value: thresholdPositions.high },
];

function sitsOnThreshold(centre: number): boolean {
  return REFERENCE_LINES.some((line) => Math.abs(centre - line.value) <= NEAR_THRESHOLD_SCORE);
}

export function ScoreDistribution({ data }: ScoreDistributionProps) {
  const chartData: ChartRow[] = data.scoreBuckets.map((bucket) => ({
    label: `${bucket.from}-${bucket.to}`,
    centre: bucket.from + BUCKET_WIDTH / 2,
    low: bucket.byLevel.low,
    medium: bucket.byLevel.medium,
    high: bucket.byLevel.high,
    total: bucket.count,
    lowPlotted: Math.sqrt(bucket.byLevel.low),
    mediumPlotted: Math.sqrt(bucket.byLevel.medium),
    highPlotted: Math.sqrt(bucket.byLevel.high),
  }));

  // The high segment is the top of each stack (stack order: low, medium, high), so its y is the stack top.
  // A label whose bucket centre sits on a reference line is nudged right so it never overlaps the line.
  const renderTotalLabel = (props: TopLabelProps) => {
    const row = props.index !== undefined ? chartData[props.index] : undefined;
    if (!row || row.total <= 0) return <g />;
    if (props.x === undefined || props.y === undefined || props.width === undefined) return <g />;
    const nudge = sitsOnThreshold(row.centre) ? LABEL_NUDGE_PX : 0;
    return (
      <text
        x={props.x + props.width / 2 + nudge}
        y={props.y - 6}
        textAnchor="middle"
        fill="currentColor"
        className="font-mono text-ink-muted"
        fontSize={11}
      >
        {row.total}
      </text>
    );
  };

  return (
    <GlassCard>
      <h2 className="font-display text-xl text-ink">Risk score distribution</h2>
      <div role="img" aria-label="Bar chart of risk score distribution" className="relative mt-4 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 20, right: 0, bottom: 0, left: 0 }}>
            <XAxis
              dataKey="label"
              tick={{ fill: TICK_FILL, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              interval={0}
            />
            <YAxis hide />
            <RechartsTooltip content={ScoreTooltip} />
            <Bar dataKey="lowPlotted" stackId="a" fill={FILL_LOW} isAnimationActive={false} />
            <Bar dataKey="mediumPlotted" stackId="a" fill={FILL_MEDIUM} isAnimationActive={false} />
            <Bar
              dataKey="highPlotted"
              stackId="a"
              fill={FILL_HIGH}
              isAnimationActive={false}
              label={renderTotalLabel}
            />
          </BarChart>
        </ResponsiveContainer>
        {REFERENCE_LINES.map((line) => (
          <div
            key={line.name}
            className="pointer-events-none absolute top-0 border-l border-ink-muted"
            style={{ left: `${(line.value / 100) * 100}%`, bottom: AXIS_HEIGHT_PX }}
          >
            <span className="absolute left-1 top-0 whitespace-nowrap font-mono text-[11px] text-ink-muted">
              {line.name} {line.value}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-ink-muted">Most accounts are benign; the flagged tail is small.</p>
      <p className="mt-1 text-xs text-ink-muted">square-root scale</p>
    </GlassCard>
  );
}
