import type { ReactNode } from "react";
import { TempleEmblem } from "./TempleEmblem";

interface PageHeroProps {
  headingId: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHero({
  headingId,
  title,
  subtitle,
  actions,
}: PageHeroProps) {
  return (
    <div className="temple-hero-banner relative mb-6 overflow-hidden rounded-2xl border border-[#e6d7ba] px-5 py-5 shadow-2xs sm:px-7 sm:py-6">
      <div
        className="pointer-events-none absolute -top-3 right-[18%] bottom-0 hidden items-center opacity-[0.16] md:flex"
        aria-hidden="true"
      >
        <TempleEmblem className="h-36 w-36" />
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span
            className="mt-1 h-8 w-1 shrink-0 rounded-full bg-[#7b2019]"
            aria-hidden="true"
          />
          <div>
            <h1
              id={headingId}
              className="font-display m-0 text-2xl font-semibold tracking-tight text-[#231f1b] sm:text-3xl"
              tabIndex={-1}
            >
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-1 mb-0 text-sm text-[#5f5549]">{subtitle}</p>
            ) : null}
          </div>
        </div>

        {actions ? (
          <div className="flex flex-wrap items-end gap-3">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}
