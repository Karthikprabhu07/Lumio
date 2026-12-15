import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, CheckCheck, Shield } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AuthPage({ onAuthSuccess, initialMode }) {
  const { login, register } = useAuth();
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
    <div className="min-h-[100dvh] bg-[#0F0F0E] text-[#F4F1EA] grid grid-cols-1 lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 border-r border-[#282825] bg-dot-grid">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-sm font-semibold tracking-[0.22em]">LUMIO</span>
          <span className="w-2 h-2 rounded-full bg-[#FF5722]" />
        </div>

        <div className="space-y-8 max-w-md">
          <h1 className="text-4xl font-bold tracking-tight leading-tight">
            Real-time messaging, stripped down to what matters.
          </h1>

          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-[#161614] border border-[#282825] text-sm">
              <p className="font-mono text-[10px] uppercase text-[#8E8D86] mb-1">
                ARIA CHEN • 14:21
              </p>
              <p className="text-[#F4F1EA]">Are the WebSocket room guards live on staging?</p>
            </div>

            <div className="ml-8 p-4 rounded-xl bg-[#F4F1EA] text-[#111110] text-sm">
              <p>Yes—JWT verified on handshake, persisted directly to MongoDB.</p>
              <div className="mt-1.5 flex items-center justify-end gap-1 font-mono text-[10px] opacity-65">
                <span>14:22</span>
                <CheckCheck className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        </div>

        <p className="font-mono text-[10px] uppercase tracking-wider text-[#8E8D86]">
          MERN + SOCKET.IO • STANDARD SECURE MESSAGING
        </p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-7">
          <div className="lg:hidden flex items-center gap-2.5">
            <span className="font-mono text-sm font-semibold tracking-[0.22em]">LUMIO</span>
            <span className="w-2 h-2 rounded-full bg-[#FF5722]" />
          </div>

          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#161614] border border-[#282825]">
            <button
              type="button"
              onClick={() => handleModeChange("login")}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                mode === "login"
                  ? "bg-[#F4F1EA] text-[#111110]"
                  : "text-[#8E8D86] hover:text-[#F4F1EA]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("register")}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                mode === "register"
                  ? "bg-[#F4F1EA] text-[#111110]"
                  : "text-[#8E8D86] hover:text-[#F4F1EA]"
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[#161614] border border-[#FF5722]/70 text-xs text-[#F4F1EA] flex items-start gap-2.5"
            >
              <span className="font-mono text-[10px] uppercase text-[#FF5722] pt-0.5 shrink-0">
                ERR
              </span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8D86] mb-1.5">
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
                    className="w-full h-11 px-3.5 rounded-xl bg-[#161614] border border-[#282825] focus:border-[#F4F1EA] text-sm text-[#F4F1EA] focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8D86] mb-1.5">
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
                    className="w-full h-11 px-3.5 rounded-xl bg-[#161614] border border-[#282825] focus:border-[#F4F1EA] text-sm text-[#F4F1EA] focus:outline-none transition"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8D86] mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 rounded-xl bg-[#161614] border border-[#282825] focus:border-[#F4F1EA] text-sm text-[#F4F1EA] focus:outline-none transition"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8D86] mb-1.5">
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
                  className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-[#161614] border border-[#282825] focus:border-[#F4F1EA] text-sm text-[#F4F1EA] focus:outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 mt-2 rounded-xl bg-[#F4F1EA] hover:bg-white disabled:opacity-60 text-[#111110] text-sm font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {submitting
                ? mode === "login"
                  ? "Signing In..."
                  : "Creating Account..."
                : mode === "login"
                  ? "Sign In to Lumio"
                  : "Create Lumio Account"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-[#282825] flex items-center gap-2 font-mono text-[10px] uppercase text-[#8E8D86]">
            <Shield className="w-3.5 h-3.5 text-[#FF5722]" />
            <span>JWT Protected • bcrypt Hashed Credentials</span>
          </div>
        </div>
      </div>
    </div>
  );
}
