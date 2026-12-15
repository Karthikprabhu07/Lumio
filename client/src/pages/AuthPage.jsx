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
    <div className="min-h-[100dvh] bg-[var(--bg-canvas)] bg-bento-ambient text-[var(--text-primary)] grid grid-cols-1 lg:grid-cols-2 transition-colors duration-200">
      {/* Left Spatial Obsidian Showcase */}
      <div className="hidden lg:flex flex-col justify-between p-12 border-r border-[var(--border-specular)]">
        <div className="flex items-center gap-2.5">
          <span className="w-3 h-3 rounded-full border-2 border-[var(--accent-gold)] shadow-[0_0_12px_var(--accent-gold)]" />
          <span className="font-display text-2xl tracking-tight">LUMIO</span>
        </div>

        <div className="space-y-8 max-w-lg">
          <h1 className="font-display text-5xl font-normal tracking-tight leading-[1.06]">
            Focused messaging, rendered on frosted obsidian.
          </h1>

          <div className="space-y-3">
            <div className="rounded-xl border border-[var(--border-specular)] bg-[var(--bg-elevated)]/55 p-4 text-sm animate-msg-in">
              <p className="font-mono text-[10px] uppercase text-[var(--accent-gold)] mb-1">
                CHRONOLOGICAL FLOW • VERIFIED SESSION
              </p>
              <p className="text-[var(--text-secondary)]">
                JWT handshake authentication, encrypted HttpOnly cookies, and instant Socket.IO rooms persisted directly to MongoDB Atlas.
              </p>
            </div>

            <div className="border-l-[3px] border-l-[var(--accent-gold)] pl-4 pr-4 py-3 bg-[var(--accent-gold-tint)] border border-[var(--border-gold-soft)]/45 rounded-r-xl rounded-l-sm text-sm animate-msg-in">
              <div className="flex items-center gap-2 mb-1">
                <span className="px-1.5 py-0.5 rounded bg-[var(--accent-gold-badge)] text-[var(--accent-gold)] font-mono text-[9px] font-semibold">
                  YOU
                </span>
                <CheckCheck className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
              </div>
              <p className="text-[var(--text-primary)]">
                Zero-latency typing, media attachments, and contact dossiers synced seamlessly across devices.
              </p>
            </div>
          </div>
        </div>

        <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-secondary)]">
          SPATIAL OBSIDIAN &amp; CHAMPAGNE GOLD • STANDARD SECURE MESSAGING
        </p>
      </div>

      {/* Right Frosted Auth Card */}
      <div className="relative flex items-center justify-center p-5 sm:p-10">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isLight ? "Switch to Spatial Obsidian Dark" : "Switch to Alabaster Warm Light"}
          className="absolute top-5 right-5 p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)] cursor-pointer transition"
        >
          {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        <div className="w-full max-w-md glass-panel glass-border-top p-6 sm:p-8 space-y-6 animate-msg-in">
          <div className="lg:hidden flex items-center gap-2.5">
            <span className="w-3 h-3 rounded-full border-2 border-[var(--accent-gold)] shadow-[0_0_10px_var(--accent-gold)]" />
            <span className="font-display text-2xl tracking-tight">LUMIO</span>
          </div>

          <div>
            <h2 className="font-display text-3xl text-[var(--text-primary)] tracking-tight">
              {mode === "login" ? "Welcome back" : "Create your workspace"}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {mode === "login"
                ? "Sign in to open your real-time conversation flows."
                : "Register an account to start direct flows and group channels."}
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)]">
            <button
              type="button"
              onClick={() => handleModeChange("login")}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                mode === "login"
                  ? "bg-[var(--accent-gold-tint)] border border-[var(--border-gold-soft)] text-[var(--accent-gold)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("register")}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                mode === "register"
                  ? "bg-[var(--accent-gold-tint)] border border-[var(--border-gold-soft)] text-[var(--accent-gold)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[var(--status-unread-soft)] border border-[var(--status-unread)]/50 text-xs text-[var(--text-primary)] flex items-start gap-2.5 animate-msg-in"
            >
              <span className="font-mono text-[10px] uppercase text-[var(--status-unread)] pt-0.5 shrink-0 font-semibold">
                ERR
              </span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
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
                    className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] focus:border-[var(--border-gold-soft)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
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
                    className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] focus:border-[var(--border-gold-soft)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] focus:border-[var(--border-gold-soft)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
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
                  className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] focus:border-[var(--border-gold-soft)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--accent-gold)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 mt-2 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] disabled:opacity-60 text-[var(--accent-on-gold)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer shadow-[0_0_20px_var(--accent-gold-glow)]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {mode === "login" ? "Signing In..." : "Creating Account..."}
                </>
              ) : (
                <>
                  {mode === "login" ? "Sign In to Lumio" : "Create Lumio Account"}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-[var(--border-specular)] flex items-center gap-2 font-mono text-[10px] uppercase text-[var(--text-secondary)]">
            <Shield className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0" />
            <span>JWT Protected • bcrypt Hashed Credentials</span>
          </div>
        </div>
      </div>
    </div>
  );
}
