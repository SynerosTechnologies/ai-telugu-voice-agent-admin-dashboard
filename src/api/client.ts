import type {
  AuthUser,
  CallLogDetailResponse,
  CallLogListResponse,
  DashboardUserItem,
  HealthStatus,
  OverviewResponse,
  Role,
  TempleDetailResponse,
  TempleListResponse,
} from "../types/api";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let onUnauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(fn: (() => void) | null): void {
  onUnauthorizedHandler = fn;
}

async function requestJson<T>(
  method: "GET" | "POST" | "PATCH",
  path: string,
  options?: {
    params?: Record<string, string | number | boolean | null | undefined>;
    body?: unknown;
    signal?: AbortSignal;
    suppressUnauthorizedCallback?: boolean;
  }
): Promise<T> {
  const url = new URL(path, window.location.origin);
  if (options?.params) {
    for (const [k, v] of Object.entries(options.params)) {
      if (v !== undefined && v !== null && v !== "") {
        url.searchParams.set(k, String(v));
      }
    }
  }
  const res = await fetch(url.pathname + url.search, {
    method,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(options?.body !== undefined
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options?.signal,
  });

  if (!res.ok) {
    if (
      res.status === 401 &&
      !options?.suppressUnauthorizedCallback &&
      onUnauthorizedHandler
    ) {
      onUnauthorizedHandler();
    }
    let message = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      if (typeof err?.detail === "string") message = err.detail;
      else if (typeof err?.error === "string") message = err.error;
    } catch {
      // ignore non-JSON error body
    }
    throw new ApiError(res.status, message);
  }
  return (await res.json()) as T;
}

export const api = {
  auth: {
    me: (signal?: AbortSignal) =>
      requestJson<AuthUser>("GET", "/api/auth/me", {
        signal,
        suppressUnauthorizedCallback: true,
      }),
    login: (username: string, password: string) =>
      requestJson<AuthUser>("POST", "/api/auth/login", {
        body: { username, password },
        suppressUnauthorizedCallback: true,
      }),
    logout: () =>
      requestJson<{ logged_out: boolean }>("POST", "/api/auth/logout", {
        suppressUnauthorizedCallback: true,
      }),
  },

  users: {
    list: (signal?: AbortSignal) =>
      requestJson<DashboardUserItem[]>("GET", "/api/users", { signal }),
    create: (payload: {
      username: string;
      display_name: string;
      password: string;
      role: Role;
      temple_slugs: string[];
    }) =>
      requestJson<DashboardUserItem>("POST", "/api/users", { body: payload }),
    update: (
      userId: number,
      payload: {
        display_name?: string;
        role?: Role;
        temple_slugs?: string[];
        active?: boolean;
        password?: string;
      }
    ) =>
      requestJson<DashboardUserItem>("PATCH", `/api/users/${userId}`, {
        body: payload,
      }),
  },

  health: (signal?: AbortSignal) =>
    requestJson<HealthStatus>("GET", "/api/health", { signal }),

  overview: (
    days?: number | null,
    templeSlug?: string,
    signal?: AbortSignal
  ) =>
    requestJson<OverviewResponse>("GET", "/api/overview", {
      params: { days, temple_slug: templeSlug },
      signal,
    }),

  listCalls: (
    params: {
      outcome?: string;
      channel?: string;
      consent?: string;
      has_transcript?: string;
      from_date?: string;
      to_date?: string;
      search?: string;
      temple_slug?: string;
      sort?: string;
      mask_pii?: boolean;
      limit?: number;
      offset?: number;
    },
    signal?: AbortSignal
  ) => requestJson<CallLogListResponse>("GET", "/api/calls", { params, signal }),

  getCall: (callId: string, maskPii: boolean, signal?: AbortSignal) =>
    requestJson<CallLogDetailResponse>(
      "GET",
      `/api/calls/${encodeURIComponent(callId)}`,
      { params: { mask_pii: maskPii }, signal }
    ),

  listTemples: (includeInactive = true, signal?: AbortSignal) =>
    requestJson<TempleListResponse>("GET", "/api/temples", {
      params: { include_inactive: includeInactive },
      signal,
    }),

  getTemple: (templeId: number, includeInactive = true, signal?: AbortSignal) =>
    requestJson<TempleDetailResponse>("GET", `/api/temples/${templeId}`, {
      params: { include_inactive: includeInactive },
      signal,
    }),
};
