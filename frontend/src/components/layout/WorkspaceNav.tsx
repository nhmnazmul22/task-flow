import { Link, NavLink, useParams } from "react-router";
import {
  Building2,
  FolderKanban,
  KanbanSquare,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useBoards } from "@/hooks/useBoards";
import { useProjects } from "@/hooks/useProjects";
import { useWorkspaceList } from "@/hooks/useWorkspaces";
import type { Board } from "@/types/board";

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
  `block truncate rounded px-2 py-1 text-[12px] transition-colors ${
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
  const { projects } = useProjects(workspaceId);
  const { boards } = useBoards(workspaceId);

  if (!workspaceId) {
    return null;
  }

  const workspace = workspaces.find((item) => item._id === workspaceId);
  const base = `/app/workspaces/${workspaceId}`;
  const items: NavItem[] = [
    { to: base, label: "Overview", icon: Building2, end: true },
    { to: `${base}/members`, label: "Members", icon: Users },
    { to: `${base}/projects`, label: "Projects", icon: FolderKanban },
    { to: `${base}/boards`, label: "Boards", icon: KanbanSquare },
  ];

  const groups: { key: string; label: string; to: string; boards: Board[] }[] =
    projects.map((project) => ({
      key: project._id,
      label: project.name,
      to: `${base}/boards?project=${project._id}`,
      boards: boards.filter((board) => board.projectId === project._id),
    }));

  const unassigned = boards.filter((board) => !board.projectId);
  if (unassigned.length > 0 || groups.length === 0) {
    groups.push({
      key: "unassigned",
      label: "Unassigned",
      to: `${base}/boards?project=unassigned`,
      boards: unassigned,
    });
  }

  return (
    <div className="mb-2">
      <div className="my-4 border-t border-line" />

      <div className="px-3 pb-2">
        <p className="text-xs font-medium text-muted">In workspace</p>
        <Link
          to={base}
          onClick={onNavigate}
          className="block truncate pt-0.5 text-[13px] font-semibold text-ink hover:text-pine"
        >
          {workspace?.name ?? "Workspace"}
        </Link>
      </div>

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
        <div className="mt-3 space-y-2 px-1">
          {groups
            .filter((group) => group.boards.length > 0)
            .map((group) => (
              <div key={group.key}>
                <Link
                  to={group.to}
                  onClick={onNavigate}
                  className="block truncate rounded px-2 py-1 text-[11px] font-semibold tracking-wide text-muted uppercase transition-colors hover:text-pine"
                >
                  {group.label}
                </Link>
                <div className="mt-0.5 space-y-0.5 pl-1">
                  {group.boards.map((board) => (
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
              </div>
            ))}
        </div>
      )}
    </div>
  );
};

export default WorkspaceNav;
