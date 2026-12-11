import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  KanbanSquare,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import TaskFormModal from "@/components/boards/TaskFormModal";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { useBoard } from "@/hooks/useBoards";
import { useBoardTasks } from "@/hooks/useBoardTasks";
import { useWorkspaceMembers } from "@/hooks/useWorkspaceMembers";
import { useWorkspace } from "@/hooks/useWorkspaces";
import { boardColumnSchema, boardSchema } from "@/lib/boardValidation";
import { canManageBoards } from "@/lib/roles";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { boardColumnService, boardService } from "@/services/board.service";
import {
  BOARD_COLUMN_STATUSES,
  columnStatusLabels,
  type BoardColumn,
  type BoardColumnStatus,
} from "@/types/board";
import { priorityLabels, priorityVariants, type Task } from "@/types/task";
import { getMemberUser } from "@/types/workspace";

const BoardDetail = () => {
  const { workspaceId = "", boardId = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { workspace } = useWorkspace(workspaceId);
  const { members } = useWorkspaceMembers(workspaceId);
  const { board, loading, error, reload } = useBoard(workspaceId, boardId);

  const currentMember = members.find(
    (member) => getMemberUser(member)?._id === user?._id,
  );
  const canManage = canManageBoards(currentMember?.role);
  const {
    tasks,
    loading: tasksLoading,
    error: tasksError,
    reload: reloadTasks,
  } = useBoardTasks(workspaceId, boardId, canManage);

  const [renameOpen, setRenameOpen] = useState(false);
  const [boardName, setBoardName] = useState("");
  const [boardErrors, setBoardErrors] = useState<FieldErrors>({});
  const [savingBoard, setSavingBoard] = useState(false);

  const [deleteBoardOpen, setDeleteBoardOpen] = useState(false);
  const [deletingBoard, setDeletingBoard] = useState(false);

  const [columnOpen, setColumnOpen] = useState(false);
  const [editingColumn, setEditingColumn] = useState<BoardColumn | null>(null);
  const [columnForm, setColumnForm] = useState<{
    title: string;
    status: BoardColumnStatus;
  }>({ title: "", status: "backlog" });
  const [columnErrors, setColumnErrors] = useState<FieldErrors>({});
  const [savingColumn, setSavingColumn] = useState(false);

  const [deleteColumn, setDeleteColumn] = useState<BoardColumn | null>(null);
  const [deletingColumn, setDeletingColumn] = useState(false);

  const [moving, setMoving] = useState(false);

  const [taskModal, setTaskModal] = useState<{
    task: Task | null;
    columnId: string;
  } | null>(null);

  const refreshBoardAndTasks = async () => {
    await Promise.all([reload(), reloadTasks()]);
  };

  const getAssigneeName = (assignee?: string | null): string | null => {
    if (!assignee) {
      return null;
    }

    const member = members.find(
      (workspaceMember) => getMemberUser(workspaceMember)?._id === assignee,
    );

    if (!member) {
      return null;
    }

    return getMemberUser(member)?.fullName ?? null;
  };

  const usedStatuses = new Set(
    board?.columns.map((column) => column.status) ?? [],
  );
  const availableStatuses = BOARD_COLUMN_STATUSES.filter(
    (status) => !usedStatuses.has(status),
  );

  const openRename = () => {
    if (!board) {
      return;
    }
    setBoardName(board.name);
    setBoardErrors({});
    setRenameOpen(true);
  };

  const handleRename = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!board) {
      return;
    }

    const result = boardSchema.safeParse({ name: boardName });
    if (!result.success) {
      setBoardErrors(toFieldErrors(result.error));
      return;
    }

    setSavingBoard(true);
    try {
      const response = await boardService.update(workspaceId, board._id, result.data);
      if (!response.success) {
        toast.error(response.message);
        return;
      }
      toast.success("Board updated");
      setRenameOpen(false);
      await reload();
    } catch (renameError) {
      toast.error(
        renameError instanceof Error
          ? renameError.message
          : "Board could not be updated",
      );
    } finally {
      setSavingBoard(false);
    }
  };

  const handleDeleteBoard = async () => {
    if (!board) {
      return;
    }

    setDeletingBoard(true);
    try {
      await boardService.remove(workspaceId, board._id);
      toast.success("Board deleted");
      navigate(`/app/workspaces/${workspaceId}/boards`, { replace: true });
    } catch (deleteError) {
      toast.error(
        deleteError instanceof Error
          ? deleteError.message
          : "Board could not be deleted",
      );
    } finally {
      setDeletingBoard(false);
    }
  };

  const openCreateColumn = () => {
    setEditingColumn(null);
    setColumnForm({
      title: availableStatuses[0] ? columnStatusLabels[availableStatuses[0]] : "",
      status: availableStatuses[0] ?? "backlog",
    });
    setColumnErrors({});
    setColumnOpen(true);
  };

  const openRenameColumn = (column: BoardColumn) => {
    setEditingColumn(column);
    setColumnForm({ title: column.title, status: column.status });
    setColumnErrors({});
    setColumnOpen(true);
  };

  const handleColumnSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!board) {
      return;
    }

    const result = boardColumnSchema.safeParse(columnForm);
    if (!result.success) {
      setColumnErrors(toFieldErrors(result.error));
      return;
    }

    setSavingColumn(true);
    try {
      const response = editingColumn
        ? await boardColumnService.update(
            workspaceId,
            board._id,
            editingColumn._id,
            result.data,
          )
        : await boardColumnService.create(workspaceId, board._id, result.data);

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success(editingColumn ? "Column updated" : "Column added");
      setColumnOpen(false);
      await reload();
    } catch (columnError) {
      toast.error(
        columnError instanceof Error
          ? columnError.message
          : "Column could not be saved",
      );
    } finally {
      setSavingColumn(false);
    }
  };

  const handleDeleteColumn = async () => {
    if (!board || !deleteColumn) {
      return;
    }

    setDeletingColumn(true);
    try {
      await boardColumnService.remove(workspaceId, board._id, deleteColumn._id);
      toast.success("Column deleted");
      setDeleteColumn(null);
      await reload();
    } catch (columnError) {
      toast.error(
        columnError instanceof Error
          ? columnError.message
          : "Column could not be deleted",
      );
    } finally {
      setDeletingColumn(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (!board) {
      return;
    }

    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= board.columns.length) {
      return;
    }

    const columnIds = board.columns.map((column) => column._id);
    [columnIds[index], columnIds[targetIndex]] = [
      columnIds[targetIndex],
      columnIds[index],
    ];

    setMoving(true);
    try {
      const response = await boardColumnService.reorder(
        workspaceId,
        board._id,
        columnIds,
      );
      if (!response.success) {
        toast.error(response.message);
        return;
      }
      await reload();
    } catch (moveError) {
      toast.error(
        moveError instanceof Error
          ? moveError.message
          : "Columns could not be reordered",
      );
    } finally {
      setMoving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl">
        <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (error || !board) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm text-red-600">{error ?? "Board not found"}</p>
          <div className="mt-3 flex items-center gap-3">
            <Button variant="secondary" onClick={reload}>
              <span className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4" />
                Try again
              </span>
            </Button>
            <Link
              to={`/app/workspaces/${workspaceId}/boards`}
              className="inline-flex items-center gap-2 text-sm font-medium text-red-700 hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to boards
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <Link
          to={`/app/workspaces/${workspaceId}/boards`}
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" />
          {workspace?.name ?? "Workspace"} boards
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <KanbanSquare className="w-6 h-6" />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                {board.name}
              </h1>
              <p className="text-sm text-slate-500">
                {board.columns.length} columns
              </p>
            </div>
          </div>

          {canManage && (
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={openRename}>
                <span className="flex items-center gap-2">
                  <Pencil className="w-4 h-4" />
                  Rename
                </span>
              </Button>
              <Button variant="danger" onClick={() => setDeleteBoardOpen(true)}>
                <span className="flex items-center gap-2">
                  <Trash2 className="w-4 h-4" />
                  Delete board
                </span>
              </Button>
            </div>
          )}
        </div>
      </div>

      {!canManage && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-600">
            Your workspace role can view boards but cannot access task details.
            Ask an owner or admin for a board management role.
          </p>
        </div>
      )}

      {canManage && tasksError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm text-red-600">{tasksError}</p>
          <Button variant="secondary" className="mt-3" onClick={reloadTasks}>
            <span className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Reload tasks
            </span>
          </Button>
        </div>
      )}

      {board.columns.length === 0 ? (
        <EmptyState
          icon={KanbanSquare}
          title="No columns on this board"
          description="Add a workflow column to start placing tasks."
          action={
            canManage && availableStatuses.length > 0 ? (
              <Button variant="primary" onClick={openCreateColumn}>
                Add column
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-2">
          {board.columns.map((column, index) => {
            const columnTasks = tasks
              .filter((task) => task.columnId === column._id)
              .sort((a, b) => a.position - b.position);

            return (
            <section
              key={column._id}
              className="flex w-72 shrink-0 flex-col rounded-xl border border-slate-200 bg-slate-50"
            >
              <header className="flex items-start justify-between gap-2 border-b border-slate-200 px-4 py-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    {column.title}
                  </h2>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant="info">
                      {columnStatusLabels[column.status]}
                    </Badge>
                    <span className="text-xs text-slate-500">
                      {column.cards.length} card
                      {column.cards.length === 1 ? "" : "s"}
                    </span>
                  </div>
                </div>
                {canManage && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Move ${column.title} left`}
                      className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-600 disabled:opacity-40"
                      disabled={moving || index === 0}
                      onClick={() => handleMove(index, -1)}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${column.title} right`}
                      className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-600 disabled:opacity-40"
                      disabled={moving || index === board.columns.length - 1}
                      onClick={() => handleMove(index, 1)}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </header>

              <div className="flex-1 space-y-2 px-3 py-3">
                {tasksLoading && (
                  <div className="h-16 animate-pulse rounded-lg bg-slate-200" />
                )}

                {!tasksLoading && columnTasks.length === 0 && (
                  <p className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-400">
                    No tasks yet
                  </p>
                )}

                {columnTasks.map((task) => {
                  const assigneeName = getAssigneeName(task.assignee);
                  return (
                    <button
                      key={task._id}
                      type="button"
                      onClick={() => setTaskModal({ task, columnId: column._id })}
                      className="w-full rounded-lg border border-slate-200 bg-white p-3 text-left transition-colors hover:border-emerald-300"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-slate-800">
                          {task.title}
                        </p>
                        <Badge variant={priorityVariants[task.priority]}>
                          {priorityLabels[task.priority]}
                        </Badge>
                      </div>
                      {(assigneeName || task.dueDate) && (
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          {assigneeName && <span>{assigneeName}</span>}
                          {task.dueDate && (
                            <span>
                              Due{" "}
                              {new Date(task.dueDate).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}

                {canManage && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() =>
                      setTaskModal({ task: null, columnId: column._id })
                    }
                  >
                    <span className="flex items-center gap-1">
                      <Plus className="w-3.5 h-3.5" />
                      Add task
                    </span>
                  </Button>
                )}
              </div>

              {canManage && (
                <footer className="flex items-center justify-between gap-2 border-t border-slate-200 px-3 py-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openRenameColumn(column)}
                  >
                    <span className="flex items-center gap-1">
                      <Pencil className="w-3.5 h-3.5" />
                      Rename
                    </span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteColumn(column)}
                  >
                    <span className="flex items-center gap-1 text-red-600">
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </span>
                  </Button>
                </footer>
              )}
            </section>
            );
          })}

          {canManage && availableStatuses.length > 0 && (
            <button
              type="button"
              onClick={openCreateColumn}
              className="flex h-32 w-72 shrink-0 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 text-sm font-medium text-slate-500 transition-colors hover:border-emerald-300 hover:text-emerald-700"
            >
              <Plus className="w-5 h-5" />
              Add column
            </button>
          )}
        </div>
      )}

      <Modal
        open={renameOpen}
        title="Rename board"
        onClose={() => setRenameOpen(false)}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setRenameOpen(false)}
              disabled={savingBoard}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="rename-board-form"
              disabled={savingBoard}
            >
              {savingBoard ? "Saving..." : "Save changes"}
            </Button>
          </>
        }
      >
        <form id="rename-board-form" onSubmit={handleRename} noValidate>
          <Input
            id="rename-board-name"
            label="Board name"
            value={boardName}
            onChange={(event) => {
              setBoardName(event.target.value);
              setBoardErrors((prev) => {
                const next = { ...prev };
                delete next.name;
                return next;
              });
            }}
            error={boardErrors.name}
            required
          />
        </form>
      </Modal>

      <Modal
        open={columnOpen}
        title={editingColumn ? "Edit column" : "Add column"}
        onClose={() => setColumnOpen(false)}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setColumnOpen(false)}
              disabled={savingColumn}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="column-form"
              disabled={savingColumn}
            >
              {savingColumn ? "Saving..." : editingColumn ? "Save changes" : "Add column"}
            </Button>
          </>
        }
      >
        <form id="column-form" onSubmit={handleColumnSubmit} noValidate>
          <Input
            id="column-title"
            label="Title"
            value={columnForm.title}
            onChange={(event) => {
              setColumnForm((prev) => ({ ...prev, title: event.target.value }));
              setColumnErrors((prev) => {
                const next = { ...prev };
                delete next.title;
                return next;
              });
            }}
            error={columnErrors.title}
            required
          />
          <Select
            id="column-status"
            label="Status"
            value={columnForm.status}
            disabled={Boolean(editingColumn)}
            onChange={(event) =>
              setColumnForm((prev) => ({
                ...prev,
                status: event.target.value as BoardColumnStatus,
              }))
            }
          >
            {(editingColumn
              ? BOARD_COLUMN_STATUSES
              : availableStatuses
            ).map((status) => (
              <option key={status} value={status}>
                {columnStatusLabels[status]}
              </option>
            ))}
          </Select>
          <p className="text-xs text-slate-500">
            Each workflow status can appear once per board.
          </p>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteBoardOpen}
        title="Delete board"
        message={`Delete "${board.name}" and its columns? Boards with cards cannot be deleted.`}
        confirmLabel="Delete board"
        loading={deletingBoard}
        onConfirm={handleDeleteBoard}
        onClose={() => setDeleteBoardOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteColumn)}
        title="Delete column"
        message={`Delete "${deleteColumn?.title ?? "this column"}"? Columns with cards cannot be deleted.`}
        confirmLabel="Delete column"
        loading={deletingColumn}
        onConfirm={handleDeleteColumn}
        onClose={() => setDeleteColumn(null)}
      />

      {taskModal && (
        <TaskFormModal
          key={`${taskModal.task?._id ?? "new"}-${taskModal.columnId}`}
          workspaceId={workspaceId}
          boardId={board._id}
          columns={board.columns}
          members={members}
          task={taskModal.task}
          defaultColumnId={taskModal.columnId}
          onSaved={refreshBoardAndTasks}
          onClose={() => setTaskModal(null)}
        />
      )}
    </div>
  );
};

export default BoardDetail;
