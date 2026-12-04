import { useEffect, useMemo, useState } from "react";
import { api } from "../api/client";
import type { TempleDetailResponse, TempleItem } from "../types/api";
import { formatIstDateTime, formatRupeesFromPaise } from "../utils/format";
import { LoadingPill, LoadingState } from "./LoadingState";
import { PageHero } from "./PageHero";

interface TemplesPageProps {
  refreshTick: number;
}

type SevaFilter = "all" | "paid" | "free";

export function TemplesPage({ refreshTick }: TemplesPageProps) {
  const [includeInactive, setIncludeInactive] = useState(true);
  const [temples, setTemples] = useState<TempleItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<TempleDetailResponse | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sevaSearch, setSevaSearch] = useState("");
  const [sevaFilter, setSevaFilter] = useState<SevaFilter>("all");

  useEffect(() => {
    const controller = new AbortController();
    setLoadingList(true);
    setError(null);
    api
      .listTemples(includeInactive, controller.signal)
      .then((res) => {
        setTemples(res.items);
        if (res.items.length > 0) {
          setSelectedId((prev) =>
            prev && res.items.some((t) => t.id === prev) ? prev : res.items[0].id
          );
        } else {
          setSelectedId(null);
          setDetail(null);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load temples");
      })
      .finally(() => setLoadingList(false));
    return () => controller.abort();
  }, [includeInactive, refreshTick]);

  useEffect(() => {
    if (selectedId === null) {
      setDetail(null);
      return;
    }
    const controller = new AbortController();
    setLoadingDetail(true);
    api
      .getTemple(selectedId, includeInactive, controller.signal)
      .then((res) => setDetail(res))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(
          err instanceof Error ? err.message : "Failed to load temple poojas"
        );
      })
      .finally(() => setLoadingDetail(false));
    return () => controller.abort();
  }, [selectedId, includeInactive, refreshTick]);

  const filteredPoojas = useMemo(() => {
    if (!detail) return [];
    const q = sevaSearch.trim().toLowerCase();
    return detail.poojas.filter((p) => {
      if (sevaFilter === "paid" && p.price_paise <= 0) return false;
      if (sevaFilter === "free" && p.price_paise > 0) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.name_te ?? "").toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.description_te ?? "").toLowerCase().includes(q)
      );
    });
  }, [detail, sevaSearch, sevaFilter]);

  const selectedTemple =
    temples.find((t) => t.id === selectedId) ?? temples[0] ?? null;

  return (
    <section aria-labelledby="temples-heading">
      <PageHero
        headingId="temples-heading"
        title="Temples & Poojas Catalogue"
        subtitle=""
        actions={
          <>
            {temples.length > 1 ? (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="temple-picker"
                  className="text-xs font-semibold text-[#5a4e41]"
                >
                  Temple
                </label>
                <select
                  id="temple-picker"
                  className="min-h-10 cursor-pointer rounded-xl border border-[#d9c8ad] bg-white/95 px-3.5 py-1.5 text-sm font-medium text-[#231f1b] shadow-2xs transition focus:border-[#8a3314] focus:outline-none"
                  value={selectedId ?? ""}
                  onChange={(e) => setSelectedId(Number(e.target.value))}
                >
                  {temples.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <button
              type="button"
              className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-2xs transition active:scale-[0.98] sm:text-sm ${
                includeInactive
                  ? "border-[#d8c096] bg-white/95 text-[#7c2d12] hover:bg-[#fdf5e6]"
                  : "border-[#d9c8ad] bg-white/95 text-[#231f1b] hover:bg-[#f6f1e7]"
              }`}
              aria-pressed={includeInactive}
              onClick={() => setIncludeInactive((v) => !v)}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  includeInactive ? "bg-[#b45309]" : "bg-[#1b7a43]"
                }`}
                aria-hidden="true"
              />
              {includeInactive ? "All status shown" : "Active only"}
            </button>
          </>
        }
      />

      {error ? (
        <div
          className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      {loadingList && temples.length === 0 ? (
        <LoadingState
          variant="cards"
          label="Loading temples & poojas…"
          cardCount={3}
        />
      ) : temples.length === 0 ? (
        <div className="rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] p-12 text-center text-sm text-[#645b51]">
          No temples are currently available for your access scope.
        </div>
      ) : (
        <>
          {/* Multi-temple selector cards when >1 temple exists */}
          {temples.length > 1 ? (
            <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {temples.map((t) => {
                const isSelected = t.id === selectedId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`group flex cursor-pointer flex-col gap-2 rounded-2xl border p-5 text-left transition ${
                      isSelected
                        ? "border-[#8a3314] bg-[#fdf7ec] shadow-sm ring-1 ring-[#8a3314]/20"
                        : "border-[#e6dcc9] bg-[#fcfaf6] shadow-2xs hover:border-[#d5c4a7] hover:bg-white"
                    }`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedId(t.id)}
                  >
                    <div className="flex w-full items-start justify-between gap-2">
                      <strong className="font-display text-lg font-semibold leading-snug text-[#231f1b]">
                        {t.name}
                      </strong>
                      <span
                        className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          t.active
                            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                            : "border-[#e4dccf] bg-[#f3ede2] text-[#645b51]"
                        }`}
                      >
                        {t.active ? "Active" : "Inactive"}
                      </span>
                    </div>

                    {t.name_te ? (
                      <div
                        lang="te"
                        className="text-sm font-medium text-[#8a3314]"
                      >
                        {t.name_te}
                      </div>
                    ) : null}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#efe8da] pt-2.5 text-xs text-[#645b51]">
                      <span>
                        {t.district ? `${t.district}, ` : ""}
                        {t.state}
                      </span>
                      <span className="font-semibold text-[#3b342d] tabular-nums">
                        {t.active_poojas}/{t.total_poojas} sevas
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Selected Temple Summary Card */}
          {detail ? (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] p-5 shadow-2xs">
              <div className="flex items-start gap-4 min-w-0">
                <span
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fdf1d6] text-[#9a4d09]"
                  aria-hidden="true"
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    className="h-5 w-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M10 2.5v2M7 6.5h6l1 2.5H6l1-2.5Zm-2 2.5h10l1.2 3H3.8l1.2-3Zm-.5 3v5.5m11-5.5v5.5M2.5 17.5h15M8.5 17.5V14a1.5 1.5 0 0 1 3 0v3.5"
                    />
                  </svg>
                </span>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display m-0 text-xl font-semibold text-[#231f1b]">
                      {detail.name}
                    </h2>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        detail.active
                          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                          : "border-[#e4dccf] bg-[#f3ede2] text-[#645b51]"
                      }`}
                    >
                      {detail.active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  {detail.name_te ? (
                    <p
                      lang="te"
                      className="mt-0.5 mb-0 text-sm font-medium text-[#8a3314]"
                    >
                      {detail.name_te}
                    </p>
                  ) : null}

                  <p className="mt-1.5 mb-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#645b51]">
                    <span>
                      {detail.district ? `${detail.district}, ` : ""}
                      {detail.state}
                    </span>
                    <span aria-hidden="true">&middot;</span>
                    <span className="font-mono text-[#4a4138]">
                      {detail.slug}
                    </span>
                    <span aria-hidden="true">&middot;</span>
                    <span>
                      Helpline:{" "}
                      <span className="font-mono text-[#3b342d]">
                        {detail.phone ?? "—"}
                      </span>
                    </span>
                    <span aria-hidden="true">&middot;</span>
                    <span className="tabular-nums">
                      Added: {formatIstDateTime(detail.created_at)}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-xl border border-[#e6d7ba] bg-[#fbf5e8] px-4 py-2 text-right">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6e5c45]">
                    Active Sevas
                  </span>
                  <span className="tabular-nums text-lg font-bold text-[#7b2019]">
                    {selectedTemple
                      ? `${selectedTemple.active_poojas} / ${selectedTemple.total_poojas}`
                      : detail.poojas.length}
                  </span>
                </div>
              </div>
            </div>
          ) : loadingDetail ? (
            <LoadingState
              variant="compact"
              label="Loading temple details & sevas…"
            />
          ) : null}

          {/* Poojas & Sevas Directory Card + Sticky Table */}
          {detail ? (
            <section
              aria-labelledby="poojas-table-heading"
              className="overflow-hidden rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebe2d1] bg-[#faf6ed] px-5 py-3.5">
                <div className="flex items-center gap-2.5">
                  <h2
                    id="poojas-table-heading"
                    className="font-display m-0 text-lg font-semibold text-[#231f1b]"
                  >
                    Poojas &amp; Sevas
                  </h2>
                  <span className="tabular-nums rounded-full border border-[#dec59b] bg-[#fdf5e6] px-2.5 py-0.5 text-xs font-semibold text-[#7c2d12]">
                    {filteredPoojas.length === detail.poojas.length
                      ? detail.poojas.length
                      : `${filteredPoojas.length} / ${detail.poojas.length}`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {loadingDetail ? (
                    <LoadingPill label="Updating sevas…" />
                  ) : null}
                  <div
                    role="group"
                    aria-label="Filter sevas by pricing"
                    className="inline-flex rounded-lg border border-[#e3d7c0] bg-[#efe7d6] p-0.5"
                  >
                    {(
                      [
                        { key: "all", label: "All" },
                        { key: "paid", label: "Paid" },
                        { key: "free", label: "Free" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={sevaFilter === opt.key}
                        onClick={() => setSevaFilter(opt.key)}
                        className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition ${
                          sevaFilter === opt.key
                            ? "bg-white font-semibold text-[#7b2019] shadow-2xs"
                            : "text-[#5a4e41] hover:text-[#231f1b]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <label htmlFor="seva-search" className="visually-hidden">
                      Search sevas
                    </label>
                    <input
                      id="seva-search"
                      type="search"
                      value={sevaSearch}
                      onChange={(e) => setSevaSearch(e.target.value)}
                      placeholder="Search sevas…"
                      className="min-h-9 w-48 rounded-lg border border-[#d7cbb8] bg-white px-3 py-1 text-xs text-[#231f1b] placeholder-[#8a7f73] transition focus:border-[#8a3314] focus:outline-none sm:w-56"
                    />
                  </div>
                </div>
              </div>

              {loadingDetail && detail.poojas.length === 0 ? (
                <LoadingState
                  variant="table"
                  label="Loading poojas & sevas…"
                />
              ) : (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="poojas-table-heading"
                className="table-container responsive-stack max-h-[min(600px,68vh)] max-w-full overflow-auto"
              >
                <table className="w-full border-separate border-spacing-0 text-left text-sm">
                  <thead className="sticky top-0 z-10">
                    <tr>
                      <th
                        scope="col"
                        className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                      >
                        Pooja / Seva
                      </th>
                      <th
                        scope="col"
                        className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                      >
                        Telugu Name
                      </th>
                      <th
                        scope="col"
                        className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                      >
                        Dakshina / Price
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
                        Description
                      </th>
                      <th
                        scope="col"
                        className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248] whitespace-nowrap"
                      >
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingDetail && detail.poojas.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-10 text-center text-[#645b51]"
                        >
                          Loading poojas…
                        </td>
                      </tr>
                    ) : filteredPoojas.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-10 text-center text-[#645b51]"
                        >
                          {detail.poojas.length === 0
                            ? "No poojas configured for this temple."
                            : "No sevas match your search filter."}
                        </td>
                      </tr>
                    ) : (
                      filteredPoojas.map((p) => (
                        <tr key={p.id} className="group">
                          <th
                            scope="row"
                            className="border-b border-[#efe8da] bg-[#fcfaf6] px-4 py-3 text-left font-semibold text-[#231f1b] group-hover:bg-[#fdf7ec]"
                          >
                            {p.name}
                          </th>
                          <td
                            data-label="Telugu Name"
                            lang="te"
                            className="border-b border-[#efe8da] px-4 py-3 font-medium text-[#8a3314] group-hover:bg-[#fdf7ec]"
                          >
                            {p.name_te ?? "—"}
                          </td>
                          <td
                            data-label="Dakshina / Price"
                            className="border-b border-[#efe8da] px-4 py-3 whitespace-nowrap tabular-nums group-hover:bg-[#fdf7ec]"
                          >
                            {p.price_paise === 0 ? (
                              <span className="inline-flex items-center rounded-full border border-[#e3d7c0] bg-[#f6f1e7] px-2.5 py-0.5 text-xs font-medium text-[#5a4e41]">
                                Free
                              </span>
                            ) : (
                              <span className="font-semibold text-[#231f1b]">
                                {formatRupeesFromPaise(p.price_paise)}
                              </span>
                            )}
                          </td>
                          <td
                            data-label="Duration"
                            className="border-b border-[#efe8da] px-4 py-3 text-[#4e463e] whitespace-nowrap tabular-nums group-hover:bg-[#fdf7ec]"
                          >
                            <span className="inline-flex items-center rounded-md border border-[#ebe2d1] bg-[#f8f4ec] px-2 py-0.5 text-xs font-medium text-[#4e463e]">
                              {p.duration_minutes} min
                            </span>
                          </td>
                          <td
                            data-label="Description"
                            className="border-b border-[#efe8da] px-4 py-3 text-[#3b342d] group-hover:bg-[#fdf7ec]"
                          >
                            <div>{p.description}</div>
                            {p.description_te ? (
                              <div
                                className="mt-0.5 text-xs text-[#645b51]"
                                lang="te"
                              >
                                {p.description_te}
                              </div>
                            ) : null}
                          </td>
                          <td
                            data-label="Status"
                            className="border-b border-[#efe8da] px-4 py-3 group-hover:bg-[#fdf7ec]"
                          >
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                p.active
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                                  : "border-[#e4dccf] bg-[#f3ede2] text-[#645b51]"
                              }`}
                            >
                              {p.active ? "Active" : "Inactive"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              )}
            </section>
          ) : null}
        </>
      )}
    </section>
  );
}
