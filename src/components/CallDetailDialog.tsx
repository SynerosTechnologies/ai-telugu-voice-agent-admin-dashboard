import { useEffect, useId, useRef, useState } from "react";
import { api } from "../api/client";
import type { CallLogDetailResponse } from "../types/api";
import {
  formatDuration,
  formatIstDateTime,
} from "../utils/format";
import { LoadingState } from "./LoadingState";

interface CallDetailDialogProps {
  callId: string | null;
  maskPii: boolean;
  onClose: () => void;
}

function outcomeBadgeClass(outcome: string): string {
  if (outcome === "booked")
    return "border-emerald-200 bg-emerald-50 text-emerald-900";
  if (outcome === "enquiry" || outcome === "transferred")
    return "border-[#d7cbb8] bg-[#f3ede2] text-[#3b342d]";
  if (outcome === "abandoned")
    return "border-[#dec59b] bg-[#fdf5e6] text-[#7c2d12]";
  if (outcome === "failed") return "border-red-200 bg-red-50 text-red-900";
  return "border-[#e4dccf] bg-[#f3ede2] text-[#3b342d]";
}

export function CallDetailDialog({
  callId,
  maskPii,
  onClose,
}: CallDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [detail, setDetail] = useState<CallLogDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRaw, setShowRaw] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (callId) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [callId]);

  useEffect(() => {
    if (!callId) {
      setDetail(null);
      setError(null);
      setShowRaw(false);
      setCopied(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    api
      .getCall(callId, maskPii, controller.signal)
      .then((d) => setDetail(d))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load call");
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [callId, maskPii]);

  const handleCopy = async () => {
    if (!detail?.transcript) return;
    await navigator.clipboard.writeText(detail.transcript);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <dialog
      ref={dialogRef}
      className="detail-dialog m-auto max-h-[calc(100dvh-2.5rem)] w-full max-w-[min(880px,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-[#d7cbb8] bg-[#fcfaf6] p-0 text-[#231f1b] shadow-2xl"
      aria-labelledby={titleId}
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="sacred-topbar sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#e4dccf] bg-[#f6f1e7]/95 px-6 py-4 backdrop-blur-sm">
        <div className="min-w-0">
          <h1
            id={titleId}
            className="font-display m-0 text-2xl font-semibold tracking-tight text-[#231f1b]"
          >
            Call Transcript &amp; Details
          </h1>
          {detail ? (
            <p className="mt-0.5 truncate font-mono text-xs text-[#645b51]">
              {detail.call_id}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          className="inline-flex min-h-9 shrink-0 cursor-pointer items-center rounded-lg border border-[#d7cbb8] bg-white px-3.5 py-1.5 text-sm font-medium text-[#231f1b] shadow-2xs transition hover:border-[#b7a58d] hover:bg-[#f6f1e7] active:scale-[0.98]"
          autoFocus
          onClick={() => dialogRef.current?.close()}
        >
          Close
        </button>
      </div>

      <div className="flex flex-col gap-5 p-6">
        {loading ? (
          <LoadingState
            variant="compact"
            label="Loading call transcript…"
            subtitle="Fetching conversation turns and metadata"
          />
        ) : error ? (
          <div
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
            role="alert"
          >
            {error}
          </div>
        ) : detail ? (
          <>
            <dl className="grid grid-cols-1 gap-4 rounded-xl border border-[#e4dccf] bg-[#f6f1e7]/70 p-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#645b51]">
                  Outcome
                </dt>
                <dd className="mt-1">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${outcomeBadgeClass(detail.outcome)}`}
                  >
                    {detail.outcome}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#645b51]">
                  Duration
                </dt>
                <dd className="mt-1 font-medium text-sm text-[#231f1b] tabular-nums">
                  {formatDuration(detail.duration_seconds)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#645b51]">
                  Turns
                </dt>
                <dd className="mt-1 text-sm text-[#231f1b] tabular-nums">
                  {detail.turn_count ?? detail.turns.length} logged (
                  {detail.turns.length} parsed)
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#645b51]">
                  Caller Phone
                </dt>
                <dd className="mt-1 font-mono text-xs text-[#231f1b] break-words">
                  {detail.caller_phone ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#645b51]">
                  Room Name
                </dt>
                <dd className="mt-1 font-mono text-xs text-[#231f1b] break-words">
                  {detail.room_name ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#645b51]">
                  Started / Logged
                </dt>
                <dd className="mt-1 text-xs font-medium text-[#231f1b] tabular-nums">
                  {formatIstDateTime(detail.created_at)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#645b51]">
                  Improvement Consent
                </dt>
                <dd className="mt-1 text-sm text-[#231f1b]">
                  {detail.improvement_consent ? (
                    <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-900">
                      Opted in
                    </span>
                  ) : (
                    <span className="text-xs text-[#645b51]">Not opted in</span>
                  )}
                </dd>
              </div>
              <div className="sm:col-span-2 md:col-span-3 lg:col-span-4 border-t border-[#e4dccf] pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#645b51]">
                <span>Retention Until</span>
                <span className="font-mono text-[#231f1b]">
                  {formatIstDateTime(detail.retention_until)}
                </span>
              </div>
            </dl>

            {detail.improvement_candidates.length > 0 ? (
              <section
                className="rounded-xl border border-[#e4dccf] bg-white p-4"
                aria-labelledby="linked-cand-title"
              >
                <h2
                  id="linked-cand-title"
                  className="font-display mb-3 text-base font-semibold text-[#231f1b]"
                >
                  Linked Review Signals ({detail.improvement_candidates.length})
                </h2>
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {detail.improvement_candidates.map((c) => (
                    <li
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#f0e9dc] bg-[#faf7f0] px-3 py-2 text-sm"
                    >
                      <span className="text-[#3b342d]">
                        <span className="font-mono text-xs text-[#645b51]">
                          #{c.id}
                        </span>{" "}
                        · {c.queue} / {c.improvement_type}{" "}
                        <span className="text-xs text-[#645b51]">
                          (risk: {c.risk})
                        </span>
                      </span>
                      <span className="inline-flex items-center rounded-full border border-[#d7cbb8] bg-[#f3ede2] px-2.5 py-0.5 text-xs font-semibold text-[#3b342d]">
                        {c.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section aria-labelledby="transcript-section-title">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="transcript-section-title"
                  className="font-display m-0 text-lg font-semibold text-[#231f1b]"
                >
                  Transcript
                </h2>
                {detail.transcript ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-[#d7cbb8] bg-white px-3.5 py-1.5 text-sm font-medium text-[#231f1b] transition hover:border-[#b7a58d] hover:bg-[#f6f1e7] active:scale-[0.98]"
                      onClick={() => setShowRaw((prev) => !prev)}
                    >
                      {showRaw ? "Conversation View" : "Raw Text"}
                    </button>
                    <button
                      type="button"
                      className={`inline-flex min-h-9 cursor-pointer items-center rounded-lg border px-3.5 py-1.5 text-sm font-medium transition active:scale-[0.98] ${
                        copied
                          ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                          : "border-[#8a3314] bg-[#8a3314] text-white hover:bg-[#71270d]"
                      }`}
                      onClick={handleCopy}
                    >
                      {copied ? "Copied" : "Copy Transcript"}
                    </button>
                  </div>
                ) : null}
              </div>

              {!detail.transcript ? (
                <div className="rounded-xl border border-dashed border-[#d7cbb8] bg-[#faf7f0] p-6 text-center text-sm text-[#645b51]">
                  No transcript was recorded for this call.
                </div>
              ) : showRaw ? (
                <pre
                  className="m-0 overflow-x-auto rounded-xl border border-[#3b342d] bg-[#231f1b] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#f7f3ec]"
                  lang="te"
                >
                  {detail.transcript}
                </pre>
              ) : (
                <ol className="m-0 flex list-none flex-col gap-3 rounded-xl border border-[#e4dccf] bg-[#f8f4ec] p-4">
                  {detail.turns.map((turn) => {
                    const isCaller = turn.speaker === "caller";
                    return (
                      <li
                        key={turn.index}
                        className={`max-w-[88%] rounded-2xl border px-4 py-3 shadow-2xs ${
                          isCaller
                            ? "self-start border-[#dec59b] bg-[#fdf7ec]"
                            : "self-end border-[#e4dccf] bg-white"
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-4 text-[11px] font-semibold uppercase tracking-wider text-[#645b51]">
                          <span className={isCaller ? "text-[#8a3314]" : "text-[#4e463e]"}>
                            {isCaller ? "Devotee / Caller" : "Voice Agent"}
                          </span>
                          <span className="font-mono tabular-nums">
                            Turn {turn.index}
                          </span>
                        </div>
                        <p
                          className="m-0 text-[15px] leading-relaxed whitespace-pre-wrap text-[#231f1b]"
                          lang="te"
                        >
                          {turn.text}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </>
        ) : null}
      </div>
    </dialog>
  );
}
