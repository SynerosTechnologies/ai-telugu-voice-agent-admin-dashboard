import { useState, type FormEvent } from "react";
import { api } from "../api/client";
import type { AuthUser } from "../types/api";
import { TempleEmblem } from "./TempleEmblem";

interface LoginPageProps {
  onSuccess: (user: AuthUser) => void;
}

export function LoginPage({ onSuccess }: LoginPageProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await api.auth.login(username.trim(), password);
      onSuccess(user);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Sign-in failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#f7f2e8]">
      <div className="sacred-topbar h-1 w-full" aria-hidden="true" />

      <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <main className="login-split-surface relative grid w-full max-w-[760px] overflow-hidden rounded-2xl border border-[#e6d7ba] bg-gradient-to-r from-[#f2ecde] via-[#faf6ec] to-white shadow-lg md:grid-cols-12">
          {/* Wide Gaussian-blurred tulsi-to-ivory backdrop on desktop */}
          <div
            className="pointer-events-none absolute inset-0 hidden md:block"
            aria-hidden="true"
          >
            <div className="absolute -inset-y-24 -left-16 w-[52%] bg-gradient-to-b from-[#1c372c] via-[#152b22] to-[#0f2019] [filter:blur(92px)]" />
            <div className="absolute -inset-y-24 -left-16 w-[68%] bg-[#1d3a2f]/20 [filter:blur(110px)]" />
          </div>

          {/* Sacred Heritage Sanctuary Panel */}
          <aside className="temple-sidebar relative z-10 flex flex-col items-center justify-center gap-4 px-6 py-9 text-center text-[#f7f2e9] md:col-span-5 md:px-6 md:py-10">
            <TempleEmblem
              variant="gold"
              className="h-24 w-24 shrink-0 sm:h-28 sm:w-28"
            />

            <div className="max-w-[230px] space-y-2.5">
              <p
                lang="te"
                className="font-display m-0 text-xl leading-snug font-medium text-[#f5d7a8]"
              >
                నమస్కారం · ఆలయ సేవా సహాయక వేదిక
              </p>
              <div
                className="mx-auto h-px w-20 bg-gradient-to-r from-transparent via-[#e9c47b]/40 to-transparent"
                aria-hidden="true"
              />
              <p className="font-display m-0 text-xs tracking-wide text-[#e7cf9f]/90">
                Telugu Voice Agent Dashboard
              </p>
            </div>
          </aside>

          {/* Sign-In Form */}
          <div className="relative z-10 flex flex-col justify-center bg-white p-6 sm:p-8 md:col-span-7 md:bg-transparent md:pr-8 md:pl-16">
            <div className="mb-7">
              {/* <span className="inline-flex items-center rounded-full border border-[#dec59b] bg-[#fdf5e6] px-2.5 py-0.5 text-xs font-semibold text-[#7c2d12]">
                Authorized Personnel
              </span> */}
              <h1 className="font-display mt-3 mb-1.5 text-3xl font-semibold tracking-tight text-[#231f1b]">
                Sign in to Dashboard
              </h1>
              {/* <p className="m-0 text-sm text-[#4f463d]">
                Enter your assigned dashboard credentials to continue.
              </p> */}
            </div>

            {error ? (
              <div
                className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
                role="alert"
              >
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-username"
                  className="text-sm font-medium text-[#3b342d]"
                >
                  Username
                </label>
                <input
                  id="login-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="min-h-11 rounded-xl border border-[#d9c8ad] bg-[#fcfaf6] px-3.5 py-2 text-base text-[#231f1b] transition-colors focus:border-[#8a3314] focus:bg-white focus:outline-none"
                  placeholder="superadmin or admin_ainavilli"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-password"
                  className="text-sm font-medium text-[#3b342d]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    enterKeyHint="done"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-[#d9c8ad] bg-[#fcfaf6] py-2 pr-11 pl-3.5 text-base text-[#231f1b] transition-colors focus:border-[#8a3314] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    title={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    aria-controls="login-password"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute inset-y-0 right-1.5 my-auto inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#6e5a47] transition-colors hover:bg-[#f3ead8] hover:text-[#7b2019]"
                  >
                    {showPassword ? (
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

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-[#7b2019] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-[#621711] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Signing in…" : "Sign In"}
              </button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
