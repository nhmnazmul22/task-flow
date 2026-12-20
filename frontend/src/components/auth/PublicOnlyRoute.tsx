import { Navigate, Outlet } from "react-router";
import { useAuth } from "@/hooks/useAuth";

const PublicOnlyRoute = () => {
  const { status } = useAuth();

  if (status === "loading") {
    return (
      <div className="flex min-h-svh items-center justify-center bg-canvas">
        <div className="flex items-center gap-3 text-sm text-muted">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-pine" />
          Loading...
        </div>
      </div>
    );
  }

  if (status === "authenticated") {
    return <Navigate to="/app" replace />;
  }

  return <Outlet />;
};

export default PublicOnlyRoute;
