import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function SessionLoadingScreen() {
  return (
    <div className="min-h-[100dvh] bg-[var(--paper)] text-[var(--ink)] flex flex-col justify-center px-6 sm:px-12">
      <div className="max-w-md border-l-2 border-[var(--signal)] pl-4 space-y-2">
        <div className="flex items-center gap-2.5">
          <span className="font-serif-ledger text-[22px] font-medium tracking-[-0.02em]">
            LUMIO
          </span>
          <span className="inline-block w-2 h-2 bg-[var(--signal)]" />
        </div>
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
          VERIFYING SESSION LEDGER…
        </p>
      </div>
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
