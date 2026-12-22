import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import {
  ArrowUpRight,
  KanbanSquare,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { useBoards } from "@/hooks/useBoards";
import { useProjects } from "@/hooks/useProjects";
import { useWorkspaceMembers } from "@/hooks/useWorkspaceMembers";
import { useWorkspace } from "@/hooks/useWorkspaces";
import { boardSchema } from "@/lib/boardValidation";
import { canManageBoards } from "@/lib/roles";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { boardService } from "@/services/board.service";
import type { Board } from "@/types/board";
import { getMemberUser } from "@/types/workspace";

const Boards = () => {
  const { workspaceId = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { workspace } = useWorkspace(workspaceId);
  const { members } = useWorkspaceMembers(workspaceId);
  const { boards, loading, error, errorStatus, reload } = useBoards(workspaceId);
  const { projects } = useProjects(workspaceId);

  const currentMember = members.find(
    (member) => getMemberUser(member)?._id === user?._id,
  );
  const canManage = canManageBoards(currentMember?.role);
  const projectFilter = searchParams.get("project") ?? "";
  const hasUnassigned = boards.some((board) => !board.projectId);
  const projectTabs = [
    { value: "", label: "All boards" },
    ...projects.map((project) => ({ value: project._id, label: project.name })),
    ...(hasUnassigned ? [{ value: "unassigned", label: "Unassigned" }] : []),
  ];
  const visibleBoards =
    projectFilter === ""
      ? boards
      : projectFilter === "unassigned"
        ? boards.filter((board) => !board.projectId)
        : boards.filter((board) => board.projectId === projectFilter);

  const selectProject = (value: string) => {
    setSearchParams(value ? { project: value } : {}, { replace: true });
  };

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Board | null>(null);
  const [name, setName] = useState("");
  const [projectId, setProjectId] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Board | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setProjectId("");
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (board: Board) => {
    setEditing(board);
    setName(board.name);
    setProjectId(board.projectId ?? "");
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = boardSchema.safeParse({
      name,
      ...(projectId ? {projectId} : {}),
    });
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }

    const payload = {
      name: result.data.name,
      ...(editing || result.data.projectId
        ? {projectId: result.data.projectId ?? null}
        : {}),
    };

    setSaving(true);
    try {
      const response = editing
        ? await boardService.update(workspaceId, editing._id, payload)
        : await boardService.create(workspaceId, payload);

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success(editing ? "Board updated" : "Board created");
      setFormOpen(false);

      if (!editing) {
        const created = response.data as { _id: string };
        navigate(`/app/workspaces/${workspaceId}/boards/${created._id}`);
        return;
      }

      await reload();
    } catch (saveError) {
      toast.error(
        saveError instanceof Error
          ? saveError.message
          : "Board could not be saved",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);
    try {
      await boardService.remove(workspaceId, deleteTarget._id);
      toast.success("Board deleted");
      setDeleteTarget(null);
      await reload();
    } catch (deleteError) {
      toast.error(
        deleteError instanceof Error
          ? deleteError.message
          : "Board could not be deleted",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        breadcrumb={{
          label: workspace?.name ?? "Workspace",
          to: `/app/workspaces/${workspaceId}`,
        }}
        title="Boards"
        description="Move work through the five delivery stages, from backlog to done."
        actions={
          canManage ? (
            <Button variant="primary" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              New board
            </Button>
          ) : undefined
        }
      />

      {projectTabs.length > 1 && (
        <div
          aria-label="Filter boards by project"
          className="mb-5 flex gap-1.5 overflow-x-auto border-b border-line pb-3"
        >
          {projectTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={projectFilter === tab.value}
              onClick={() => selectProject(tab.value)}
              className={`shrink-0 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
                projectFilter === tab.value
                  ? "bg-pine-tint text-pine"
                  : "text-ink-soft hover:bg-canvas hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-xl border border-line bg-surface"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <ErrorState message={error} status={errorStatus} onRetry={reload} />
      )}

      {!loading && !error && visibleBoards.length === 0 && (
        <EmptyState
          icon={KanbanSquare}
          title={projectFilter ? "No boards in this view" : "No boards yet"}
          description={
            projectFilter
              ? "Choose another project or show all boards."
              : "Create a board to start moving work through the pipeline."
          }
          action={
            projectFilter ? (
              <Button variant="secondary" onClick={() => selectProject("")}>
                Show all boards
              </Button>
            ) : canManage ? (
              <Button variant="primary" onClick={openCreate}>
                Create board
              </Button>
            ) : undefined
          }
        />
      )}

      {!loading && !error && visibleBoards.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {visibleBoards.map((board) => {
            const projectName = board.projectId
              ? (projects.find((project) => project._id === board.projectId)?.name ??
                "Linked project")
              : null;

            return (
              <article
                key={board._id}
                className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-pine/30"
              >
                <Link
                  to={`/app/workspaces/${workspaceId}/boards/${board._id}`}
                  className="group flex items-center gap-3 px-4 py-4"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-pine">
                    <KanbanSquare className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-2">
                      <p className="truncate text-sm font-semibold text-ink">
                        {board.name}
                      </p>
                      {projectName && (
                        <Badge variant="info">{projectName}</Badge>
                      )}
                    </div>
                    <p className="truncate text-xs text-muted">
                      {board.createdAt
                        ? `Created ${new Date(board.createdAt).toLocaleDateString()}`
                        : "Open board"}
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-muted transition-colors group-hover:text-pine" />
                </Link>

              {canManage && (
                <div className="flex items-center gap-1 border-t border-line px-3 py-2">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(board)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Rename
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto text-danger hover:bg-danger-tint hover:text-danger"
                    onClick={() => setDeleteTarget(board)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              )}
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        title={editing ? "Rename board" : "New board"}
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setFormOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="board-form"
              disabled={saving}
            >
              {saving ? "Saving..." : editing ? "Save changes" : "Create board"}
            </Button>
          </>
        }
      >
        <form id="board-form" onSubmit={handleSubmit} noValidate>
          <Input
            id="board-name"
            label="Board name"
            placeholder="Sprint board"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setErrors((prev) => {
                const next = { ...prev };
                delete next.name;
                return next;
              });
            }}
            error={errors.name}
            required
          />
          <Select
            id="board-project"
            label="Project"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            <option value="">No project</option>
            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.name}
              </option>
            ))}
          </Select>
          <p className="text-xs text-muted">
            New boards start with Backlog, To do, In progress, QA, and Done
            columns.
          </p>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete board"
        message={`Delete "${deleteTarget?.name ?? "this board"}"? Boards with cards cannot be deleted.`}
        confirmLabel="Delete board"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default Boards;
