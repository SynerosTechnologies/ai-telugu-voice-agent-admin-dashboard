import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { CallLogListResponse, TempleItem } from "../types/api";
import {
  formatDuration,
  formatIstDateTime,
} from "../utils/format";
import { CallDetailDialog } from "./CallDetailDialog";
import { LoadingPill, LoadingState } from "./LoadingState";
import { PageHero } from "./PageHero";

interface CallsPageProps {
  maskPii: boolean;
  initialOutcome?: string;
  templeSlug: string;
  temples: TempleItem[];
  isSuperAdmin: boolean;
  onTempleSlugChange: (slug: string) => void;
  refreshTick: number;
}

function outcomeBadgeClass(outcome: string): string {
  if (outcome === "booked")
    return "border-emerald-200 bg-emerald-50 text-emerald-900";
  if (outcome === "enquiry" || outcome === "transferred")
    return "border-[#d7cbb8] bg-[#f3ede2] text-[#3b342d]";
  if (outcome === "abandoned")
    return "border-amber-200 bg-amber-50 text-amber-900";
  if (outcome === "failed") return "border-red-200 bg-red-50 text-red-900";
  return "border-[#e4dccf] bg-[#f3ede2] text-[#3b342d]";
}

export function CallsPage({
  maskPii,
  initialOutcome = "",
  templeSlug,
  temples,
  isSuperAdmin,
  onTempleSlugChange,
  refreshTick,
}: CallsPageProps) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [outcome, setOutcome] = useState(initialOutcome);
  const [hasTranscript, setHasTranscript] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sort, setSort] = useState("newest");
  const [offset, setOffset] = useState(0);
  const limit = 25;

  const [data, setData] = useState<CallLogListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCallId, setSelectedCallId] = useState<string | null>(null);

  useEffect(() => {
    setOutcome(initialOutcome);
    setOffset(0);
  }, [initialOutcome]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setOffset(0);
    }, 260);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    api
      .listCalls(
        {
          outcome,
          has_transcript: hasTranscript,
          from_date: fromDate,
          to_date: toDate,
          search: debouncedSearch,
          temple_slug: templeSlug,
          sort,
          mask_pii: maskPii,
          limit,
          offset,
        },
        controller.signal
      )
      .then((res) => setData(res))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load calls");
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [
    outcome,
    hasTranscript,
    fromDate,
    toDate,
    debouncedSearch,
    templeSlug,
    sort,
    maskPii,
    offset,
    refreshTick,
  ]);

  const resetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setOutcome("");
    setHasTranscript("");
    setFromDate("");
    setToDate("");
    setSort("newest");
    setOffset(0);
  };

  return (
    <section aria-labelledby="calls-heading">
      <PageHero
        headingId="calls-heading"
        title="Call Logs & Transcripts"
        subtitle=""
        actions={
          <button
            type="button"
            className="inline-flex min-h-10 cursor-pointer items-center rounded-xl border border-[#d9c8ad] bg-white/95 px-4 py-2 text-xs font-semibold text-[#7b2019] shadow-2xs transition hover:border-[#b7a07e] hover:bg-[#f6f1e7] active:scale-[0.98] sm:text-sm"
            onClick={resetFilters}
          >
            Reset filters
          </button>
        }
      />

      <search>
        <div className="mb-5 grid grid-cols-1 gap-3.5 rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] p-5 shadow-2xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="calls-search"
              className="text-xs font-semibold text-[#5a4e41]"
            >
              Search transcript / ID / phone
            </label>
            <input
              id="calls-search"
              type="search"
              className="min-h-10 rounded-xl border border-[#d9c8ad] bg-white px-3.5 py-1.5 text-sm text-[#231f1b] transition focus:border-[#8a3314] focus:outline-none"
              value={search}
              placeholder="అభిషేకం, call_id, room…"
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="calls-outcome"
              className="text-xs font-semibold text-[#5a4e41]"
            >
              Outcome
            </label>
            <select
              id="calls-outcome"
              className="min-h-10 cursor-pointer rounded-xl border border-[#d9c8ad] bg-white px-3.5 py-1.5 text-sm text-[#231f1b] transition focus:border-[#8a3314] focus:outline-none"
              value={outcome}
              onChange={(e) => {
                setOutcome(e.target.value);
                setOffset(0);
              }}
            >
              <option value="">All outcomes</option>
              <option value="enquiry">enquiry</option>
              <option value="abandoned">abandoned</option>
              <option value="failed">failed</option>
              <option value="transferred">transferred</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="calls-tx"
              className="text-xs font-semibold text-[#5a4e41]"
            >
              Transcript
            </label>
            <select
              id="calls-tx"
              className="min-h-10 cursor-pointer rounded-xl border border-[#d9c8ad] bg-white px-3.5 py-1.5 text-sm text-[#231f1b] transition focus:border-[#8a3314] focus:outline-none"
              value={hasTranscript}
              onChange={(e) => {
                setHasTranscript(e.target.value);
                setOffset(0);
              }}
            >
              <option value="">Any</option>
              <option value="true">Has transcript</option>
              <option value="false">Empty</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="calls-from"
              className="text-xs font-semibold text-[#5a4e41]"
            >
              From date (IST)
            </label>
            <input
              id="calls-from"
              type="date"
              className="min-h-10 rounded-xl border border-[#d9c8ad] bg-white px-3.5 py-1.5 text-sm text-[#231f1b] transition focus:border-[#8a3314] focus:outline-none"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setOffset(0);
              }}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="calls-to"
              className="text-xs font-semibold text-[#5a4e41]"
            >
              To date (IST)
            </label>
            <input
              id="calls-to"
              type="date"
              className="min-h-10 rounded-xl border border-[#d9c8ad] bg-white px-3.5 py-1.5 text-sm text-[#231f1b] transition focus:border-[#8a3314] focus:outline-none"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setOffset(0);
              }}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="calls-sort"
              className="text-xs font-semibold text-[#5a4e41]"
            >
              Sort by
            </label>
            <select
              id="calls-sort"
              className="min-h-10 cursor-pointer rounded-xl border border-[#d9c8ad] bg-white px-3.5 py-1.5 text-sm text-[#231f1b] transition focus:border-[#8a3314] focus:outline-none"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setOffset(0);
              }}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="longest">Longest duration</option>
              <option value="shortest">Shortest duration</option>
              <option value="most_turns">Most turns</option>
            </select>
          </div>

          {isSuperAdmin && temples.length > 0 ? (
            <div className="flex flex-col gap-1">
              <label
                htmlFor="calls-temple"
                className="text-xs font-semibold text-[#5a4e41]"
              >
                Temple
              </label>
              <select
                id="calls-temple"
                className="min-h-10 cursor-pointer rounded-xl border border-[#d9c8ad] bg-white px-3.5 py-1.5 text-sm text-[#231f1b] transition focus:border-[#8a3314] focus:outline-none"
                value={templeSlug}
                onChange={(e) => {
                  onTempleSlugChange(e.target.value);
                  setOffset(0);
                }}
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
        </div>
      </search>

      {data ? (
        <div
          className="tabular-nums mb-5 flex flex-wrap gap-x-6 gap-y-2 rounded-2xl border border-[#e7d6b5] bg-[#fdf7ea] px-5 py-3 text-sm text-[#3b342d] shadow-2xs"
          aria-live="polite"
        >
          <span>
            <strong>{data.stats.total_matching}</strong> matching call(s)
          </span>
          <span>
            Total duration:{" "}
            <strong>{formatDuration(data.stats.total_duration_seconds)}</strong>
          </span>
          <span>
            Avg duration:{" "}
            <strong>{formatDuration(data.stats.avg_duration_seconds)}</strong>
          </span>
          <span>
            Avg turns: <strong>{data.stats.avg_turn_count.toFixed(1)}</strong>
          </span>
          <span>
            With transcript: <strong>{data.stats.with_transcript_count}</strong>
          </span>
        </div>
      ) : null}

      {error ? (
        <div
          className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      <section
        aria-labelledby="calls-table-heading"
        className="overflow-hidden rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebe2d1] bg-[#faf6ed] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <h2
              id="calls-table-heading"
              className="font-display m-0 text-lg font-semibold text-[#231f1b]"
            >
              Recorded Agent Calls
            </h2>
            <span className="tabular-nums rounded-full border border-[#dec59b] bg-[#fdf5e6] px-2.5 py-0.5 text-xs font-semibold text-[#7c2d12]">
              {data?.total ?? 0}
            </span>
          </div>
          {loading ? <LoadingPill label="Fetching calls…" /> : null}
        </div>

        {loading && !data ? (
          <LoadingState variant="table" label="Loading call logs & transcripts…" />
        ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="calls-table-heading"
          className="table-container responsive-stack max-h-[min(640px,72vh)] max-w-full overflow-auto"
        >
          <table className="w-full border-separate border-spacing-0 text-left text-sm">
            <thead className="sticky top-0 z-10">
              <tr>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                >
                  Time (IST)
                </th>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                >
                  Call ID
                </th>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                >
                  Outcome
                </th>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                >
                  Duration
                </th>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                >
                  Turns
                </th>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                >
                  Caller
                </th>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                >
                  First Caller Question / Preview
                </th>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                >
                  Action
                </th>
              </tr>
            </thead>
          <tbody>
            {loading && !data ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-10 text-center text-[#645b51]"
                >
                  Loading call logs…
                </td>
              </tr>
            ) : !data || data.items.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-10 text-center text-[#645b51]"
                >
                  No call logs match the current filters.
                </td>
              </tr>
            ) : (
              data.items.map((call) => (
                <tr key={call.call_id} className="group">
                  <th
                    scope="row"
                    className="border-b border-[#e4dccf] bg-[#fcfaf6] px-4 py-3 text-left font-semibold text-[#231f1b] whitespace-nowrap group-hover:bg-[#fdf5e6]"
                  >
                    {formatIstDateTime(call.created_at)}
                  </th>
                  <td
                    data-label="Call ID"
                    className="border-b border-[#e4dccf] px-4 py-3 group-hover:bg-[#fdf5e6]"
                  >
                    <div className="font-mono text-xs text-[#231f1b]">
                      {call.call_id}
                    </div>
                  </td>
                  <td
                    data-label="Outcome"
                    className="border-b border-[#e4dccf] px-4 py-3 group-hover:bg-[#fdf5e6]"
                  >
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${outcomeBadgeClass(
                        call.outcome
                      )}`}
                    >
                      {call.outcome}
                    </span>
                  </td>
                  <td
                    data-label="Duration"
                    className="tabular-nums border-b border-[#e4dccf] px-4 py-3 whitespace-nowrap group-hover:bg-[#fdf5e6]"
                  >
                    {formatDuration(call.duration_seconds)}
                  </td>
                  <td
                    data-label="Turns"
                    className="tabular-nums border-b border-[#e4dccf] px-4 py-3 group-hover:bg-[#fdf5e6]"
                  >
                    {call.turn_count ?? call.parsed_turn_count}
                  </td>
                  <td
                    data-label="Caller"
                    className="border-b border-[#e4dccf] px-4 py-3 font-mono text-xs group-hover:bg-[#fdf5e6]"
                  >
                    {call.caller_phone ?? "—"}
                  </td>
                  <td
                    data-label="Transcript Preview"
                    className="border-b border-[#e4dccf] px-4 py-3 group-hover:bg-[#fdf5e6]"
                  >
                    {call.transcript_preview ? (
                      <div
                        className="max-w-[320px] truncate text-[#231f1b]"
                        lang="te"
                      >
                        {call.transcript_preview}
                      </div>
                    ) : (
                      <span className="text-xs text-[#7c7165]">
                        No transcript
                      </span>
                    )}
                  </td>
                  <td
                    data-label="Action"
                    className="border-b border-[#e4dccf] px-4 py-3 group-hover:bg-[#fdf5e6]"
                  >
                    <button
                      type="button"
                      className="inline-flex min-h-9 cursor-pointer items-center rounded-lg bg-[#8a3314] px-3.5 py-1.5 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#72280e] active:scale-[0.98]"
                      onClick={() => setSelectedCallId(call.call_id)}
                    >
                      Read transcript
                    </button>
                  </td>
                </tr>
              ))
            )}
            </tbody>
          </table>
        </div>
        )}
      </section>

      {data && data.total > 0 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#645b51]">
          <span className="tabular-nums">
            Showing {offset + 1}–{Math.min(offset + limit, data.total)} of{" "}
            {data.total}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className="inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-[#d6ccbc] bg-white px-3.5 py-1.5 text-sm font-medium text-[#231f1b] transition-colors hover:bg-[#f3ede2] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={offset === 0}
              onClick={() => setOffset((o) => Math.max(0, o - limit))}
            >
              Previous
            </button>
            <button
              type="button"
              className="inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-[#d6ccbc] bg-white px-3.5 py-1.5 text-sm font-medium text-[#231f1b] transition-colors hover:bg-[#f3ede2] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={offset + limit >= data.total}
              onClick={() => setOffset((o) => o + limit)}
            >
              Next
            </button>
          </div>
        </div>
      ) : null}

      <CallDetailDialog
        callId={selectedCallId}
        maskPii={maskPii}
        onClose={() => setSelectedCallId(null)}
      />
    </section>
  );
}
