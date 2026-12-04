import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { OverviewResponse, TempleItem } from "../types/api";
import {
  formatDuration,
  formatIstDate,
} from "../utils/format";
import { LoadingPill, LoadingState } from "./LoadingState";
import { PageHero } from "./PageHero";

interface OverviewPageProps {
  data: OverviewResponse | null;
  loading: boolean;
  days: number | null;
  onDaysChange: (days: number | null) => void;
  isSuperAdmin: boolean;
  temples: TempleItem[];
  selectedTempleSlug: string;
  onTempleSlugChange: (slug: string) => void;
  onNavigateTemples: () => void;
}

type OverviewSubTab = "summary" | "daily";

function AreaSparkline({
  values,
  stroke,
  fill,
}: {
  values: number[];
  stroke: string;
  fill: string;
}) {
  const gradId = useId();
  const series =
    values.length >= 2
      ? values
      : values.length === 1
        ? [values[0], values[0]]
        : [0, 0];
  const width = 104;
  const height = 40;
  const min = Math.min(...series);
  const max = Math.max(...series);
  const span = max - min || 1;

  const pts = series.map((v, i) => {
    const x = (i / (series.length - 1)) * (width - 4) + 2;
    const y = height - 6 - ((v - min) / span) * (height - 14);
    return { x, y };
  });

  const linePath = pts
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${height} L${pts[0].x.toFixed(1)},${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-10 w-24 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fill} stopOpacity="0.32" />
          <stop offset="100%" stopColor={fill} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function OverviewPage({
  data,
  loading,
  days,
  onDaysChange,
  isSuperAdmin,
  temples,
  selectedTempleSlug,
  onTempleSlugChange,
  onNavigateTemples,
}: OverviewPageProps) {
  const [subTab, setSubTab] = useState<OverviewSubTab>("summary");
  const tabBaseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const subTabs: Array<{
    key: OverviewSubTab;
    label: string;
    badge?: string | number;
  }> = [
    { key: "summary", label: "Summary", badge: 6 },
    {
      key: "daily",
      label: "Daily Trends",
      badge: data ? data.daily_series.length : undefined,
    },
  ];

  const handleTabKeyDown = (
    e: KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % subTabs.length;
    else if (e.key === "ArrowLeft")
      nextIdx = (idx - 1 + subTabs.length) % subTabs.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = subTabs.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      setSubTab(subTabs[nextIdx].key);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const recentDaily = data ? data.daily_series.slice(-14) : [];
  // const maxDailyCalls = Math.max(
  //   1,
  //   ...recentDaily.map((d) => d.call_count)
  // );
  const transcriptPct =
    data && data.total_calls > 0
      ? Math.round((data.calls_with_transcript / data.total_calls) * 1000) / 10
      : 0;

  const abandonedCalls =
    data?.outcomes.find((o) => o.outcome === "abandoned")?.count ?? 0;
  const failedCalls =
    data?.outcomes.find((o) => o.outcome === "failed")?.count ?? 0;
  const handledCalls = Math.max(
    0,
    (data?.total_calls ?? 0) - abandonedCalls - failedCalls
  );
  const handledRatePct =
    data && data.total_calls > 0
      ? Math.round((handledCalls / data.total_calls) * 1000) / 10
      : 0;

  const ringRadius = 33;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference * (1 - Math.min(100, Math.max(0, transcriptPct)) / 100);

  return (
    <section aria-labelledby="overview-heading">
      <PageHero
        headingId="overview-heading"
        title="Voice Agent Overview"
        actions={
          <>
            {isSuperAdmin && temples.length > 0 ? (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="overview-temple"
                  className="text-xs font-semibold text-[#5a4e41]"
                >
                  Temple scope
                </label>
                <select
                  id="overview-temple"
                  className="min-h-10 cursor-pointer rounded-xl border border-[#d9c8ad] bg-white/95 px-3.5 py-1.5 text-sm font-medium text-[#231f1b] shadow-2xs transition focus:border-[#8a3314] focus:outline-none"
                  value={selectedTempleSlug}
                  onChange={(e) => onTempleSlugChange(e.target.value)}
                >
                  <option value="">All temples</option>
                  {temples.map((t) => (
                    <option key={t.id} value={t.slug}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="flex flex-col gap-1">
              <label
                htmlFor="overview-range"
                className="text-xs font-semibold text-[#5a4e41]"
              >
                Time window
              </label>
              <select
                id="overview-range"
                className="min-h-10 cursor-pointer rounded-xl border border-[#d9c8ad] bg-white/95 px-3.5 py-1.5 text-sm font-medium text-[#231f1b] shadow-2xs transition focus:border-[#8a3314] focus:outline-none"
                value={days === null ? "all" : String(days)}
                onChange={(e) => {
                  const v = e.target.value;
                  onDaysChange(v === "all" ? null : Number(v));
                }}
              >
                <option value="all">All time</option>
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
              </select>
            </div>
          </>
        }
      />

      {loading && !data ? (
        <LoadingState
          variant="cards"
          label="Loading overview telemetry…"
          cardCount={6}
        />
      ) : null}

      {data ? (
        <>
          {/* Overview Sub-tabs Navigation */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Overview sections"
              className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-[#e3d7c0] bg-[#efe7d6] p-1 shadow-2xs"
            >
              {subTabs.map((t, idx) => {
                const selected = subTab === t.key;
                return (
                  <button
                    key={t.key}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    id={`${tabBaseId}-tab-${t.key}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`${tabBaseId}-panel-${t.key}`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setSubTab(t.key)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm transition ${
                      selected
                        ? "bg-[#fcfaf6] font-semibold text-[#7b2019] shadow-xs ring-1 ring-[#d9c8ad]"
                        : "font-medium text-[#5a4e41] hover:bg-white/50 hover:text-[#231f1b]"
                    }`}
                  >
                    <span>{t.label}</span>
                    {t.badge !== undefined ? (
                      <span
                        className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          selected
                            ? "bg-[#f8ead7] text-[#7b2019]"
                            : "bg-[#e3d7c0] text-[#4a4035]"
                        }`}
                      >
                        {t.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            {loading ? <LoadingPill label="Updating…" /> : null}
          </div>

          {subTab === "summary" ? (
            <div
              role="tabpanel"
              id={`${tabBaseId}-panel-summary`}
              aria-labelledby={`${tabBaseId}-tab-summary`}
            >
              {/* 6 KPI Cards Grid */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {/* 1. Total Calls */}
            <article className="flex items-end justify-between gap-3 rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] p-5 shadow-2xs transition hover:border-[#d5c4a7]">
              <div className="min-w-0">
                <div className="mb-2 flex items-center gap-3">
                  <span
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f9e5e1] text-[#a33329]"
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="h-4 w-4"
                    >
                      <path d="M3.654 1.328a.678.678 0 0 0-1.015-.063L1.605 2.3c-.483.484-.661 1.169-.45 1.77a17.6 17.6 0 0 0 4.168 6.608 17.6 17.6 0 0 0 6.608 4.168c.601.211 1.286.033 1.77-.45l1.034-1.034a.678.678 0 0 0-.063-1.015l-2.307-1.794a.68.68 0 0 0-.58-.122l-2.19.547a1.75 1.75 0 0 1-1.657-.459L5.482 8.062a1.75 1.75 0 0 1-.46-1.657l.548-2.19a.68.68 0 0 0-.122-.58z" />
                    </svg>
                  </span>
                  <h2 className="m-0 text-sm font-semibold text-[#3b342d]">
                    Total Calls
                  </h2>
                </div>
                <p className="tabular-nums m-0 pl-12 text-3xl font-bold tracking-tight text-[#8b231b]">
                  {data.total_calls.toLocaleString("en-IN")}
                </p>
                <p className="mt-2 mb-0 text-xs text-[#645b51]">
                  <span className="font-semibold text-[#1b7a43]">
                    &uarr; {data.calls_today} today
                  </span>{" "}
                  &middot; {data.calls_with_transcript} with transcript
                </p>
              </div>

              <AreaSparkline
                values={recentDaily.map((d) => d.call_count)}
                stroke="#b03a2e"
                fill="#c0392b"
              />
            </article>

            {/* 2. Average Duration */}
            <article className="flex items-end justify-between gap-3 rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] p-5 shadow-2xs transition hover:border-[#d5c4a7]">
              <div className="min-w-0">
                <div className="mb-2 flex items-center gap-3">
                  <span
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fdf1d6] text-[#c26d0a]"
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      className="h-4.5 w-4.5"
                    >
                      <circle cx="10" cy="10" r="7" />
                      <path strokeLinecap="round" d="M10 6v4l2.5 1.5" />
                    </svg>
                  </span>
                  <h2 className="m-0 text-sm font-semibold text-[#3b342d]">
                    Average Duration
                  </h2>
                </div>
                <p className="tabular-nums m-0 pl-12 text-3xl font-bold tracking-tight text-[#231f1b]">
                  {formatDuration(data.avg_duration_seconds)}
                </p>
                <p className="mt-2 mb-0 text-xs text-[#645b51]">
                  Total {formatDuration(data.total_duration_seconds)} &middot;
                  Max {formatDuration(data.max_duration_seconds)}
                </p>
              </div>

              <AreaSparkline
                values={recentDaily.map((d) => d.avg_duration_seconds)}
                stroke="#d97706"
                fill="#f59e0b"
              />
            </article>

            {/* 3. Conversation Turns */}
            <article className="flex items-end justify-between gap-3 rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] p-5 shadow-2xs transition hover:border-[#d5c4a7]">
              <div className="min-w-0">
                <div className="mb-2 flex items-center gap-3">
                  <span
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e3f2e8] text-[#1b7a43]"
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="h-4 w-4"
                    >
                      <path
                        fillRule="evenodd"
                        d="M3.43 2.524A41.29 41.29 0 0 1 10 2c2.236 0 4.43.18 6.57.524 1.437.231 2.43 1.49 2.43 2.902v5.148c0 1.413-.993 2.67-2.43 2.902a41.102 41.102 0 0 1-3.55.414c-.28.02-.521.18-.643.413l-1.712 3.293a.75.75 0 0 1-1.33 0l-1.713-3.293a.783.783 0 0 0-.642-.413 41.108 41.108 0 0 1-3.55-.414C1.993 13.245 1 11.986 1 10.574V5.426c0-1.413.993-2.67 2.43-2.902Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                  <h2 className="m-0 text-sm font-semibold text-[#3b342d]">
                    Conversation Turns
                  </h2>
                </div>
                <p className="tabular-nums m-0 pl-12 text-3xl font-bold tracking-tight text-[#231f1b]">
                  {data.avg_turn_count.toFixed(1)}
                </p>
                <p className="mt-2 mb-0 text-xs text-[#645b51]">
                  avg turns per call &middot;{" "}
                  {data.total_turns.toLocaleString("en-IN")} total
                </p>
              </div>

              <AreaSparkline
                values={recentDaily.map(
                  (d) => d.enquiry_count || d.call_count
                )}
                stroke="#1b7a43"
                fill="#22c55e"
              />
            </article>

            {/* 4. Transcript Coverage (Donut Ring Card) */}
            <article className="flex items-center gap-5 rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] p-5 shadow-2xs transition hover:border-[#d5c4a7]">
              <div className="relative flex h-22 w-22 shrink-0 items-center justify-center">
                <svg
                  viewBox="0 0 84 84"
                  className="h-22 w-22 -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="42"
                    cy="42"
                    r={ringRadius}
                    fill="none"
                    stroke="#e5ece6"
                    strokeWidth="7.5"
                  />
                  <circle
                    cx="42"
                    cy="42"
                    r={ringRadius}
                    fill="none"
                    stroke="#1b7a43"
                    strokeWidth="7.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <span className="tabular-nums absolute text-sm font-bold text-[#231f1b]">
                  {transcriptPct}%
                </span>
              </div>

              <div className="min-w-0">
                <h2 className="m-0 text-sm font-semibold text-[#3b342d]">
                  Transcript Coverage
                </h2>
                <p className="tabular-nums mt-1 mb-0 text-3xl font-bold tracking-tight text-[#231f1b]">
                  {data.calls_with_transcript.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 mb-0 text-xs text-[#645b51]">
                  of {data.total_calls.toLocaleString("en-IN")} recorded calls
                </p>
              </div>
            </article>

            {/* 5. Handled Calls (Completion Rate) */}
            <article className="flex flex-col justify-between rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] p-5 shadow-2xs transition hover:border-[#d5c4a7]">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e6effa] text-[#2563eb]"
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="h-4 w-4"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                  <h2 className="m-0 text-sm font-semibold text-[#3b342d]">
                    Handled Calls
                  </h2>
                </div>
                <span className="tabular-nums text-xs font-semibold text-[#1b7a43]">
                  {handledRatePct}% handled
                </span>
              </div>

              <div className="pl-12">
                <p className="tabular-nums mt-1 mb-0 text-3xl font-bold tracking-tight text-[#231f1b]">
                  {handledCalls.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 mb-2.5 text-xs text-[#645b51]">
                  {abandonedCalls.toLocaleString("en-IN")} abandoned
                  {failedCalls > 0
                    ? ` · ${failedCalls.toLocaleString("en-IN")} failed`
                    : ""}
                </p>
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full bg-[#e8ecf2]"
                  role="progressbar"
                  aria-valuenow={Math.round(handledRatePct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Handled call completion rate"
                >
                  <div
                    className="h-full rounded-full bg-[#3b82f6]"
                    style={{
                      width: `${Math.min(100, Math.max(4, handledRatePct))}%`,
                    }}
                  />
                </div>
              </div>
            </article>

            {/* 6. Temples & Sevas */}
            <article className="flex flex-col justify-between rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] p-5 shadow-2xs transition hover:border-[#d5c4a7]">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fdf1d6] text-[#9a4d09]"
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      className="h-4.5 w-4.5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M10 2.5v2M7 6.5h6l1 2.5H6l1-2.5Zm-2 2.5h10l1.2 3H3.8l1.2-3Zm-.5 3v5.5m11-5.5v5.5M2.5 17.5h15M8.5 17.5V14a1.5 1.5 0 0 1 3 0v3.5"
                      />
                    </svg>
                  </span>
                  <h2 className="m-0 text-sm font-semibold text-[#3b342d]">
                    Temples &amp; Sevas
                  </h2>
                </div>
              </div>

              <div className="mt-1 flex flex-wrap items-end justify-between gap-3 pl-12">
                <div>
                  <p className="tabular-nums m-0 text-2xl font-bold tracking-tight text-[#231f1b]">
                    {data.active_temples}{" "}
                    <span className="text-base font-medium text-[#645b51]">
                      / {data.total_temples} temples
                    </span>
                  </p>
                  <p className="mt-1 mb-0 text-xs text-[#645b51]">
                    {data.active_poojas} active sevas ({data.total_poojas} total)
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onNavigateTemples}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#d9c8ad] bg-white px-3 py-1.5 text-xs font-semibold text-[#7b2019] transition hover:border-[#b7a07e] hover:bg-[#f6f1e7] active:scale-[0.98]"
                >
                  Open Catalogue &rarr;
                </button>
              </div>
            </article>
              </div>
            </div>
          ) : null}

          {subTab === "daily" ? (
            <div
              role="tabpanel"
              id={`${tabBaseId}-panel-daily`}
              aria-labelledby={`${tabBaseId}-tab-daily`}
            >
              {/* Daily Call Volume SVG Chart (temporarily commented out)
              {recentDaily.length > 0 ? (
                <figure className="m-0 mb-6 rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] p-5 shadow-2xs">
                  <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-display text-lg font-semibold text-[#231f1b]">
                      Daily Call Volume (Last {recentDaily.length} Active Days)
                    </span>
                    <span className="text-xs text-[#645b51]">
                      Indian Standard Time (IST)
                    </span>
                  </figcaption>
                  <div className="w-full overflow-x-auto">
                    <svg
                      role="img"
                      aria-label={`Bar chart showing daily call volume across ${recentDaily.length} active days, peaking at ${maxDailyCalls} calls`}
                      viewBox={`0 0 ${Math.max(420, recentDaily.length * 46)} 168`}
                      className="h-44 w-full min-w-[420px]"
                    >
                      <title>Daily Call Volume</title>
                      <line
                        x1="12"
                        y1="132"
                        x2={Math.max(420, recentDaily.length * 46) - 12}
                        y2="132"
                        stroke="#e4dccf"
                        strokeWidth="1"
                      />
                      {recentDaily.map((d, idx) => {
                        const slotW = 46;
                        const barW = 26;
                        const x = 16 + idx * slotW;
                        const barH = Math.max(
                          4,
                          Math.round((d.call_count / maxDailyCalls) * 98)
                        );
                        const y = 132 - barH;
                        const shortDay = d.date.slice(5);
                        return (
                          <g key={d.date}>
                            <rect
                              x={x}
                              y={y}
                              width={barW}
                              height={barH}
                              rx="5"
                              fill="#8a3314"
                              opacity="0.9"
                            >
                              <title>
                                {formatIstDate(d.date)}: {d.call_count} calls (avg{" "}
                                {formatDuration(d.avg_duration_seconds)})
                              </title>
                            </rect>
                            <text
                              x={x + barW / 2}
                              y={y - 5}
                              textAnchor="middle"
                              fontSize="10"
                              fontWeight="600"
                              fill="#3b342d"
                            >
                              {d.call_count}
                            </text>
                            <text
                              x={x + barW / 2}
                              y="150"
                              textAnchor="middle"
                              fontSize="10"
                              fill="#645b51"
                            >
                              {shortDay}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </figure>
              ) : null}
              */}

          {/* Daily Breakdown Table */}
          <section
            aria-labelledby="daily-caption"
            className="overflow-hidden rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebe2d1] bg-[#faf6ed] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <h2
                  id="daily-caption"
                  className="font-display m-0 text-lg font-semibold text-[#231f1b]"
                >
                  Daily Call Volume &amp; Duration (IST)
                </h2>
                <span className="tabular-nums rounded-full border border-[#dec59b] bg-[#fdf5e6] px-2.5 py-0.5 text-xs font-semibold text-[#7c2d12]">
                  {data.daily_series.length}
                </span>
              </div>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-labelledby="daily-caption"
              className="table-container responsive-stack max-h-[min(620px,72vh)] max-w-full overflow-auto"
            >
              <table className="w-full border-separate border-spacing-0 text-left text-sm">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th
                      scope="col"
                      className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                    >
                      Date (IST)
                    </th>
                    <th
                      scope="col"
                      className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                    >
                      Calls
                    </th>
                    <th
                      scope="col"
                      className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                    >
                      Avg Duration
                    </th>
                    <th
                      scope="col"
                      className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                    >
                      Total Duration
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.daily_series.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-10 text-center text-[#645b51]"
                      >
                        No daily call records in this time window.
                      </td>
                    </tr>
                  ) : (
                    [...data.daily_series].reverse().map((row) => (
                      <tr key={row.date} className="group">
                        <th
                          scope="row"
                          className="border-b border-[#efe8da] bg-[#fcfaf6] px-4 py-2.5 text-left font-semibold text-[#231f1b] group-hover:bg-[#fdf7ec]"
                        >
                          {formatIstDate(row.date)}
                        </th>
                        <td
                          data-label="Calls"
                          className="tabular-nums border-b border-[#efe8da] px-4 py-2.5 group-hover:bg-[#fdf7ec]"
                        >
                          {row.call_count}
                        </td>
                        <td
                          data-label="Avg Duration"
                          className="tabular-nums border-b border-[#efe8da] px-4 py-2.5 group-hover:bg-[#fdf7ec]"
                        >
                          {formatDuration(row.avg_duration_seconds)}
                        </td>
                        <td
                          data-label="Total Duration"
                          className="tabular-nums border-b border-[#efe8da] px-4 py-2.5 group-hover:bg-[#fdf7ec]"
                        >
                          {formatDuration(row.total_duration_seconds)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
