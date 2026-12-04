import { useCallback, useEffect, useState } from "react";
import { api, setUnauthorizedHandler } from "./api/client";
import { CallsPage } from "./components/CallsPage";
import { LoadingState } from "./components/LoadingState";
import { LoginPage } from "./components/LoginPage";
import { OverviewPage } from "./components/OverviewPage";
import { ProfileDialog } from "./components/ProfileDialog";
import { TempleEmblem } from "./components/TempleEmblem";
import { TemplesPage } from "./components/TemplesPage";
import { UsersPage } from "./components/UsersPage";
import type {
  AuthUser,
  OverviewResponse,
  TempleItem,
} from "./types/api";

type PageKey = "overview" | "calls" | "temples" | "users";

const PAGE_TITLES: Record<PageKey, string> = {
  overview: "Overview",
  calls: "Calls & Transcripts",
  temples: "Temples & Poojas",
  users: "Users & Access",
};

function NavIcon({ page }: { page: PageKey }) {
  if (page === "overview") {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="currentColor"
        className="h-4 w-4 shrink-0"
        aria-hidden="true"
      >
        <path d="M10.7 2.29a1 1 0 0 0-1.4 0l-7 7A1 1 0 0 0 3 11h1v5.5A1.5 1.5 0 0 0 5.5 18h3a.5.5 0 0 0 .5-.5V13a1 1 0 0 1 2 0v4.5a.5.5 0 0 0 .5.5h3a1.5 1.5 0 0 0 1.5-1.5V11h1a1 1 0 0 0 .7-1.71l-7-7Z" />
      </svg>
    );
  }
  if (page === "calls") {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className="h-4 w-4 shrink-0"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4.2 3.5h2.6l1.2 3.2-1.7 1.3a10.2 10.2 0 0 0 5.7 5.7l1.3-1.7 3.2 1.2v2.6a1.5 1.5 0 0 1-1.6 1.5A13.5 13.5 0 0 1 2.7 5.1 1.5 1.5 0 0 1 4.2 3.5Z"
        />
      </svg>
    );
  }
  if (page === "temples") {
    return (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="h-4 w-4 shrink-0"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M10 2.5v2M7 6.5h6l1 2.5H6l1-2.5Zm-2 2.5h10l1.2 3H3.8l1.2-3Zm-.5 3v5.5m11-5.5v5.5M2.5 17.5h15M8.5 17.5V14a1.5 1.5 0 0 1 3 0v3.5"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className="h-4 w-4 shrink-0"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7.5 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm6.5 1a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM2.5 16.5a5 5 0 0 1 10 0M13 16.5a3.7 3.7 0 0 1 4.5-3.4"
      />
    </svg>
  );
}

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [page, setPage] = useState<PageKey>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedTempleSlug, setSelectedTempleSlug] = useState<string>("");
  const [days, setDays] = useState<number | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [temples, setTemples] = useState<TempleItem[]>([]);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = user
      ? `${PAGE_TITLES[page]} | Telugu Voice Agent Dashboard`
      : "Sign In | Telugu Voice Agent Dashboard";
  }, [page, user]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setOverview(null);
      setTemples([]);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    api.auth
      .me(controller.signal)
      .then((u) => setUser(u))
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));
    return () => controller.abort();
  }, []);

  const canManageUsers = Boolean(user?.permissions.includes("users:manage"));

  const loadTopData = useCallback(() => {
    if (!user) return;
    const controller = new AbortController();
    setLoadingOverview(true);
    setError(null);
    const activeSlugFilter =
      user.role === "super_admin" ? selectedTempleSlug : "";
    Promise.all([
      api.overview(days, activeSlugFilter, controller.signal),
      api.listTemples(true, controller.signal).catch(() => null),
    ])
      .then(([ov, tRes]) => {
        setOverview(ov);
        if (tRes) setTemples(tRes.items);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(
          err instanceof Error
            ? err.message
            : "Cannot connect to dashboard backend API"
        );
      })
      .finally(() => setLoadingOverview(false));
    return () => controller.abort();
  }, [user, days, selectedTempleSlug, refreshTick]);

  useEffect(() => {
    return loadTopData();
  }, [loadTopData]);

  const handleSignOut = async () => {
    try {
      await api.auth.logout();
    } catch {
      // clear client state regardless
    }
    setUser(null);
    setOverview(null);
    setTemples([]);
    setSelectedTempleSlug("");
    setProfileOpen(false);
    setPage("overview");
  };

  const selectPage = (next: PageKey) => {
    setPage(next);
    setMobileNavOpen(false);
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-dvh flex-col bg-[#f7f2e8]">
        <div className="sacred-topbar h-1 w-full" aria-hidden="true" />
        <div className="flex flex-1 items-center justify-center px-4">
          <div className="w-full max-w-sm">
            <LoadingState
              label="Verifying session…"
              subtitle="Checking dashboard access"
            />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        onSuccess={(signedIn) => {
          setUser(signedIn);
          setPage("overview");
          setSelectedTempleSlug("");
        }}
      />
    );
  }

  const navItems: Array<{
    key: PageKey;
    label: string;
    badge?: number | null;
    badgeTone?: "neutral" | "crimson";
  }> = [
    { key: "overview", label: "Overview" },
    {
      key: "calls",
      label: "Calls & Transcripts",
      badge: overview ? overview.total_calls : null,
      badgeTone: "neutral",
    },
    {
      key: "temples",
      label: "Temples & Poojas",
      badge: overview ? overview.active_temples : null,
      badgeTone: "crimson",
    },
    ...(canManageUsers
      ? [{ key: "users" as const, label: "Users & Access" }]
      : []),
  ];

  const initials = (user.display_name || user.username)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const renderSidebarContent = () => (
    <>
      <div>
        <div className="flex flex-col items-center px-5 pt-4 pb-3.5 text-center border-b border-[#e9c47b]/15">
          <TempleEmblem variant="gold" className="h-13 w-13 mb-1.5" />
          <p className="font-display m-0 text-base leading-snug font-medium tracking-wide text-[#f9f0dc]">
            Telugu Voice Agent
            <span className="block text-sm text-[#e7cf9f]">Dashboard</span>
          </p>
        </div>

        <nav aria-label="Primary" className="px-3 pt-3">
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {navItems.map((item) => {
              const active = page === item.key;
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => selectPage(item.key)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm transition ${
                      active
                        ? "bg-[#284b3c] font-semibold text-white shadow-sm ring-1 ring-[#e9c47b]/35"
                        : "font-medium text-[#d7e5dc]/90 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <NavIcon page={item.key} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== null && item.badge !== undefined ? (
                      <span
                        className={`tabular-nums shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          item.badgeTone === "crimson"
                            ? "bg-[#b45309] text-white"
                            : "bg-white/15 text-[#f2f7f4]"
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="mt-auto px-3 pt-2.5 pb-3.5">
        <div
          className="mb-2.5 h-px w-full bg-gradient-to-r from-transparent via-[#e9c47b]/20 to-transparent"
          aria-hidden="true"
        />

        <div className="rounded-xl border border-[#e9c47b]/20 bg-[#12261e]/90 p-2">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              setMobileNavOpen(false);
              setProfileOpen(true);
            }}
            className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg p-1.5 text-left transition hover:bg-white/8"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e9c47b]/40 bg-[#e9c47b]/20 text-xs font-bold text-[#f9e5b8]"
                aria-hidden="true"
              >
                {initials || "U"}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-[#fcf5eb]">
                  {user.display_name}
                </span>
                <span className="block truncate text-[11px] text-[#dfc9ae]">
                  Profile &middot;{" "}
                  {user.role === "super_admin"
                    ? "Super Admin"
                    : user.temple_slugs.join(", ")}
                </span>
              </span>
            </span>
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-4 w-4 shrink-0 text-[#d9b984]"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M7.5 5 12.5 10l-5 5"
              />
            </svg>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="mt-2 flex min-h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#e9c47b]/25 bg-[#8a3314] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#71270d] active:scale-[0.98]"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              className="h-3.5 w-3.5"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8 4H5a1.5 1.5 0 0 0-1.5 1.5v9A1.5 1.5 0 0 0 5 16h3m4-3 3.5-3L12 7m3.5 3H7.5"
              />
            </svg>
            Sign out
          </button>
        </div>

        <p className="font-display m-0 mt-3 text-center text-[11px] italic tracking-wider text-[#d9b984]/70">
          Seva &bull; Bhakti &bull; Seva
        </p>
      </div>
    </>
  );

  return (
    <div className="flex min-h-dvh bg-[#f7f2e8] text-[#231f1b]">
      <a
        href="#main-content"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-md bg-[#231f1b] px-4 py-2 font-semibold text-[#fcfaf6] no-underline"
      >
        Skip to main content
      </a>

      {/* Desktop Left Sidebar */}
      <aside className="temple-sidebar sticky top-0 hidden h-dvh w-64 shrink-0 flex-col justify-between overflow-y-auto border-r border-[#0d1a14] shadow-lg lg:flex">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#1f130e]/60 backdrop-blur-[2px]"
            aria-hidden="true"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="temple-sidebar relative z-50 flex h-full w-64 max-w-[82vw] flex-col justify-between overflow-y-auto shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute top-3 right-3 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/20"
            >
              Close
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      ) : null}

      {/* Right Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#e7decb] bg-[#fcfaf5]/95 px-4 py-3 backdrop-blur-sm sm:px-7">
          <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation menu"
                aria-expanded={mobileNavOpen}
                onClick={() => setMobileNavOpen(true)}
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#d7cbb8] bg-white text-[#231f1b] hover:bg-[#f6f1e7] lg:hidden"
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" d="M3 5h14M3 10h14M3 15h14" />
                </svg>
              </button>

              <TempleEmblem className="hidden h-10 w-10 shrink-0 sm:block" />
              <div className="min-w-0">
                <p className="font-display m-0 truncate text-lg font-semibold tracking-tight text-[#231f1b] sm:text-xl">
                  Telugu Voice Agent Dashboard
                </p>
                {/* <p className="m-0 hidden truncate text-xs text-[#645b51] md:block">
                  Sacred seva assistant telemetry, Telugu transcripts &amp;
                  temple catalogue
                </p> */}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#d6ccbc] bg-white px-3 py-1.5 text-xs font-medium text-[#231f1b] transition hover:bg-[#f3ede2] active:scale-[0.98]"
                onClick={() => setRefreshTick((t) => t + 1)}
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16 10a6 6 0 1 1-1.76-4.24M16 4v3.5h-3.5"
                  />
                </svg>
                Refresh
              </button>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-[1360px] flex-1 px-4 pt-5 pb-10 sm:px-7"
        >
          {error ? (
            <div
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
              role="alert"
            >
              <strong>Backend connection error:</strong> {error}. Verify that
              PostgreSQL is reachable and configured in{" "}
              <code>ai-telugu-voice-agent-admin-dashboard-api/.env</code>.
            </div>
          ) : null}

          {page === "overview" ? (
            <OverviewPage
              data={overview}
              loading={loadingOverview}
              days={days}
              onDaysChange={setDays}
              isSuperAdmin={user.role === "super_admin"}
              temples={temples}
              selectedTempleSlug={selectedTempleSlug}
              onTempleSlugChange={setSelectedTempleSlug}
              onNavigateTemples={() => setPage("temples")}
            />
          ) : null}

          {page === "calls" ? (
            <CallsPage
              maskPii={true}
              templeSlug={
                user.role === "super_admin" ? selectedTempleSlug : ""
              }
              temples={temples}
              isSuperAdmin={user.role === "super_admin"}
              onTempleSlugChange={setSelectedTempleSlug}
              refreshTick={refreshTick}
            />
          ) : null}

          {page === "temples" ? (
            <TemplesPage refreshTick={refreshTick} />
          ) : null}

          {page === "users" && canManageUsers ? (
            <UsersPage currentUserId={user.id} refreshTick={refreshTick} />
          ) : null}
        </main>

        <footer className="mt-auto border-t border-[#ece2cf] bg-gradient-to-b from-[#f7f2e8] to-[#efe3cb]/65 px-6 py-4 text-center">
          <p className="font-display m-0 text-xs tracking-wider text-[#7e6a52]">
            || Om Namo Venkatesaya ||
          </p>
        </footer>
      </div>

      <ProfileDialog
        open={profileOpen}
        user={user}
        temples={temples}
        onClose={() => setProfileOpen(false)}
      />
    </div>
  );
}

export default App;
