import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, CheckCheck, Shield, Loader2, Sun, Moon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

export default function AuthPage({ onAuthSuccess, initialMode }) {
  const { login, register } = useAuth();
  const { isLight, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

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
    <div className="min-h-[100dvh] washi-grid text-[var(--ink)] grid grid-cols-1 lg:grid-cols-2 transition-colors duration-200">
      {/* Left Stationery Folio */}
      <div className="hidden lg:flex flex-col justify-between p-12 border-r border-[var(--border)] bg-[var(--surface)]/80">
        <div className="flex items-center gap-2">
          <span className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink)]">
            LUMIO
          </span>
          <span className="w-2 h-2 rounded-[1px] bg-[var(--seal)]" />
        </div>

        <div className="space-y-8 max-w-lg">
          <div>
            <span className="hanko-seal bg-[var(--seal-tint)] inline-block px-2 py-0.5 rounded-sm text-[10px] font-semibold mb-4">
              BENTO STATIONERY WORKSPACE
            </span>
            <h1 className="font-display text-4xl xl:text-5xl font-medium tracking-tight leading-[1.12] text-[var(--ink)]">
              Real-time correspondence set on calm paper.
            </h1>
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 text-sm animate-msg-in">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--slate-accent)] mb-1">
                SESSION RESTORE • MONGODB ATLAS
              </p>
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                HttpOnly JWT authentication and socket room authorization keep direct and group threads synchronized across desktop and mobile.
              </p>
            </div>

            <div className="border border-[var(--divider)] border-l-[3px] border-l-[var(--seal)] bg-[var(--elevated)] rounded-r-lg rounded-l-sm p-4 text-sm animate-msg-in">
              <div className="flex items-center justify-between mb-1">
                <span className="hanko-seal bg-[var(--seal-tint)] px-1.5 py-0.5 rounded-sm text-[9px] font-semibold">
                  YOU
                </span>
                <CheckCheck className="w-3.5 h-3.5 text-[var(--seal)]" />
              </div>
              <p className="text-xs text-[var(--ink)] leading-relaxed">
                Optimistic note entry, Cloudinary file tickets, and instant keyboard navigation with ⌘K.
              </p>
            </div>
          </div>
        </div>

        <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
          WASHI CREAM &amp; SUMI-INK • STANDARD SECURE SESSION
        </p>
      </div>

      {/* Right Notebook Sign-In Sheet */}
      <div className="relative flex items-center justify-center p-5 sm:p-10">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isLight ? "Switch to Sumi-Ink Dark theme" : "Switch to Washi Cream Light theme"}
          className="absolute top-5 right-5 p-2 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--slate-accent)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer transition-colors"
        >
          {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        <div className="w-full max-w-md rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6 animate-msg-in">
          <div className="lg:hidden flex items-center gap-2">
            <span className="font-display text-[22px] font-semibold tracking-tight">LUMIO</span>
            <span className="w-2 h-2 rounded-[1px] bg-[var(--seal)]" />
          </div>

          <div>
            <h2 className="font-display text-2xl font-medium text-[var(--ink)]">
              {mode === "login" ? "Open your desk" : "Register a notebook"}
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              {mode === "login"
                ? "Sign in to resume private and group note threads."
                : "Create an account to message contacts and workspace groups."}
            </p>
          </div>

          <div className="flex items-center gap-6 border-b border-[var(--border)]">
            <button
              type="button"
              onClick={() => handleModeChange("login")}
              className={`pb-2 font-mono text-[11px] uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                mode === "login"
                  ? "border-[var(--seal)] text-[var(--ink)] font-semibold"
                  : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("register")}
              className={`pb-2 font-mono text-[11px] uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                mode === "register"
                  ? "border-[var(--seal)] text-[var(--ink)] font-semibold"
                  : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-md bg-[var(--seal-tint)] border border-[var(--seal)] text-xs text-[var(--ink)] flex items-start gap-2.5 animate-msg-in"
            >
              <span className="hanko-seal px-1 py-0.5 text-[9px] shrink-0">ERR</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your name"
                    className="w-full h-10 px-3 rounded-md bg-[var(--elevated)] border border-[var(--border)] focus:border-[var(--slate-accent)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] mb-1.5">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={30}
                    autoComplete="username"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="username"
                    className="w-full h-10 px-3 rounded-md bg-[var(--elevated)] border border-[var(--border)] focus:border-[var(--slate-accent)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none transition-colors"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full h-10 px-3 rounded-md bg-[var(--elevated)] border border-[var(--border)] focus:border-[var(--slate-accent)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full h-10 pl-3 pr-10 rounded-md bg-[var(--elevated)] border border-[var(--border)] focus:border-[var(--slate-accent)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 mt-2 rounded-md bg-[var(--seal)] hover:opacity-90 disabled:opacity-60 text-[var(--seal-ink)] font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {mode === "login" ? "Signing In…" : "Creating Account…"}
                </>
              ) : (
                <>
                  {mode === "login" ? "Sign In to Lumio" : "Create Account"}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-[var(--divider)] flex items-center gap-2 font-mono text-[10px] uppercase text-[var(--ink-muted)]">
            <Shield className="w-3.5 h-3.5 text-[var(--slate-accent)] shrink-0" />
            <span>JWT Protected • bcrypt Hashed Credentials</span>
          </div>
        </div>
      </div>
    </div>
  );
}
