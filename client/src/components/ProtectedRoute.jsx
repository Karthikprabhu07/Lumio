import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function SessionLoadingScreen() {
  return (
    <div className="min-h-[100dvh] bg-[#0F0F0E] text-[#F4F1EA] flex flex-col items-center justify-center gap-4">
      <div className="flex items-center gap-2.5">
        <span className="font-mono text-sm font-semibold tracking-[0.22em]">LUMIO</span>
        <span className="w-2 h-2 rounded-full bg-[#FF5722] animate-pulse" />
      </div>
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8E8D86]">
        VERIFYING SESSION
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
