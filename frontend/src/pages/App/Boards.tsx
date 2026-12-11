import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  ArrowLeft,
  KanbanSquare,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { useBoards } from "@/hooks/useBoards";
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
  const navigate = useNavigate();
  const { user } = useAuth();
  const { workspace } = useWorkspace(workspaceId);
  const { members } = useWorkspaceMembers(workspaceId);
  const { boards, loading, error, reload } = useBoards(workspaceId);

  const currentMember = members.find(
    (member) => getMemberUser(member)?._id === user?._id,
  );
  const canManage = canManageBoards(currentMember?.role);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Board | null>(null);
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Board | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (board: Board) => {
    setEditing(board);
    setName(board.name);
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = boardSchema.safeParse({ name });
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }

    setSaving(true);
    try {
      const response = editing
        ? await boardService.update(workspaceId, editing._id, result.data)
        : await boardService.create(workspaceId, result.data);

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
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link
          to={`/app/workspaces/${workspaceId}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" />
          {workspace?.name ?? "Workspace"}
        </Link>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Boards</h1>
            <p className="mt-1 text-sm text-slate-500">
              Track work across the default workflow columns.
            </p>
          </div>
          {canManage && (
            <Button variant="primary" onClick={openCreate}>
              <span className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                New board
              </span>
            </Button>
          )}
        </div>
      </div>

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm text-red-600">{error}</p>
          <Button variant="secondary" className="mt-3" onClick={reload}>
            <span className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Try again
            </span>
          </Button>
        </div>
      )}

      {!loading && !error && boards.length === 0 && (
        <EmptyState
          icon={KanbanSquare}
          title="No boards yet"
          description="Create a board to start moving work through the pipeline."
          action={
            canManage ? (
              <Button variant="primary" onClick={openCreate}>
                Create board
              </Button>
            ) : undefined
          }
        />
      )}

      {!loading && !error && boards.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {boards.map((board) => (
            <div
              key={board._id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
            >
              <Link
                to={`/app/workspaces/${workspaceId}/boards/${board._id}`}
                className="group flex items-center gap-3"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <KanbanSquare className="w-5 h-5" />
                </span>
                <div>
                  <p className="font-semibold text-slate-900 group-hover:text-indigo-700">
                    {board.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {board.createdAt
                      ? `Created ${new Date(board.createdAt).toLocaleDateString()}`
                      : "Open board"}
                  </p>
                </div>
              </Link>

              {canManage && (
                <div className="mt-4 flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openEdit(board)}
                  >
                    <span className="flex items-center gap-1">
                      <Pencil className="w-3.5 h-3.5" />
                      Rename
                    </span>
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setDeleteTarget(board)}
                  >
                    <span className="flex items-center gap-1">
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </span>
                  </Button>
                </div>
              )}
            </div>
          ))}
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
          <p className="text-xs text-slate-500">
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
