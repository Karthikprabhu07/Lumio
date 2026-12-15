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
    <div className="min-h-[100dvh] bg-[var(--canvas)] bg-quartz-beams text-[var(--text-primary)] grid grid-cols-1 lg:grid-cols-2 transition-colors duration-200">
      {/* Left Architectural Showcase */}
      <div className="hidden lg:flex flex-col justify-between p-12 border-r border-[var(--bevel-bottom)]">
        <div className="flex items-center gap-2.5">
          <img
            src="/lumio-icon.png"
            alt="Lumio"
            className="w-8 h-8 rounded-xl object-cover border border-[var(--bevel-top)] shrink-0"
          />
          <span className="text-lg font-semibold tracking-tight">LUMIO</span>
        </div>

        <div className="space-y-8 max-w-lg">
          <h1 className="text-4xl xl:text-5xl font-semibold tracking-tight leading-[1.08]">
            Focused messaging, built on smoked black quartz.
          </h1>

          <div className="space-y-3">
            <div className="rounded-xl bg-[var(--msg-in-bg)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] p-4 text-sm animate-msg-in">
              <p className="font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                VERIFIED SESSION • REAL-TIME SYNC
              </p>
              <p className="text-[var(--text-secondary)]">
                JWT handshake authentication and instant Socket.IO rooms persisted directly to MongoDB Atlas.
              </p>
            </div>

            <div className="flex justify-end">
              <div className="max-w-md rounded-xl quartz-facet bg-[var(--msg-out-bg)] border-t border-l border-[var(--msg-out-bevel)] border-r border-b border-[var(--bevel-bottom)] p-4 text-sm animate-msg-in">
                <p className="text-[var(--text-primary)]">
                  Live typing indicators, Cloudinary media attachments, and read receipts synced across devices.
                </p>
                <div className="mt-1.5 flex items-center justify-end gap-1.5">
                  <span className="font-mono text-[10px] text-[var(--text-secondary)]">SYNCED</span>
                  <CheckCheck className="w-3.5 h-3.5 text-[var(--status-online)]" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-secondary)]">
          LUMIO MESSAGING • STANDARD SECURE SESSION
        </p>
      </div>

      {/* Right Quartz Auth Card */}
      <div className="relative flex items-center justify-center p-5 sm:p-10">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
          className="absolute top-5 right-5 p-2.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition"
        >
          {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        <div className="w-full max-w-md quartz-panel quartz-chamfer rounded-xl p-6 sm:p-8 space-y-6 animate-msg-in">
          <div className="lg:hidden flex items-center gap-2.5">
            <img
              src="/lumio-icon.png"
              alt="Lumio"
              className="w-8 h-8 rounded-xl object-cover border border-[var(--bevel-top)] shrink-0"
            />
            <span className="text-lg font-semibold tracking-tight">LUMIO</span>
          </div>

          <div>
            <h2 className="text-2xl font-semibold text-[var(--text-primary)] tracking-tight">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {mode === "login"
                ? "Sign in to access your real-time chats and groups."
                : "Register an account to start direct chats and group channels."}
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)]">
            <button
              type="button"
              onClick={() => handleModeChange("login")}
              className={`py-2 rounded-md text-xs font-semibold transition cursor-pointer ${
                mode === "login"
                  ? "bg-[var(--action-bg)] text-[var(--action-ink)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("register")}
              className={`py-2 rounded-md text-xs font-semibold transition cursor-pointer ${
                mode === "register"
                  ? "bg-[var(--action-bg)] text-[var(--action-ink)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[var(--status-danger-soft)] border border-[var(--status-danger)]/50 text-xs text-[var(--text-primary)] flex items-start gap-2.5 animate-msg-in"
            >
              <span className="font-mono text-[10px] uppercase text-[var(--status-danger)] pt-0.5 shrink-0 font-semibold">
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
                    className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] focus:border-[var(--text-secondary)] text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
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
                    className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] focus:border-[var(--text-secondary)] text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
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
                className="w-full h-11 px-3.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] focus:border-[var(--text-secondary)] text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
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
                  className="w-full h-11 pl-3.5 pr-11 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] focus:border-[var(--text-secondary)] text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 mt-2 rounded-lg quartz-chamfer bg-[var(--action-bg)] hover:bg-[var(--action-hover)] disabled:opacity-60 text-[var(--action-ink)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{mode === "login" ? "Signing In..." : "Creating Account..."}</span>
                </>
              ) : (
                <>
                  <span>{mode === "login" ? "Sign In to Lumio" : "Create Lumio Account"}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-[var(--bevel-bottom)] flex items-center gap-2 font-mono text-[10px] uppercase text-[var(--text-secondary)]">
            <Shield className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
            <span>JWT Protected • bcrypt Hashed Credentials</span>
          </div>
        </div>
      </div>
    </div>
  );
}
