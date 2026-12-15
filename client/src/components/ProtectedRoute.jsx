import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function SessionLoadingScreen() {
  return (
    <div className="min-h-[100dvh] bg-[var(--bg-canvas)] bg-bento-ambient text-[var(--text-primary)] flex flex-col items-center justify-center gap-4">
      <div className="flex items-center gap-3">
        <span className="w-3 h-3 rounded-full border-2 border-[var(--accent-gold)] shadow-[0_0_12px_var(--accent-gold)]" />
        <span className="font-display text-3xl tracking-tight text-[var(--text-primary)]">
          LUMIO
        </span>
      </div>
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
        RESTORING SESSION
      </p>
    </div>
  );
}

export default function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <SessionLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
