import { useState } from "react";
import { NavLink, Outlet, useNavigate, useParams } from "react-router";
import {
  Building2,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  X,
  type LucideIcon,
} from "lucide-react";
import BrandMark from "@/components/common/BrandMark";
import OrganizationSwitcher from "@/components/common/OrganizationSwitcher";
import WorkspaceNav from "@/components/layout/WorkspaceNav";
import { useAuth } from "@/hooks/useAuth";
import { assetUrl } from "@/lib/assets";

type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end: boolean;
};

const primaryNav: NavItem[] = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/app/workspaces", label: "Workspaces", icon: Building2, end: false },
];

const secondaryNav: NavItem[] = [
  { to: "/app/settings", label: "Settings", icon: Settings, end: false },
];

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? "bg-pine-tint text-pine"
      : "text-ink-soft hover:bg-canvas hover:text-ink"
  }`;

const AppLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { workspaceId } = useParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const avatar = assetUrl(user?.avatarUrl);
  const initial = user?.fullName?.trim().charAt(0).toUpperCase() ?? "?";

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const navigation = (
    <>
      <div className="flex h-16 items-center border-b border-line px-5">
        <NavLink to="/app" className="inline-flex items-center gap-2.5">
          <BrandMark tone="light" />
          <span className="font-display text-[22px] leading-none text-ink">
            TaskFlow
          </span>
        </NavLink>
      </div>

      <div className="border-b border-line px-5 py-3">
        <OrganizationSwitcher />
      </div>

      <nav
        aria-label="Main navigation"
        className="flex-1 overflow-y-auto px-3 py-5"
      >
        <p className="px-3 pb-2 text-xs font-medium text-muted">Workspace</p>
        <div className="space-y-0.5">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={navItemClass}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </div>

        {workspaceId && (
          <WorkspaceNav onNavigate={() => setSidebarOpen(false)} />
        )}

        <div className="my-4 border-t border-line" />

        <p className="px-3 pb-2 text-xs font-medium text-muted">Account</p>
        <div className="space-y-0.5">
          {secondaryNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={navItemClass}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </div>
      </nav>

      <div className="border-t border-line p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
          {avatar ? (
            <img
              src={avatar}
              alt={user?.fullName ?? "Profile"}
              className="h-8 w-8 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pine-tint text-xs font-semibold text-pine">
              {initial}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-ink">
              {user?.fullName}
            </p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-md p-1.5 text-muted transition-colors hover:bg-canvas hover:text-ink"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-svh bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[70] focus:rounded-md focus:bg-pine focus:px-3 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-line bg-surface lg:flex">
        {navigation}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative flex h-full w-[280px] animate-pop flex-col border-r border-line bg-surface">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-3 z-10 rounded-md p-1.5 text-muted transition-colors hover:bg-canvas hover:text-ink"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            {navigation}
          </aside>
        </div>
      )}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-surface/90 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-md p-1.5 text-ink-soft transition-colors hover:bg-canvas hover:text-ink"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-display text-[20px] leading-none text-ink">
            TaskFlow
          </span>
          <NavLink
            to="/app/settings"
            className="ml-auto rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/25"
            aria-label="Open settings"
          >
            {avatar ? (
              <img
                src={avatar}
                alt={user?.fullName ?? "Profile"}
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-pine-tint text-xs font-semibold text-pine">
                {initial}
              </span>
            )}
          </NavLink>
        </header>

        <div className="border-b border-line bg-surface px-4 py-2 lg:hidden">
          <OrganizationSwitcher compact />
        </div>

        <main id="main-content" className="px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
