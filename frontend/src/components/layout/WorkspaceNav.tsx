import { NavLink, useParams } from "react-router";
import {
  Building2,
  FolderKanban,
  KanbanSquare,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useWorkspaceList } from "@/hooks/useWorkspaces";

type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
};

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? "bg-pine-tint text-pine"
      : "text-ink-soft hover:bg-canvas hover:text-ink"
  }`;

type WorkspaceNavProps = {
  onNavigate?: () => void;
};

const WorkspaceNav = ({ onNavigate }: WorkspaceNavProps) => {
  const { workspaceId = "" } = useParams();
  const { workspaces } = useWorkspaceList();
  const activeWorkspaceId = workspaceId || workspaces[0]?._id || "";

  if (!activeWorkspaceId) {
    return null;
  }

  const base = `/app/workspaces/${activeWorkspaceId}`;
  const items: NavItem[] = [
    { to: base, label: "Overview", icon: Building2, end: true },
    { to: `${base}/members`, label: "Members", icon: Users },
    { to: `${base}/projects`, label: "Projects", icon: FolderKanban },
    { to: `${base}/boards`, label: "Board", icon: KanbanSquare },
  ];

  return (
    <div className="my-4 border-t border-line pt-4">
      <nav className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={linkClass}
              onClick={onNavigate}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};

export default WorkspaceNav;
