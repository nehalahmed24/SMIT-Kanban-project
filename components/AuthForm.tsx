"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup" | "magic";

interface AuthFormProps {
  initialError?: string | null;
}

/** Supabase Auth sign-in, sign-up, and magic-link form for Meridian. */
export function AuthForm({ initialError = null }: AuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const normalizedEmail = email.trim();

      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (signInError) {
          setError(signInError.message);
          return;
        }
        router.push("/");
        router.refresh();
        return;
      }

      const emailRedirectTo = `${window.location.origin}/auth/callback`;

      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { emailRedirectTo },
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        if (data.session) {
          router.push("/");
          router.refresh();
          return;
        }
        setNotice(
          "Account created. Check your inbox and confirm your email address before signing in."
        );
        return;
      }

      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: { emailRedirectTo },
      });
      if (otpError) {
        setError(otpError.message);
        return;
      }
      setNotice("Magic link sent. Open the link in your email to sign in.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication request failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 shadow-[var(--shadow-overlay)]">
      <div className="flex items-center gap-3">
        <div
          aria-hidden="true"
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] shadow-xs"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect x="2" y="2.5" width="3" height="11" rx="1" fill="currentColor" />
            <rect x="6.5" y="2.5" width="3" height="7.5" rx="1" fill="currentColor" opacity="0.85" />
            <rect x="11" y="2.5" width="3" height="9.5" rx="1" fill="var(--accent-secondary)" />
          </svg>
        </div>
        <div>
          <h1 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
            Meridian
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Sign in with Supabase Auth to sync your board
          </p>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Authentication method"
        className="mt-6 grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-column)] p-1"
      >
        {(
          [
            ["signin", "Sign in"],
            ["signup", "Sign up"],
            ["magic", "Magic link"],
          ] as const
        ).map(([value, label]) => {
          const active = mode === value;
          return (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setMode(value);
                setError(null);
                setNotice(null);
              }}
              className={[
                "rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer",
                active
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              ].join(" ")}
            >
              {label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="auth-email"
            className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
          >
            Email
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>
        </div>

        {mode !== "magic" && (
          <div>
            <label
              htmlFor="auth-password"
              className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]"
            >
              Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                aria-hidden="true"
              />
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={
                  mode === "signin" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-tint)] px-3 py-2 text-xs text-[var(--danger)]"
          >
            {error}
          </p>
        )}

        {notice && (
          <p
            role="status"
            className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-tint)] px-3 py-2 text-xs text-[var(--accent-primary)]"
          >
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-primary-ink)] transition hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 cursor-pointer"
        >
          {mode === "magic" && <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>
            {loading
              ? "Please wait..."
              : mode === "signin"
              ? "Sign in"
              : mode === "signup"
              ? "Create account"
              : "Send magic link"}
          </span>
        </button>
      </form>
    </div>
  );
}
