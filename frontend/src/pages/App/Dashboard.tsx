import { Link } from "react-router";
import {
  ArrowUpRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  Home,
  KanbanSquare,
  ListChecks,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ErrorState from "@/components/ui/ErrorState";
import { useAuth } from "@/hooks/useAuth";
import { usePersonalTasks } from "@/hooks/usePersonalTasks";
import { useWorkspaceList } from "@/hooks/useWorkspaces";
import { priorityLabels, priorityVariants } from "@/types/task";
import type { AssignedTaskSummary } from "@/types/dashboard";
import { isWorkspaceOwner } from "@/types/workspace";

type TaskGroup = {
  title: string;
  description: string;
  icon: LucideIcon;
  tasks: AssignedTaskSummary[];
};

const Dashboard = () => {
  const { user } = useAuth();
  const { workspaces, loading } = useWorkspaceList();
  const {
    summary,
    loading: tasksLoading,
    error: tasksError,
    errorStatus: tasksErrorStatus,
    reload: reloadTasks,
  } = usePersonalTasks();
  const firstName = user?.fullName?.trim().split(" ")[0] ?? "there";
  const recent = workspaces.slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="Here is the state of your work and a fast way back into it."
        actions={
          <Link to="/app/workspaces">
            <Button variant="primary">
              <Building2 className="h-4 w-4" />
              Open workspaces
            </Button>
          </Link>
        }
      />

      <section className="mb-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-[28px] leading-tight text-ink">
              Your work at a glance
            </h2>
            <p className="mt-1 text-[13px] text-muted">
              Tasks assigned to you across every workspace.
            </p>
          </div>
          <Link
            to="/app/workspaces"
            className="text-[13px] font-medium text-pine hover:underline"
          >
            Browse boards
          </Link>
        </div>

        {tasksError ? (
          <ErrorState
            message={tasksError}
            status={tasksErrorStatus}
            onRetry={reloadTasks}
            retryLabel="Reload tasks"
          />
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "Assigned tasks",
                  value: summary.counts.assigned,
                  icon: ListChecks,
                  tone: "text-pine",
                },
                {
                  label: "Due today",
                  value: summary.counts.dueToday,
                  icon: CalendarClock,
                  tone: "text-amber",
                },
                {
                  label: "Overdue",
                  value: summary.counts.overdue,
                  icon: CircleAlert,
                  tone: "text-danger",
                },
                {
                  label: "Completed this week",
                  value: summary.counts.completedThisWeek,
                  icon: CheckCircle2,
                  tone: "text-pine",
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    className="rounded-xl border border-line bg-surface px-4 py-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[12px] font-medium text-ink-soft">
                        {card.label}
                      </p>
                      <Icon className={`h-4 w-4 ${card.tone}`} />
                    </div>
                    {tasksLoading ? (
                      <div className="mt-3 h-8 w-12 animate-pulse rounded bg-line" />
                    ) : (
                      <p className="tabular mt-2 text-[30px] leading-none text-ink">
                        {card.value}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              {([
                {
                  title: "Overdue",
                  description: "Past their due date",
                  icon: CircleAlert,
                  tasks: summary.groups.overdue,
                },
                {
                  title: "Due today",
                  description: "Need attention today",
                  icon: CalendarClock,
                  tasks: summary.groups.dueToday,
                },
                {
                  title: "Upcoming",
                  description: "Due after today",
                  icon: ListChecks,
                  tasks: summary.groups.upcoming,
                },
              ] satisfies TaskGroup[]).map((group) => {
                const Icon = group.icon;
                return (
                  <section
                    key={group.title}
                    className="overflow-hidden rounded-xl border border-line bg-surface"
                  >
                    <div className="flex items-center gap-2 border-b border-line px-4 py-3">
                      <Icon className="h-4 w-4 text-muted" />
                      <h3 className="text-[13px] font-semibold text-ink">
                        {group.title}
                      </h3>
                      <span className="tabular ml-auto rounded bg-canvas px-1.5 py-0.5 text-[11px] text-muted">
                        {group.tasks.length}
                      </span>
                    </div>
                    {tasksLoading ? (
                      <div className="space-y-2 p-4">
                        <div className="h-12 animate-pulse rounded-md bg-canvas" />
                        <div className="h-12 animate-pulse rounded-md bg-canvas" />
                      </div>
                    ) : group.tasks.length === 0 ? (
                      <p className="px-4 py-6 text-center text-[12px] text-muted">
                        {group.description.replace("Need", "Nothing needs")}
                      </p>
                    ) : (
                      <ul className="divide-y divide-line">
                        {group.tasks.slice(0, 5).map((task) => (
                          <li key={task._id}>
                            <Link
                              to={`/app/workspaces/${task.workspaceId}/boards/${task.boardId}`}
                              className="block px-4 py-3 transition-colors hover:bg-canvas"
                            >
                              <p className="truncate text-[13px] font-medium text-ink">
                                {task.title}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-2">
                                <Badge
                                  variant={priorityVariants[task.priority]}
                                >
                                  {priorityLabels[task.priority]}
                                </Badge>
                                <span className="truncate text-[11px] text-muted">
                                  {task.workspaceName} / {task.boardName}
                                </span>
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                );
              })}
            </div>
          </>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="rounded-xl border border-line bg-surface">
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">
                Your workspaces
              </h2>
              <p className="mt-0.5 text-[13px] text-muted">
                The containers for your people, projects, and boards.
              </p>
            </div>
            <Link
              to="/app/workspaces"
              className="text-[13px] font-medium text-pine hover:underline"
            >
              View all
            </Link>
          </div>

          {loading && (
            <div className="space-y-3 p-5">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-12 animate-pulse rounded-md bg-canvas"
                />
              ))}
            </div>
          )}

          {!loading && recent.length === 0 && (
            <div className="px-5 py-10 text-center">
              <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-canvas text-pine">
                <Building2 className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-medium text-ink">
                No workspaces yet
              </p>
              <p className="mt-1 text-[13px] text-muted">
                Create one to bring your first team together.
              </p>
              <Link to="/app/workspaces" className="mt-4 inline-block">
                <Button variant="primary" size="sm">
                  Create a workspace
                </Button>
              </Link>
            </div>
          )}

          {!loading && recent.length > 0 && (
            <ul className="divide-y divide-line">
              {recent.map((workspace) => (
                <li key={workspace._id}>
                  <Link
                    to={`/app/workspaces/${workspace._id}`}
                    className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-canvas"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-pine">
                      <Building2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {workspace.name}
                      </p>
                      <p className="truncate text-xs text-muted">
                        /{workspace.slug}
                      </p>
                    </div>
                    {isWorkspaceOwner(workspace, user?._id) && (
                      <Badge variant="success">Owner</Badge>
                    )}
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-muted transition-colors group-hover:text-pine" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-xl border border-line bg-surface">
            <div className="border-b border-line px-5 py-4">
              <h2 className="text-sm font-semibold text-ink">Your account</h2>
            </div>
            <div className="flex items-center gap-3 px-5 pt-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-pine-tint text-base font-semibold text-pine">
                {user?.fullName?.trim().charAt(0).toUpperCase() ?? "?"}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">
                  {user?.fullName}
                </p>
                <p className="truncate text-[13px] text-muted">{user?.email}</p>
              </div>
            </div>
            <dl className="space-y-3 px-5 py-5 text-[13px]">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Role</dt>
                <dd className="font-medium capitalize text-ink">
                  {user?.role}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Email status</dt>
                <dd>
                  <Badge
                    variant={user?.isVerified ? "success" : "warning"}
                    dot
                  >
                    {user?.isVerified ? "Verified" : "Not verified"}
                  </Badge>
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-line bg-surface">
            <div className="border-b border-line px-5 py-4">
              <h2 className="text-sm font-semibold text-ink">Quick actions</h2>
            </div>
            <ul className="divide-y divide-line">
              {[
                {
                  to: "/app/workspaces",
                  label: "Browse workspaces",
                  icon: Building2,
                },
                {
                  to: "/app/settings",
                  label: "Profile and password",
                  icon: Settings,
                },
                { to: "/", label: "Back to the public site", icon: Home },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <li key={action.label}>
                    <Link
                      to={action.to}
                      className="flex items-center gap-3 px-5 py-3 text-[13px] font-medium text-ink-soft transition-colors hover:bg-canvas hover:text-ink"
                    >
                      <Icon className="h-4 w-4 text-muted" />
                      {action.label}
                      <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-xl border border-line bg-pine-tint px-5 py-4">
            <p className="flex items-center gap-2 text-[13px] font-medium text-pine">
              <CheckCircle2 className="h-4 w-4" />
              Ready to deliver
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-pine/75">
              Open a workspace to manage its team, then move work across a
              board.
            </p>
            <Link
              to="/app/workspaces"
              className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-pine hover:underline"
            >
              Go to workspaces
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: Building2,
            title: "Workspaces",
            body: "Team boundaries and membership.",
          },
          {
            icon: KanbanSquare,
            title: "Boards",
            body: "Five stages from backlog to done.",
          },
          {
            icon: ShieldCheck,
            title: "Roles",
            body: "Owners, admins, PMs, QA, developers.",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex items-start gap-3 rounded-xl border border-line bg-surface px-4 py-4"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-canvas text-pine">
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-ink">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  {item.body}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Dashboard;
