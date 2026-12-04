import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { api } from "../api/client";
import type { DashboardUserItem, Role, TempleItem } from "../types/api";
import { formatIstDateTime } from "../utils/format";
import { LoadingPill, LoadingState } from "./LoadingState";
import { PageHero } from "./PageHero";

interface UsersPageProps {
  currentUserId: number;
  refreshTick: number;
}

export function UsersPage({ currentUserId, refreshTick }: UsersPageProps) {
  const [users, setUsers] = useState<DashboardUserItem[]>([]);
  const [temples, setTemples] = useState<TempleItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create modal & form state
  const [createOpen, setCreateOpen] = useState(false);
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const createTitleId = useId();
  const [createError, setCreateError] = useState<string | null>(null);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("temple_admin");
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const dlg = createDialogRef.current;
    if (!dlg) return;
    if (createOpen) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [createOpen]);

  // Inline password reset state
  const [resetUserId, setResetUserId] = useState<number | null>(null);
  const [resetPassword, setResetPassword] = useState("");

  const loadData = (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    Promise.all([api.users.list(signal), api.listTemples(true, signal)])
      .then(([uList, tRes]) => {
        setUsers(uList);
        setTemples(tRes.items);
        if (selectedSlugs.length === 0 && tRes.items.length > 0) {
          const active = tRes.items.find((t) => t.active) ?? tRes.items[0];
          setSelectedSlugs([active.slug]);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load users");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, [refreshTick]);

  const toggleSlug = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreateError(null);
    setNotice(null);
    if (role === "temple_admin" && selectedSlugs.length === 0) {
      setCreateError("Select at least one temple for a Temple Admin.");
      return;
    }
    setCreating(true);
    try {
      const created = await api.users.create({
        username: username.trim().toLowerCase(),
        display_name: displayName.trim() || username.trim(),
        password,
        role,
        temple_slugs: role === "temple_admin" ? selectedSlugs : [],
      });
      setUsers((prev) => [...prev, created]);
      setUsername("");
      setDisplayName("");
      setPassword("");
      setShowCreatePassword(false);
      setCreateOpen(false);
      setNotice(`Created ${created.role} account "${created.username}".`);
    } catch (err: unknown) {
      setCreateError(
        err instanceof Error ? err.message : "Failed to create user"
      );
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (u: DashboardUserItem) => {
    setError(null);
    setNotice(null);
    try {
      const updated = await api.users.update(u.id, { active: !u.active });
      setUsers((prev) => prev.map((x) => (x.id === u.id ? updated : x)));
      setNotice(
        `${updated.username} is now ${updated.active ? "active" : "disabled"}.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update user");
    }
  };

  const handleResetPassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (resetUserId === null) return;
    setError(null);
    setNotice(null);
    try {
      const updated = await api.users.update(resetUserId, {
        password: resetPassword,
      });
      setResetUserId(null);
      setResetPassword("");
      setNotice(`Password updated for "${updated.username}".`);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to update password"
      );
    }
  };

  return (
    <section aria-labelledby="users-heading">
      <PageHero
        headingId="users-heading"
        title="Dashboard Users & Permissions"
        subtitle="Manage dashboard user accounts, role privileges, and temple access scopes."
        actions={
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              setCreateError(null);
              setCreateOpen(true);
            }}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#7b2019] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#621711] active:scale-[0.98] sm:text-sm"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path strokeLinecap="round" d="M10 4v12M4 10h12" />
            </svg>
            Create User
          </button>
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

      {notice ? (
        <div
          className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          role="status"
        >
          {notice}
        </div>
      ) : null}

      {/* Create Dashboard User Modal */}
      <dialog
        ref={createDialogRef}
        className="detail-dialog m-auto max-h-[calc(100dvh-2.5rem)] w-full max-w-[min(640px,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-[#d7cbb8] bg-[#fcfaf6] p-0 text-[#231f1b] shadow-2xl"
        aria-labelledby={createTitleId}
        onClose={() => setCreateOpen(false)}
        {...({ closedby: "any" } as Record<string, string>)}
      >
        <div className="sacred-topbar sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#e4dccf] bg-[#f6f1e7]/95 px-6 py-4 backdrop-blur-sm">
          <div>
            <h1
              id={createTitleId}
              className="font-display m-0 text-2xl font-semibold tracking-tight text-[#231f1b]"
            >
              Create Dashboard User
            </h1>
            <p className="mt-0.5 mb-0 text-xs text-[#645b51]">
              Assign role privileges and temple access scopes.
            </p>
          </div>
          <button
            type="button"
            className="inline-flex min-h-9 shrink-0 cursor-pointer items-center rounded-lg border border-[#d7cbb8] bg-white px-3.5 py-1.5 text-sm font-medium text-[#231f1b] shadow-2xs transition hover:border-[#b7a58d] hover:bg-[#f6f1e7] active:scale-[0.98]"
            onClick={() => createDialogRef.current?.close()}
          >
            Close
          </button>
        </div>

        <form onSubmit={handleCreate} className="flex flex-col gap-5 p-6">
          {createError ? (
            <div
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
              role="alert"
            >
              {createError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="new-username"
                className="text-xs font-semibold uppercase tracking-wider text-[#5b5248]"
              >
                Username
              </label>
              <input
                id="new-username"
                name="username"
                type="text"
                required
                minLength={3}
                pattern="[a-zA-Z0-9._-]+"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. admin_ainavilli"
                className="min-h-10 rounded-xl border border-[#d9c8ad] bg-white px-3.5 py-2 text-sm text-[#231f1b] transition focus:border-[#8a3314] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="new-display-name"
                className="text-xs font-semibold uppercase tracking-wider text-[#5b5248]"
              >
                Display Name
              </label>
              <input
                id="new-display-name"
                name="display_name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Ainavilli Temple Admin"
                className="min-h-10 rounded-xl border border-[#d9c8ad] bg-white px-3.5 py-2 text-sm text-[#231f1b] transition focus:border-[#8a3314] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label
                htmlFor="new-password"
                className="text-xs font-semibold uppercase tracking-wider text-[#5b5248]"
              >
                Password (min 8 chars)
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  name="password"
                  type={showCreatePassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-10 w-full rounded-xl border border-[#d9c8ad] bg-white py-2 pr-11 pl-3.5 text-sm text-[#231f1b] transition focus:border-[#8a3314] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={
                    showCreatePassword ? "Hide password" : "Show password"
                  }
                  title={
                    showCreatePassword ? "Hide password" : "Show password"
                  }
                  aria-pressed={showCreatePassword}
                  aria-controls="new-password"
                  onClick={() => setShowCreatePassword((s) => !s)}
                  className="absolute inset-y-0 right-1.5 my-auto inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#6e5a47] transition-colors hover:bg-[#f3ead8] hover:text-[#7b2019]"
                >
                  {showCreatePassword ? (
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      className="h-4.5 w-4.5"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.5 10s2.8-5 7.5-5 7.5 5 7.5 5-2.8 5-7.5 5-7.5-5-7.5-5Z"
                      />
                      <circle cx="10" cy="10" r="2.2" />
                      <path strokeLinecap="round" d="M3.5 3.5l13 13" />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      className="h-4.5 w-4.5"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.5 10s2.8-5 7.5-5 7.5 5 7.5 5-2.8 5-7.5 5-7.5-5-7.5-5Z"
                      />
                      <circle cx="10" cy="10" r="2.2" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <fieldset className="rounded-xl border border-[#e4dccf] bg-[#f8f4ec]/60 p-3.5">
              <legend className="px-1.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248]">
                Role
              </legend>
              <div className="flex flex-wrap gap-4 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#231f1b]">
                  <input
                    type="radio"
                    name="role"
                    value="temple_admin"
                    checked={role === "temple_admin"}
                    onChange={() => setRole("temple_admin")}
                    className="accent-[#7b2019]"
                  />
                  Temple Admin (scoped)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#231f1b]">
                  <input
                    type="radio"
                    name="role"
                    value="super_admin"
                    checked={role === "super_admin"}
                    onChange={() => setRole("super_admin")}
                    className="accent-[#7b2019]"
                  />
                  Super Admin (all temples)
                </label>
              </div>
            </fieldset>

            {role === "temple_admin" ? (
              <fieldset className="rounded-xl border border-[#e4dccf] bg-[#f8f4ec]/60 p-3.5">
                <legend className="px-1.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248]">
                  Assigned Temples
                </legend>
                <div className="flex flex-wrap gap-3 pt-1">
                  {temples.length === 0 ? (
                    <span className="text-xs text-[#645b51]">
                      No temples loaded yet.
                    </span>
                  ) : (
                    temples.map((t) => (
                      <label
                        key={t.slug}
                        className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#231f1b]"
                      >
                        <input
                          type="checkbox"
                          checked={selectedSlugs.includes(t.slug)}
                          onChange={() => toggleSlug(t.slug)}
                          className="accent-[#7b2019]"
                        />
                        <span>
                          {t.name}{" "}
                          <span className="font-mono text-xs text-[#645b51]">
                            ({t.slug})
                          </span>
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </fieldset>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#e4dccf] pt-4">
            <button
              type="button"
              onClick={() => createDialogRef.current?.close()}
              className="inline-flex min-h-10 cursor-pointer items-center rounded-xl border border-[#d7cbb8] bg-white px-4 py-2 text-sm font-medium text-[#231f1b] transition hover:bg-[#f6f1e7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex min-h-10 cursor-pointer items-center rounded-xl bg-[#7b2019] px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#621711] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creating ? "Creating…" : "Create User"}
            </button>
          </div>
        </form>
      </dialog>

      {resetUserId !== null ? (
        <form
          onSubmit={handleResetPassword}
          className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-[#dec59b] bg-[#fdf5e6] p-4 shadow-2xs"
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reset-pw"
              className="text-xs font-semibold uppercase tracking-wider text-[#7c2d12]"
            >
              New password for user #{resetUserId} (min 8 chars)
            </label>
            <input
              id="reset-pw"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
              className="min-h-9 rounded-lg border border-[#d7cbb8] bg-white px-3 py-1.5 text-sm text-[#231f1b] focus:border-[#8a3314] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-9 cursor-pointer items-center rounded-lg bg-[#8a3314] px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-[#71270d] active:scale-[0.98]"
          >
            Save password
          </button>
          <button
            type="button"
            onClick={() => {
              setResetUserId(null);
              setResetPassword("");
            }}
            className="inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-[#d7cbb8] bg-white px-3.5 py-1.5 text-sm font-medium text-[#231f1b] transition hover:bg-[#f6f1e7]"
          >
            Cancel
          </button>
        </form>
      ) : null}

      <section
        aria-labelledby="users-table-heading"
        className="overflow-hidden rounded-2xl border border-[#e6dcc9] bg-[#fcfaf6] shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebe2d1] bg-[#faf6ed] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <h2
              id="users-table-heading"
              className="font-display m-0 text-lg font-semibold text-[#231f1b]"
            >
              Dashboard Accounts
            </h2>
            <span className="tabular-nums rounded-full border border-[#dec59b] bg-[#fdf5e6] px-2.5 py-0.5 text-xs font-semibold text-[#7c2d12]">
              {users.length}
            </span>
          </div>
          {loading ? <LoadingPill label="Refreshing accounts…" /> : null}
        </div>

        {loading && users.length === 0 ? (
          <LoadingState
            variant="table"
            label="Loading dashboard accounts…"
          />
        ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="users-table-heading"
          className="table-container responsive-stack max-h-[min(620px,72vh)] max-w-full overflow-auto"
        >
          <table className="w-full border-separate border-spacing-0 text-left text-sm">
            <thead className="sticky top-0 z-10">
              <tr>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248]"
                >
                  Username
                </th>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248]"
                >
                  Display Name
                </th>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248]"
                >
                  Role
                </th>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248]"
                >
                  Temple Scope
                </th>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248]"
                >
                  Status
                </th>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248]"
                >
                  Created
                </th>
                <th
                  scope="col"
                  className="border-b border-[#e4dccf] bg-[#f3ede2] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#5b5248]"
                >
                  Actions
                </th>
              </tr>
            </thead>
          <tbody>
            {loading && users.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-[#645b51]"
                >
                  Loading users…
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="group">
                  <th
                    scope="row"
                    className="border-b border-[#efe8da] bg-[#fcfaf6] px-4 py-3 font-mono text-xs font-semibold text-[#231f1b] group-hover:bg-[#fdf7ec]"
                  >
                    {u.username}
                  </th>
                  <td
                    data-label="Display Name"
                    className="border-b border-[#efe8da] px-4 py-3 text-[#231f1b] group-hover:bg-[#fdf7ec]"
                  >
                    {u.display_name}
                  </td>
                  <td
                    data-label="Role"
                    className="border-b border-[#efe8da] px-4 py-3 group-hover:bg-[#fdf7ec]"
                  >
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        u.role === "super_admin"
                          ? "border-[#dec59b] bg-[#fdf5e6] text-[#7c2d12]"
                          : "border-[#e4dccf] bg-[#f6f1e7] text-[#3b342d]"
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td
                    data-label="Temple Scope"
                    className="border-b border-[#efe8da] px-4 py-3 font-mono text-xs text-[#3b342d] group-hover:bg-[#fdf7ec]"
                  >
                    {u.role === "super_admin"
                      ? "All temples"
                      : u.temple_slugs.join(", ")}
                  </td>
                  <td
                    data-label="Status"
                    className="border-b border-[#efe8da] px-4 py-3 group-hover:bg-[#fdf7ec]"
                  >
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        u.active
                          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                          : "border-red-200 bg-red-50 text-red-900"
                      }`}
                    >
                      {u.active ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td
                    data-label="Created"
                    className="border-b border-[#efe8da] px-4 py-3 text-xs text-[#645b51] tabular-nums group-hover:bg-[#fdf7ec]"
                  >
                    {formatIstDateTime(u.created_at)}
                  </td>
                  <td
                    data-label="Actions"
                    className="border-b border-[#efe8da] px-4 py-3 group-hover:bg-[#fdf7ec]"
                  >
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setResetUserId(u.id);
                          setResetPassword("");
                        }}
                        className="inline-flex min-h-8 cursor-pointer items-center rounded-lg border border-[#d7cbb8] bg-white px-2.5 py-1 text-xs font-medium text-[#231f1b] transition hover:border-[#b7a58d] hover:bg-[#f6f1e7]"
                      >
                        Password
                      </button>
                      {u.id !== currentUserId ? (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          className="inline-flex min-h-8 cursor-pointer items-center rounded-lg border border-[#d7cbb8] bg-white px-2.5 py-1 text-xs font-medium text-[#231f1b] transition hover:border-[#b7a58d] hover:bg-[#f6f1e7]"
                        >
                          {u.active ? "Disable" : "Enable"}
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
            </tbody>
          </table>
        </div>
        )}
      </section>
    </section>
  );
}
