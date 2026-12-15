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
    <div className="min-h-[100dvh] bg-[var(--bg-canvas)] text-[var(--text-primary)] grid grid-cols-1 lg:grid-cols-2 transition-colors duration-200">
      {/* Left Showcase Panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 border-r border-[var(--border-subtle)] bg-dot-grid bg-ambient-teal">
        <div className="flex items-center gap-2.5">
          <span className="font-display text-sm font-bold tracking-[0.22em]">LUMIO</span>
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-teal)] opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--accent-teal)]" />
          </span>
        </div>

        <div className="space-y-8 max-w-md">
          <h1 className="font-display text-4xl font-extrabold tracking-tight leading-tight">
            Real-time messaging, stripped down to what matters.
          </h1>

          <div className="space-y-3">
            <div
              style={{
                backgroundColor: "var(--bubble-in-bg)",
                color: "var(--bubble-in-text)",
              }}
              className="p-4 rounded-2xl rounded-bl-md border border-[var(--border-subtle)] text-sm shadow-sm animate-msg-in"
            >
              <p className="font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                ARIA CHEN • 14:21
              </p>
              <p>Are the WebSocket room guards live on staging?</p>
            </div>

            <div
              style={{
                background: "var(--bubble-out-bg)",
                color: "var(--bubble-out-text)",
              }}
              className="ml-8 p-4 rounded-2xl rounded-br-md text-sm shadow-md animate-msg-in"
            >
              <p>Yes—JWT verified on handshake, persisted directly to MongoDB.</p>
              <div className="mt-1.5 flex items-center justify-end gap-1 font-mono text-[10px] opacity-80">
                <span>14:22</span>
                <CheckCheck className="w-3.5 h-3.5 text-[#5EEAD4]" />
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[var(--bubble-in-bg)] border border-[var(--border-subtle)]">
              <span className="flex items-center gap-1">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[var(--accent-teal)] animate-typing-dot"
                  style={{ animationDelay: "0ms" }}
                />
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[var(--accent-teal)] animate-typing-dot"
                  style={{ animationDelay: "160ms" }}
                />
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[var(--accent-teal)] animate-typing-dot"
                  style={{ animationDelay: "320ms" }}
                />
              </span>
              <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                Aria is typing
              </span>
            </div>
          </div>
        </div>

        <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
          MERN + SOCKET.IO • STANDARD SECURE MESSAGING
        </p>
      </div>

      {/* Right Tactile Floating Auth Card */}
      <div className="relative flex items-center justify-center p-5 sm:p-10">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isLight ? "Switch to Obsidian Dark" : "Switch to Warm Alabaster Light"}
          className="absolute top-5 right-5 p-2 rounded-xl spatial-panel text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition"
        >
          {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        <div className="w-full max-w-md spatial-panel rounded-2xl p-6 sm:p-8 space-y-6 animate-msg-in">
          <div className="lg:hidden flex items-center gap-2.5">
            <span className="font-display text-sm font-bold tracking-[0.22em]">LUMIO</span>
            <span className="w-2 h-2 rounded-full bg-[var(--accent-teal)]" />
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              {mode === "login" ? "Welcome back" : "Create your workspace"}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {mode === "login"
                ? "Sign in to continue your real-time conversations."
                : "Register an account to join private chats and group rooms."}
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => handleModeChange("login")}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                mode === "login"
                  ? "bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]"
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
                  ? "bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]"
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
                    placeholder="Karthik Prabhu"
                    className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent-teal)] focus:ring-2 focus:ring-[var(--accent-teal-ring)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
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
                    placeholder="karthik"
                    className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent-teal)] focus:ring-2 focus:ring-[var(--accent-teal-ring)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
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
                className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent-teal)] focus:ring-2 focus:ring-[var(--accent-teal-ring)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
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
                  className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent-teal)] focus:ring-2 focus:ring-[var(--accent-teal-ring)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 mt-2 rounded-xl bg-[var(--accent-teal)] hover:bg-[var(--accent-teal-hover)] disabled:opacity-60 text-[var(--accent-on-teal)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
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

          <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center gap-2 font-mono text-[10px] uppercase text-[var(--text-secondary)]">
            <Shield className="w-3.5 h-3.5 text-[var(--accent-teal)] shrink-0" />
            <span>JWT Protected • bcrypt Hashed Credentials</span>
          </div>
        </div>
      </div>
    </div>
  );
}
