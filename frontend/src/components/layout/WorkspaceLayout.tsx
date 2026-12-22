import { NavLink, Outlet, useParams } from "react-router";
import { KanbanSquare, FolderKanban, LayoutGrid, Users } from "lucide-react";

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex items-center gap-2 rounded-md px-3 py-2 text-[13px] font-medium transition-colors ${
    isActive
      ? "bg-pine-tint text-pine"
      : "text-ink-soft hover:bg-canvas hover:text-ink"
  }`;

const WorkspaceLayout = () => {
  const { workspaceId = "" } = useParams();
  const base = `/app/workspaces/${workspaceId}`;

  const tabs = [
    { to: base, label: "Overview", icon: LayoutGrid, end: true },
    { to: `${base}/members`, label: "Members", icon: Users },
    { to: `${base}/projects`, label: "Projects", icon: FolderKanban },
    { to: `${base}/boards`, label: "Boards", icon: KanbanSquare },
  ];

  return (
    <div>
      <div className="mb-6 border-b border-line pb-3">
        <nav
          aria-label="Workspace navigation"
          className="flex gap-1 overflow-x-auto"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={tabClass}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {tab.label}
              </NavLink>
            );
          })}
        </nav>
      </div>
      <Outlet />
    </div>
  );
};

export default WorkspaceLayout;
