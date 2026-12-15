import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const AUTH_NOTES = [
  {
    code: "01",
    title: "Session Persistence",
    detail: "Authenticated via HttpOnly JWT cookie with seamless session restore.",
  },
  {
    code: "02",
    title: "Verified Room Membership",
    detail: "Every channel read, write, and socket room join is authorized server-side.",
  },
  {
    code: "03",
    title: "Optimistic Type & File Ledger",
    detail: "Instant local composition paired with durable MongoDB & Cloudinary storage.",
  },
];

export default function AuthPage({ onAuthSuccess, initialMode }) {
  const { login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const isDark = theme === "dark";
  const resolvedInitialMode =
    initialMode || (searchParams.get("mode") === "register" ? "register" : "login");

  const [mode, setMode] = useState(resolvedInitialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
  });

  useEffect(() => {
    setMode(resolvedInitialMode);
    setError("");
  }, [resolvedInitialMode]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (mode === "login") {
        await login({
          email: form.email,
          password: form.password,
        });
      } else {
        await register({
          name: form.name,
          username: form.username,
          email: form.email,
          password: form.password,
        });
      }

      onAuthSuccess?.();
      const redirectTo = location.state?.from?.pathname || "/dashboard";
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || "Authentication failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--paper)] text-[var(--ink)] grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)]">
      {/* Left Broadsheet Specification */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-[var(--sheet)]">
        <div className="flex items-center gap-2">
          <span className="font-serif-ledger text-[22px] leading-none font-medium tracking-[-0.02em]">
            LUMIO
          </span>
          <svg viewBox="0 0 10 10" className="w-2.5 h-2.5" aria-hidden="true">
            <circle cx="5" cy="5" r="3.75" fill="var(--signal)" />
          </svg>
        </div>

        <div className="max-w-lg space-y-8">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--signal)] mb-3">
              LIGHT TABLE LEDGER
            </p>
            <h1 className="font-serif-ledger text-4xl xl:text-5xl font-normal tracking-[-0.02em] leading-[1.08] text-[var(--ink)]">
              Focused real-time messaging for calm desks.
            </h1>
          </div>

          <div className="divide-y divide-[var(--rule)] border-t border-b border-[var(--rule)]">
            {AUTH_NOTES.map((item) => (
              <div key={item.code} className="py-4 grid grid-cols-[44px_1fr] gap-3 items-baseline">
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--signal)]">
                  {item.code}
                </span>
                <div>
                  <p className="font-serif-ledger text-lg text-[var(--ink)]">{item.title}</p>
                  <p className="font-serif-ledger text-sm text-[var(--ink-2)] mt-0.5">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
          JWT SESSION · BCRYPT HASHED CREDENTIALS
        </p>
      </div>

      {/* Right Entry Sheet */}
      <div className="relative flex flex-col justify-center items-center p-5 sm:p-10 bg-[var(--paper)]">
        <div className="w-full max-w-md flex items-center justify-between mb-6">
          <div className="lg:hidden flex items-center gap-2">
            <span className="font-serif-ledger text-[22px] leading-none font-medium tracking-[-0.02em]">
              LUMIO
            </span>
            <svg viewBox="0 0 10 10" className="w-2.5 h-2.5" aria-hidden="true">
              <circle cx="5" cy="5" r="3.75" fill="var(--signal)" />
            </svg>
          </div>
          <span className="hidden lg:inline font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
            SIGN IN / REGISTER
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to Paper light theme" : "Switch to Darkroom dark theme"}
            className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink)] border-b border-[var(--rule-strong)] pb-0.5 cursor-pointer"
          >
            {isDark ? "DARKROOM" : "PAPER"}
          </button>
        </div>

        <div className="w-full max-w-md bg-[var(--sheet)] border border-[var(--rule-strong)] rounded-[2px] p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-serif-ledger text-[28px] leading-tight text-[var(--ink)]">
              {mode === "login" ? "Welcome back" : "Open an account"}
            </h2>
            <p className="font-serif-ledger text-[15px] text-[var(--ink-2)] mt-1">
              {mode === "login"
                ? "Sign in to continue to your live correspondence ledger."
                : "Register to start private threads and group rooms."}
            </p>
          </div>

          <div className="flex items-center gap-6 border-b border-[var(--rule)]">
            <button
              type="button"
              onClick={() => handleModeChange("login")}
              className={`pb-2 font-mono text-[11px] uppercase tracking-[0.08em] border-b-2 transition-colors cursor-pointer ${
                mode === "login"
                  ? "border-[var(--ink)] text-[var(--ink)] font-semibold"
                  : "border-transparent text-[var(--ink-2)] hover:text-[var(--ink)]"
              }`}
            >
              SIGN IN
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("register")}
              className={`pb-2 font-mono text-[11px] uppercase tracking-[0.08em] border-b-2 transition-colors cursor-pointer ${
                mode === "register"
                  ? "border-[var(--ink)] text-[var(--ink)] font-semibold"
                  : "border-transparent text-[var(--ink-2)] hover:text-[var(--ink)]"
              }`}
            >
              CREATE ACCOUNT
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 border border-[var(--signal)] rounded-[2px] bg-[var(--paper)] font-mono text-[11px] text-[var(--ink)] flex items-start gap-2"
            >
              <span className="text-[var(--signal)] font-semibold shrink-0">ERR</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] mb-1">
                    FULL NAME
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your full name"
                    className="w-full h-10 px-3 rounded-[2px] bg-[var(--paper)] border border-[var(--rule-strong)] focus:border-[var(--signal)] font-serif-ledger text-base text-[var(--ink)] placeholder:italic placeholder:text-[var(--ink-2)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] mb-1">
                    USERNAME
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={30}
                    autoComplete="username"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="handle"
                    className="w-full h-10 px-3 rounded-[2px] bg-[var(--paper)] border border-[var(--rule-strong)] focus:border-[var(--signal)] font-mono text-sm text-[var(--ink)] placeholder:text-[var(--ink-2)] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] mb-1">
                EMAIL ADDRESS
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full h-10 px-3 rounded-[2px] bg-[var(--paper)] border border-[var(--rule-strong)] focus:border-[var(--signal)] font-serif-ledger text-base text-[var(--ink)] placeholder:italic placeholder:text-[var(--ink-2)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] mb-1">
                PASSWORD
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 6 characters"
                  className="w-full h-10 pl-3 pr-16 rounded-[2px] bg-[var(--paper)] border border-[var(--rule-strong)] focus:border-[var(--signal)] font-serif-ledger text-base text-[var(--ink)] placeholder:italic placeholder:text-[var(--ink-2)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
                >
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 mt-2 rounded-[2px] bg-[var(--signal)] disabled:opacity-50 text-[var(--signal-ink)] font-mono text-[11px] font-medium uppercase tracking-[0.08em] cursor-pointer"
            >
              {submitting
                ? mode === "login"
                  ? "SIGNING IN…"
                  : "CREATING ACCOUNT…"
                : mode === "login"
                  ? "SIGN IN TO LUMIO →"
                  : "CREATE LUMIO ACCOUNT →"}
            </button>
          </form>

          <p className="pt-4 border-t border-[var(--rule)] font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
            JWT PROTECTED · BCRYPT HASHED CREDENTIALS
          </p>
        </div>
      </div>
    </div>
  );
}
