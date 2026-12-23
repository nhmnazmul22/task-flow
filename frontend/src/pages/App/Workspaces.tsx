import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowUpRight, Building2, Plus } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import CreateWorkspaceModal from "@/components/workspaces/CreateWorkspaceModal";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import { useAuth } from "@/hooks/useAuth";
import { useWorkspaceList } from "@/hooks/useWorkspaces";
import { isWorkspaceOwner } from "@/types/workspace";

const Workspaces = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { workspaces, loading, error, errorStatus, reload } = useWorkspaceList();
  const [createOpen, setCreateOpen] = useState(false);

  const openCreate = () => setCreateOpen(true);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Workspaces"
        description="Each workspace keeps its people, projects, and boards together under one boundary."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New workspace
          </Button>
        }
      />

      {loading && (
        <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {[0, 1, 2].map((item) => (
            <div key={item} className="flex items-center gap-3 px-5 py-4">
              <div className="h-9 w-9 animate-pulse rounded-md bg-canvas" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-40 animate-pulse rounded bg-canvas" />
                <div className="h-3 w-24 animate-pulse rounded bg-canvas" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <ErrorState message={error} status={errorStatus} onRetry={reload} />
      )}

      {!loading && !error && workspaces.length === 0 && (
        <EmptyState
          icon={Building2}
          title="No workspaces yet"
          description="Create your first workspace to start organizing people and work."
          action={
            <Button variant="primary" onClick={openCreate}>
              Create workspace
            </Button>
          }
        />
      )}

      {!loading && !error && workspaces.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="text-[13px] font-medium text-ink-soft">
              {workspaces.length} workspace{workspaces.length === 1 ? "" : "s"}
            </h2>
            <span className="tabular text-xs text-muted">
              {workspaces.filter((item) => isWorkspaceOwner(item, user?._id)).length}{" "}
              owned by you
            </span>
          </div>

          <ul className="divide-y divide-line">
            {workspaces.map((workspace) => (
              <li key={workspace._id}>
                <Link
                  to={`/app/workspaces/${workspace._id}`}
                  className="group flex items-center gap-3 px-5 py-4 transition-colors hover:bg-canvas"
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
        </section>
      )}

      <CreateWorkspaceModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          setCreateOpen(false);
          navigate(`/app/workspaces/${created._id}`);
        }}
      />
    </div>
  );
};

export default Workspaces;
