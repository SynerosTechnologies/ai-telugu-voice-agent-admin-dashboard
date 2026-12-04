import { TempleEmblem } from "./TempleEmblem";

export function LoadingSpinner({
  className = "h-5 w-5",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`motion-safe:animate-spin ${className}`}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9.5"
        stroke="#e6d7ba"
        strokeWidth="2.5"
      />
      <path
        d="M12 2.5a9.5 9.5 0 0 1 9.5 9.5"
        stroke="#7b2019"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LoadingPill({ label = "Refreshing…" }: { label?: string }) {
  return (
    <span
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-1.5 rounded-full border border-[#dec59b] bg-[#fdf5e6] px-2.5 py-0.5 text-xs font-medium text-[#7c2d12]"
    >
      <LoadingSpinner className="h-3.5 w-3.5" />
      <span>{label}</span>
    </span>
  );
}

interface LoadingStateProps {
  label?: string;
  subtitle?: string;
  variant?: "panel" | "cards" | "table" | "compact";
  cardCount?: number;
}

export function LoadingState({
  label = "Loading…",
  subtitle,
  variant = "panel",
  cardCount = 6,
}: LoadingStateProps) {
  if (variant === "compact") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center justify-center gap-3 rounded-xl border border-[#e6dcc9] bg-[#fcfaf6] px-5 py-10 text-center"
      >
        <LoadingSpinner className="h-7 w-7" />
        <div>
          <p className="m-0 text-sm font-semibold text-[#231f1b]">{label}</p>
          {subtitle ? (
            <p className="mt-1 mb-0 text-xs text-[#645b51]">{subtitle}</p>
          ) : null}
        </div>
      </div>
    );
  }

  if (variant === "cards") {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] px-5 py-3.5 shadow-2xs">
          <LoadingSpinner className="h-5 w-5 shrink-0" />
          <p className="m-0 text-sm font-medium text-[#3b342d]">{label}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: cardCount }, (_, idx) => (
            <div
              key={idx}
              aria-hidden="true"
              className="rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] p-5 shadow-2xs"
            >
              <div className="mb-4 flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-[#efe7d6] motion-safe:animate-pulse" />
                <div className="h-4 w-28 rounded-md bg-[#efe7d6] motion-safe:animate-pulse" />
              </div>
              <div className="pl-12 space-y-2.5">
                <div className="h-7 w-24 rounded-md bg-[#e8dcc4] motion-safe:animate-pulse" />
                <div className="h-3 w-40 rounded-md bg-[#f2ead9] motion-safe:animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "table") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col gap-3 px-5 py-6"
      >
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#3b342d]">
          <LoadingSpinner className="h-4.5 w-4.5 shrink-0" />
          <span>{label}</span>
        </div>

        <div aria-hidden="true" className="space-y-2.5">
          {Array.from({ length: 5 }, (_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-4 rounded-xl border border-[#efe8da] bg-[#faf6ed]/70 px-4 py-3"
            >
              <div className="h-3.5 w-28 rounded bg-[#e8dcc4] motion-safe:animate-pulse" />
              <div className="h-3.5 w-44 rounded bg-[#efe7d6] motion-safe:animate-pulse" />
              <div className="hidden h-3.5 w-20 rounded bg-[#efe7d6] motion-safe:animate-pulse sm:block" />
              <div className="h-6 w-20 rounded-full bg-[#e8dcc4] motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] px-6 py-14 text-center shadow-2xs"
    >
      <div className="relative flex h-16 w-16 items-center justify-center">
        <LoadingSpinner className="h-16 w-16" />
        <TempleEmblem className="absolute h-8 w-8" />
      </div>
      <div>
        <p className="font-display m-0 text-lg font-semibold text-[#231f1b]">
          {label}
        </p>
        {subtitle ? (
          <p className="mt-1 mb-0 text-xs text-[#645b51]">{subtitle}</p>
        ) : null}
      </div>
    </div>
  );
}
