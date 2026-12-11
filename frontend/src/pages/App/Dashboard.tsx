import { Link } from "react-router";
import { useAuth } from "@/hooks/useAuth";

const Dashboard = () => {
  const { user } = useAuth();
  const firstName = user?.fullName?.trim().split(" ")[0] ?? "there";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome back, {firstName}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          This is your TaskFlow home. Workspaces and boards will appear here.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Account</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Name</dt>
              <dd className="truncate font-medium text-slate-800">
                {user?.fullName}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Email</dt>
              <dd className="truncate font-medium text-slate-800">
                {user?.email}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Role</dt>
              <dd className="font-medium capitalize text-slate-800">
                {user?.role}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Email status</dt>
              <dd>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    user?.isVerified
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {user?.isVerified ? "Verified" : "Not verified"}
                </span>
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Quick links</h2>
          <div className="mt-4 space-y-2">
            <Link
              to="/app/workspaces"
              className="block rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 transition-colors"
            >
              Browse your workspaces
            </Link>
            <Link
              to="/app/settings"
              className="block rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 transition-colors"
            >
              Manage your profile and password
            </Link>
            <Link
              to="/"
              className="block rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 transition-colors"
            >
              Back to the public site
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
