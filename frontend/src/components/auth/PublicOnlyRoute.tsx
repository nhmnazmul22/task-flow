import { Navigate, Outlet } from "react-router";
import { useAuth } from "@/hooks/useAuth";

const PublicOnlyRoute = () => {
  const { status } = useAuth();

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  }

  if (status === "authenticated") {
    return <Navigate to="/app" replace />;
  }

  return <Outlet />;
};

export default PublicOnlyRoute;
