import { NavLink, useParams } from "react-router";
import {
  Building2,
  FolderKanban,
  KanbanSquare,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useBoards } from "@/hooks/useBoards";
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

const boardLinkClass = ({ isActive }: { isActive: boolean }) =>
  `block truncate rounded px-3 py-1.5 text-[12px] transition-colors ${
    isActive
      ? "font-medium bg-pine-tint text-pine"
      : "text-muted hover:bg-canvas hover:text-ink"
  }`;

type WorkspaceNavProps = {
  onNavigate?: () => void;
};

const WorkspaceNav = ({ onNavigate }: WorkspaceNavProps) => {
  const { workspaceId = "" } = useParams();
  const { workspaces } = useWorkspaceList();
  const activeWorkspaceId = workspaceId || workspaces[0]?._id || "";
  const { boards } = useBoards(activeWorkspaceId);

  if (!activeWorkspaceId) {
    return null;
  }

  const base = `/app/workspaces/${activeWorkspaceId}`;
  const items: NavItem[] = [
    { to: base, label: "Overview", icon: Building2, end: true },
    { to: `${base}/members`, label: "Members", icon: Users },
    { to: `${base}/projects`, label: "Projects", icon: FolderKanban },
    { to: `${base}/boards`, label: "Boards", icon: KanbanSquare },
  ];

  return (
    <div className="mb-2">
      <div className="my-4 border-t border-line" />

      <div className="space-y-0.5">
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
      </div>

      {boards.length > 0 && (
        <div className="mt-2 space-y-0.5">
          {boards.map((board) => (
            <NavLink
              key={board._id}
              to={`${base}/boards/${board._id}`}
              className={boardLinkClass}
              onClick={onNavigate}
            >
              {board.name}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
};

export default WorkspaceNav;
