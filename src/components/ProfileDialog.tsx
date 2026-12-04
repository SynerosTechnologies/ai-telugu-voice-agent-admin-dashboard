import { useEffect, useId, useRef } from "react";
import type { AuthUser, TempleItem } from "../types/api";

interface ProfileDialogProps {
  open: boolean;
  user: AuthUser;
  temples: TempleItem[];
  onClose: () => void;
}

const PERMISSION_LABELS: Record<string, { title: string; detail: string }> = {
  "overview:read": {
    title: "Overview Analytics",
    detail: "View telemetry summaries and daily call trends",
  },
  "calls:read": {
    title: "Call Logs",
    detail: "Browse devotee call history within assigned temple scope",
  },
  "transcripts:read": {
    title: "Telugu Transcripts",
    detail: "Inspect full bilingual call conversations",
  },
  "temples:read": {
    title: "Temples & Poojas",
    detail: "View temple directory and seva dakshina pricing",
  },
  "pii:unmask": {
    title: "Privacy Clearance",
    detail: "Authorized role for caller contact privacy controls",
  },
  "users:manage": {
    title: "Users & Access",
    detail: "Create accounts, reset passwords, and manage temple scopes",
  },
};

export function ProfileDialog({
  open,
  user,
  temples,
  onClose,
}: ProfileDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  const initials = (user.display_name || user.username)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const assignedTemples =
    user.role === "super_admin"
      ? []
      : user.temple_slugs.map((slug) => {
          const matched = temples.find((t) => t.slug === slug);
          return matched
            ? `${matched.name} (${slug})`
            : slug;
        });

  const visiblePermissions = user.permissions.filter(
    (perm) => perm !== "bookings:read" && perm !== "improvement:read"
  );

  return (
    <dialog
      ref={dialogRef}
      className="detail-dialog m-auto max-h-[calc(100dvh-2.5rem)] w-full max-w-[min(640px,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-[#d7cbb8] bg-[#fcfaf6] p-0 text-[#231f1b] shadow-2xl"
      aria-labelledby={titleId}
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="sacred-topbar sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#e4dccf] bg-[#f6f1e7]/95 px-6 py-4 backdrop-blur-sm">
        <div className="flex min-w-0 items-center gap-3.5">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#dec59b] bg-[#fdf5e6] text-sm font-bold text-[#7c2d12]"
            aria-hidden="true"
          >
            {initials || "U"}
          </span>
          <div className="min-w-0">
            <h1
              id={titleId}
              className="font-display m-0 truncate text-2xl font-semibold tracking-tight text-[#231f1b]"
            >
              {user.display_name}
            </h1>
            <p className="mt-0.5 mb-0 truncate font-mono text-xs text-[#645b51]">
              @{user.username}
            </p>
          </div>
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
        <dl className="m-0 grid grid-cols-1 gap-4 rounded-xl border border-[#e4dccf] bg-[#f6f1e7]/70 p-4 sm:grid-cols-2">
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#645b51]">
              Display Name
            </dt>
            <dd className="m-0 mt-1 text-sm font-semibold text-[#231f1b]">
              {user.display_name}
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#645b51]">
              Role
            </dt>
            <dd className="m-0 mt-1">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  user.role === "super_admin"
                    ? "border-[#dec59b] bg-[#fdf5e6] text-[#7c2d12]"
                    : "border-[#e4dccf] bg-white text-[#3b342d]"
                }`}
              >
                {user.role === "super_admin"
                  ? "Super Admin"
                  : "Temple Admin"}
              </span>
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#645b51]">
              Username
            </dt>
            <dd className="m-0 mt-1 font-mono text-xs font-medium text-[#231f1b]">
              @{user.username}
            </dd>
          </div>

          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#645b51]">
              Account ID
            </dt>
            <dd className="m-0 mt-1 font-mono text-xs font-medium text-[#231f1b] tabular-nums">
              #{user.id}
            </dd>
          </div>

          <div className="sm:col-span-2 border-t border-[#e4dccf] pt-3">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#645b51]">
              Temple Access Scope
            </dt>
            <dd className="m-0 mt-1.5 text-sm text-[#231f1b]">
              {user.role === "super_admin" ? (
                <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
                  All temples (global read access)
                </span>
              ) : assignedTemples.length > 0 ? (
                <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                  {assignedTemples.map((label) => (
                    <li
                      key={label}
                      className="rounded-lg border border-[#d7cbb8] bg-white px-2.5 py-1 text-xs font-medium text-[#231f1b]"
                    >
                      {label}
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-xs text-[#645b51]">
                  No temples assigned
                </span>
              )}
            </dd>
          </div>
        </dl>

        <section aria-labelledby="profile-perms-title">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2
              id="profile-perms-title"
              className="font-display m-0 text-lg font-semibold text-[#231f1b]"
            >
              Granted Permissions
            </h2>
            <span className="tabular-nums rounded-full border border-[#dec59b] bg-[#fdf5e6] px-2.5 py-0.5 text-xs font-semibold text-[#7c2d12]">
              {visiblePermissions.length} active
            </span>
          </div>

          <ul className="m-0 grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-2">
            {visiblePermissions.map((perm) => {
              const info = PERMISSION_LABELS[perm];
              return (
                <li
                  key={perm}
                  className="rounded-xl border border-[#e4dccf] bg-white px-3.5 py-2.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#231f1b]">
                      {info ? info.title : perm}
                    </span>
                    <span className="rounded border border-[#e4dccf] bg-[#f6f1e7] px-1.5 py-0.5 font-mono text-[10px] text-[#5c5146]">
                      {perm}
                    </span>
                  </div>
                  {info ? (
                    <p className="mt-1 mb-0 text-xs text-[#645b51]">
                      {info.detail}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </dialog>
  );
}
