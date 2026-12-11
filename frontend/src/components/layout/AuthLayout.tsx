import { Outlet } from "react-router";
import AuthVisual from "@/components/auth/AuthVisual";
import Logo_Light from "@/components/common/Logo_Light";

const AuthLayout = () => {
  return (
    <div className="min-h-svh bg-canvas lg:grid lg:grid-cols-[1.05fr_1fr]">
      <AuthVisual />

      <div className="flex min-h-svh flex-col px-5 py-8 sm:px-10">
        <div className="lg:hidden">
          <Logo_Light showTagline={false} />
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">
            <Outlet />
          </div>
        </div>

        <p className="text-center text-xs text-muted">
          TaskFlow keeps every workspace separated and every session secure.
        </p>
      </div>
    </div>
  );
};

export default AuthLayout;
