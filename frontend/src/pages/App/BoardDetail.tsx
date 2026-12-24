import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  KanbanSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import CreateBoardModal from "@/components/boards/CreateBoardModal";
import PageHeader from "@/components/common/PageHeader";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import {
  Select as ShadcnSelect,
  SelectContent as ShadcnSelectContent,
  SelectGroup as ShadcnSelectGroup,
  SelectItem as ShadcnSelectItem,
  SelectTrigger as ShadcnSelectTrigger,
  SelectValue as ShadcnSelectValue,
} from "@/components/ui/ShadcnSelect";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import TaskFormModal from "@/components/boards/TaskFormModal";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { useBoard, useBoards } from "@/hooks/useBoards";
import { useBoardTasks } from "@/hooks/useBoardTasks";
import { useProjects } from "@/hooks/useProjects";
import { useWorkspaceMembers } from "@/hooks/useWorkspaceMembers";
import { useWorkspace } from "@/hooks/useWorkspaces";
import {
  filterAndSortTasks,
  hasBoardFilters,
  readBoardFilters,
  writeBoardFilters,
} from "@/lib/boardFilters";
import { boardColumnSchema, boardSchema } from "@/lib/boardValidation";
import {
  readSelectedProjectId,
  writeSelectedBoardId,
  writeSelectedProjectId,
} from "@/lib/boardProjectStorage";
import { canManageBoards } from "@/lib/roles";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { boardColumnService, boardService } from "@/services/board.service";
import { taskService } from "@/services/task.service";
import {
  BOARD_COLUMN_STATUSES,
  columnStatusLabels,
  type BoardColumn,
  type BoardColumnStatus,
} from "@/types/board";
import {
  priorityLabels,
  TASK_PRIORITIES,
  type Task,
  type TaskPriority,
  type UpdateTaskPayload,
} from "@/types/task";
import { getMemberUser } from "@/types/workspace";

const statusTone: Record<BoardColumnStatus, string> = {
  backlog: "bg-muted/50",
  task: "bg-ink/35",
  inProgress: "bg-amber",
  QA: "bg-plum",
  completed: "bg-pine",
};

const priorityTone: Record<TaskPriority, string> = {
  low: "bg-muted/50",
  medium: "bg-ink/35",
  high: "bg-amber",
  urgent: "bg-danger",
};

const BoardDetail = () => {
  const { workspaceId = "", boardId = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { workspace } = useWorkspace(workspaceId);
  const { members } = useWorkspaceMembers(workspaceId);
  const { projects } = useProjects(workspaceId);
  const { boards: workspaceBoards, loading: boardsLoading } =
    useBoards(workspaceId);
  const { board, loading, error, errorStatus, reload } = useBoard(
    workspaceId,
    boardId,
  );

  const currentMember = members.find(
    (member) => getMemberUser(member)?._id === user?._id,
  );
  const canManage = canManageBoards(currentMember?.role);
  const filters = readBoardFilters(searchParams);

  const updateFilters = (changes: Partial<typeof filters>) => {
    setSearchParams(writeBoardFilters({ ...filters, ...changes }), {
      replace: true,
    });
  };
  const {
    tasks,
    loading: tasksLoading,
    error: tasksError,
    errorStatus: tasksErrorStatus,
    reload: reloadTasks,
    setTasks: setBoardTasks,
  } = useBoardTasks(workspaceId, boardId, true);

  const [renameOpen, setRenameOpen] = useState(false);
  const [boardName, setBoardName] = useState("");
  const [boardProjectId, setBoardProjectId] = useState("");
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

  const [createOpen, setCreateOpen] = useState(false);
  const [createProjectId, setCreateProjectId] = useState("");
  const [projectOverride, setProjectOverride] = useState<{
    boardId: string;
    projectId: string;
  } | null>(null);

  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null);

  const [taskModal, setTaskModal] = useState<{
    task: Task | null;
    columnId: string;
  } | null>(null);

  const refreshBoardAndTasks = async () => {
    await Promise.all([reload(), reloadTasks()]);
  };

  const openCreateBoard = (projectId: string) => {
    setCreateProjectId(projectId);
    setCreateOpen(true);
  };

  useEffect(() => {
    if (!board) {
      return;
    }
    const projectId =
      (projectOverride?.boardId === boardId
        ? projectOverride.projectId
        : undefined) ??
      (board.projectId && projects.some((item) => item._id === board.projectId)
        ? board.projectId
        : (projects[0]?._id ?? ""));
    writeSelectedProjectId(workspaceId, projectId);
    writeSelectedBoardId(workspaceId, board._id);
  }, [board, boardId, projectOverride, projects, workspaceId]);

  const handleProjectSelect = (projectId: string) => {
    setProjectOverride({ boardId, projectId });
    writeSelectedProjectId(workspaceId, projectId);
  };

  const handleBoardSelect = (nextBoardId: string) => {
    const target = workspaceBoards.find((item) => item._id === nextBoardId);
    if (!target) {
      return;
    }
    writeSelectedProjectId(workspaceId, target.projectId ?? activeProject);
    writeSelectedBoardId(workspaceId, nextBoardId);
    setProjectOverride(null);
    navigate(`/app/workspaces/${workspaceId}/boards/${nextBoardId}`);
  };

  const handleTaskDrop = async (targetColumnId: string, targetIndex: number) => {
    const taskId = draggedTaskId;
    setDraggedTaskId(null);
    setDragOverColumnId(null);

    if (!taskId || !board) {
      return;
    }

    const currentTasks = tasks;
    const source = currentTasks.find((task) => task._id === taskId);
    const targetColumn = board.columns.find(
      (column) => column._id === targetColumnId,
    );
    if (!source || !targetColumn) {
      return;
    }

    const sourceColumnId = source.columnId;
    const sortByPosition = (a: Task, b: Task) => a.position - b.position;
    const sourceTasks = currentTasks
      .filter((task) => task.columnId === sourceColumnId && task._id !== taskId)
      .sort(sortByPosition);
    const targetTasks =
      sourceColumnId === targetColumnId
        ? sourceTasks
        : currentTasks
            .filter(
              (task) => task.columnId === targetColumnId && task._id !== taskId,
            )
            .sort(sortByPosition);

    const insertIndex = Math.max(0, Math.min(targetIndex, targetTasks.length));
    const movedTask: Task = {
      ...source,
      columnId: targetColumnId,
      status: targetColumn.status,
      position: insertIndex,
    };
    const reindexedTarget = [...targetTasks];
    reindexedTarget.splice(insertIndex, 0, movedTask);
    const orderedTarget = reindexedTarget.map((task, position) => ({
      ...task,
      position,
    }));

    const untouched = currentTasks.filter(
      (task) =>
        task.columnId !== sourceColumnId && task.columnId !== targetColumnId,
    );
    const orderedSource =
      sourceColumnId === targetColumnId
        ? []
        : sourceTasks.map((task, position) => ({ ...task, position }));

    setBoardTasks([...untouched, ...orderedSource, ...orderedTarget]);

    try {
      const response = await taskService.update(workspaceId, boardId, taskId, {
        columnId: targetColumnId,
        position: insertIndex,
      });
      if (!response.success) {
        toast.error(response.message);
        void reloadTasks();
        return;
      }
      void refreshBoardAndTasks();
    } catch (moveError) {
      void reloadTasks();
      toast.error(
        moveError instanceof Error
          ? moveError.message
          : "Task could not be moved",
      );
    }
  };

  const handleOptimisticSave = (
    savedTask: Task,
    changes: UpdateTaskPayload,
  ) => {
    const targetColumn = board?.columns.find(
      (column) => column._id === changes.columnId,
    );
    setBoardTasks(
      tasks.map((task) =>
        task._id === savedTask._id
          ? { ...task, ...changes, status: targetColumn?.status ?? task.status }
          : task,
      ),
    );
  };

  const handleOptimisticDelete = (taskId: string) => {
    setBoardTasks(tasks.filter((task) => task._id !== taskId));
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
    setBoardProjectId(board.projectId ?? "");
    setBoardErrors({});
    setRenameOpen(true);
  };

  const handleRename = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!board) {
      return;
    }

    const result = boardSchema.safeParse({
      name: boardName,
      ...(boardProjectId ? {projectId: boardProjectId} : {}),
    });
    if (!result.success) {
      setBoardErrors(toFieldErrors(result.error));
      return;
    }

    setSavingBoard(true);
    try {
      const response = await boardService.update(workspaceId, board._id, {
        name: result.data.name,
        projectId: result.data.projectId ?? null,
      });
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
      <div className="mx-auto max-w-[1400px]">
        <div className="mb-6 space-y-3">
          <div className="h-3 w-40 animate-pulse rounded bg-line" />
          <div className="h-9 w-64 animate-pulse rounded bg-line/70" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded bg-line/60" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[0, 1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="space-y-2 rounded-xl border border-line bg-surface p-3"
            >
              <div className="h-4 w-24 animate-pulse rounded bg-line" />
              {[0, 1].map((card) => (
                <div
                  key={card}
                  className="h-20 animate-pulse rounded-lg bg-line/60"
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !board) {
    return (
      <div className="mx-auto max-w-4xl">
        <ErrorState
          message={error ?? "Board not found"}
          status={errorStatus}
          onRetry={reload}
          action={
            <Link
              to={`/app/workspaces/${workspaceId}/boards`}
              className="inline-flex items-center gap-2 text-sm font-medium text-pine hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to boards
            </Link>
          }
        />
      </div>
    );
  }

  const totalCards = board.columns.reduce(
    (total, column) => total + column.cards.length,
    0,
  );
  const visibleTasks = filterAndSortTasks(tasks, filters, user?._id);
  const filtersActive = hasBoardFilters(filters);
  const projectOptions = [
    ...projects.map((project) => ({
      value: project._id,
      label: project.name,
    })),
    ...(board.projectId &&
    !projects.some((project) => project._id === board.projectId)
      ? [{ value: board.projectId, label: "Linked project" }]
      : []),
  ];
  const storedProject = readSelectedProjectId(workspaceId);
  const activeProject =
    (projectOverride?.boardId === boardId ? projectOverride.projectId : "") ||
    (board.projectId && projects.some((item) => item._id === board.projectId)
      ? board.projectId
      : projects.some((item) => item._id === storedProject)
        ? storedProject
        : (projects[0]?._id ?? ""));
  const boardOptions = workspaceBoards
    .filter((item) => item.projectId === activeProject)
    .map((item) => ({ value: item._id, label: item.name }));
  const activeBoardId = boardOptions.some((item) => item.value === board._id)
    ? board._id
    : "";

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        breadcrumb={{
          label: workspace?.name ?? "Workspace",
          to: `/app/workspaces/${workspaceId}`,
        }}
        title={board.name}
        description="Follow each card through the delivery stages. Open a card to edit its details."
        meta={
          <>
            <Badge variant="neutral">{board.columns.length} columns</Badge>
            <Badge variant="neutral">{totalCards} tasks</Badge>
            {board.projectId && (
              <Badge variant="info">
                {projects.find((project) => project._id === board.projectId)?.name ??
                  "Linked project"}
              </Badge>
            )}
          </>
        }
        actions={
          <>
            {canManage && (
              <>
                <Button variant="secondary" onClick={openRename}>
                  <Pencil className="h-4 w-4" />
                  Rename
                </Button>
                <Button
                  variant="ghost"
                  className="text-danger hover:bg-danger-tint hover:text-danger"
                  onClick={() => setDeleteBoardOpen(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete board
                </Button>
              </>
            )}
          </>
        }
      />

      <section className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface px-4 py-3">
        <div className="w-56 max-w-full">
          <label
            htmlFor="board-project-select"
            className="mb-1.5 block text-[13px] font-medium text-ink-soft"
          >
            Project
          </label>
          <ShadcnSelect
            value={activeProject}
            onValueChange={handleProjectSelect}
            disabled={boardsLoading}
          >
            <ShadcnSelectTrigger
              id="board-project-select"
              className="w-full bg-surface shadow-card"
            >
              <ShadcnSelectValue placeholder="Select project" />
            </ShadcnSelectTrigger>
            <ShadcnSelectContent>
              <ShadcnSelectGroup>
                {projectOptions.map((option) => (
                  <ShadcnSelectItem key={option.value} value={option.value}>
                    {option.label}
                  </ShadcnSelectItem>
                ))}
              </ShadcnSelectGroup>
            </ShadcnSelectContent>
          </ShadcnSelect>
        </div>

        <div className="w-56 max-w-full">
          <label
            htmlFor="board-select"
            className="mb-1.5 block text-[13px] font-medium text-ink-soft"
          >
            Board
          </label>
          <ShadcnSelect
            value={activeBoardId}
            onValueChange={handleBoardSelect}
            disabled={boardsLoading || boardOptions.length === 0}
          >
            <ShadcnSelectTrigger
              id="board-select"
              className="w-full bg-surface shadow-card"
            >
              <ShadcnSelectValue placeholder="Select board" />
            </ShadcnSelectTrigger>
            <ShadcnSelectContent>
              <ShadcnSelectGroup>
                {boardOptions.map((option) => (
                  <ShadcnSelectItem key={option.value} value={option.value}>
                    {option.label}
                  </ShadcnSelectItem>
                ))}
              </ShadcnSelectGroup>
            </ShadcnSelectContent>
          </ShadcnSelect>
        </div>

        {canManage && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openCreateBoard(activeProject)}
          >
            <Plus className="h-4 w-4" />
            Create new board
          </Button>
        )}
      </section>

      {tasksError && (
        <div className="mb-5">
          <ErrorState
            message={tasksError}
            status={tasksErrorStatus}
            onRetry={reloadTasks}
            retryLabel="Reload tasks"
          />
        </div>
      )}

      <section className="mb-5 rounded-xl border border-line bg-surface px-4 py-3">
        <div className="grid gap-3 md:grid-cols-[1fr_180px_160px_auto] md:items-end">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
            />
            <Input
              id="board-task-search"
              label="Search tasks"
              type="search"
              placeholder="Search task titles"
              value={filters.search}
              onChange={(event) => updateFilters({ search: event.target.value })}
              className="pl-9"
              hideLabel
            />
          </div>

          <Select
            id="board-assignee-filter"
            label="Filter by assignee"
            value={filters.assignee}
            onChange={(event) => updateFilters({ assignee: event.target.value })}
            hideLabel
          >
            <option value="">All assignees</option>
            {members.map((member) => {
              const memberUser = getMemberUser(member);
              if (!memberUser) {
                return null;
              }
              return (
                <option key={memberUser._id} value={memberUser._id}>
                  {memberUser.fullName}
                </option>
              );
            })}
          </Select>

          <Select
            id="board-priority-filter"
            label="Filter by priority"
            value={filters.priority}
            onChange={(event) => updateFilters({ priority: event.target.value })}
            hideLabel
          >
            <option value="">All priorities</option>
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priorityLabels[priority]}
              </option>
            ))}
          </Select>

          <div className="flex items-center gap-2">
            <Button
              variant={filters.mine ? "primary" : "secondary"}
              size="sm"
              aria-pressed={filters.mine}
              onClick={() => updateFilters({ mine: !filters.mine })}
            >
              My tasks
            </Button>
            <Select
              id="board-task-sort"
              label="Sort tasks"
              value={filters.sort}
              onChange={(event) =>
                updateFilters({ sort: event.target.value as typeof filters.sort })
              }
              className="w-32"
              hideLabel
            >
              <option value="position">Board order</option>
              <option value="priority">Priority</option>
              <option value="dueDate">Due date</option>
            </Select>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
          <span>
            Showing {visibleTasks.length} of {tasks.length} tasks
          </span>
          {filtersActive && (
            <button
              type="button"
              onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}
              className="font-medium text-pine hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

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
        <div className="kanban-scroll flex gap-3 overflow-x-auto pb-4">
          {board.columns.map((column, index) => {
            const columnTasks = visibleTasks.filter(
              (task) => task.columnId === column._id,
            );

            return (
              <section
                key={column._id}
                className="flex w-[292px] shrink-0 flex-col rounded-xl border border-line bg-surface"
              >
                <header className="flex items-center gap-2 border-b border-line px-3 py-2.5">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusTone[column.status]}`}
                  />
                  <h2 className="truncate text-[13px] font-semibold text-ink">
                    {column.title}
                  </h2>
                  <span className="tabular rounded bg-canvas px-1.5 py-0.5 text-[11px] text-muted">
                    {columnTasks.length}
                  </span>

                  {canManage && (
                    <div className="ml-auto flex items-center gap-0.5">
                      <button
                        type="button"
                        aria-label={`Move ${column.title} left`}
                        className="rounded p-1 text-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-30"
                        disabled={moving || index === 0}
                        onClick={() => handleMove(index, -1)}
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${column.title} right`}
                        className="rounded p-1 text-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-30"
                        disabled={moving || index === board.columns.length - 1}
                        onClick={() => handleMove(index, 1)}
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </header>

                <div
                  onDragOver={(event) => {
                    if (!filtersActive) {
                      event.preventDefault();
                      setDragOverColumnId(column._id);
                    }
                  }}
                  onDragLeave={() => setDragOverColumnId(null)}
                  onDrop={(event) => {
                    if (!filtersActive) {
                      event.preventDefault();
                      void handleTaskDrop(column._id, columnTasks.length);
                    }
                  }}
                  className={`flex-1 space-y-2 bg-canvas/40 px-2 py-2 transition-shadow ${
                    dragOverColumnId === column._id
                      ? "ring-2 ring-inset ring-pine/30"
                      : ""
                  }`}
                >
                  {tasksLoading && (
                    <>
                      <div className="h-16 animate-pulse rounded-md bg-canvas" />
                      <div className="h-16 animate-pulse rounded-md bg-canvas" />
                    </>
                  )}

                  {!tasksLoading && columnTasks.length === 0 && (
                    <p className="rounded-md border border-dashed border-line px-3 py-6 text-center text-[11px] text-muted">
                      No cards in this stage
                    </p>
                  )}

                  {columnTasks.map((task, cardIndex) => {
                    const assigneeName = getAssigneeName(task.assignee);
                    const overdue = task.dueDate
                      ? new Date(task.dueDate).getTime() < Date.now()
                      : false;

                    return (
                      <button
                        key={task._id}
                        type="button"
                        draggable={!filtersActive}
                        onDragStart={(event) => {
                          setDraggedTaskId(task._id);
                          if (event.dataTransfer) {
                            event.dataTransfer.setData("text/plain", task._id);
                            event.dataTransfer.effectAllowed = "move";
                          }
                        }}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverColumnId(null);
                        }}
                        onDragOver={(event) => {
                          if (!filtersActive) {
                            event.preventDefault();
                            event.stopPropagation();
                            setDragOverColumnId(column._id);
                          }
                        }}
                        onDrop={(event) => {
                          if (!filtersActive) {
                            event.preventDefault();
                            event.stopPropagation();
                            void handleTaskDrop(column._id, cardIndex);
                          }
                        }}
                        onClick={() =>
                          setTaskModal({ task, columnId: column._id })
                        }
                        className={`group w-full rounded-lg border border-line bg-surface p-2.5 text-left transition-colors hover:border-pine/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/25 ${
                          !filtersActive ? "cursor-grab active:cursor-grabbing" : ""
                        } ${draggedTaskId === task._id ? "opacity-50" : ""}`}
                      >
                        <div className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${priorityTone[task.priority]}`}
                          />
                          <p className="text-[13px] leading-snug font-medium text-ink">
                            {task.title}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          {assigneeName ? (
                            <span className="flex min-w-0 items-center gap-1.5">
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-pine-tint text-[10px] font-semibold text-pine">
                                {assigneeName.charAt(0).toUpperCase()}
                              </span>
                              <span className="truncate text-[11px] text-ink-soft">
                                {assigneeName}
                              </span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-muted">
                              Unassigned
                            </span>
                          )}

                          {task.dueDate && (
                            <span
                              className={`tabular shrink-0 text-[11px] ${
                                overdue ? "text-danger" : "text-muted"
                              }`}
                            >
                              {new Date(task.dueDate).toLocaleDateString(
                                undefined,
                                { month: "short", day: "numeric" },
                              )}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}

                  {canManage && (
                    <button
                      type="button"
                      onClick={() =>
                        setTaskModal({ task: null, columnId: column._id })
                      }
                      className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-line py-2 text-[12px] font-medium text-muted transition-colors hover:border-pine/40 hover:text-pine"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add task
                    </button>
                  )}
                </div>

                {canManage && (
                  <footer className="flex items-center justify-end gap-0.5 border-t border-line px-2 py-1.5">
                    <button
                      type="button"
                      aria-label={`Rename ${column.title}`}
                      className="rounded p-1.5 text-muted transition-colors hover:bg-canvas hover:text-ink"
                      onClick={() => openRenameColumn(column)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${column.title}`}
                      className="rounded p-1.5 text-muted transition-colors hover:bg-danger-tint hover:text-danger"
                      onClick={() => setDeleteColumn(column)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </footer>
                )}
              </section>
            );
          })}

          {canManage && availableStatuses.length > 0 && (
            <button
              type="button"
              onClick={openCreateColumn}
              className="flex min-h-44 w-[292px] shrink-0 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line text-[13px] font-medium text-muted transition-colors hover:border-pine/40 hover:text-pine"
            >
              <Plus className="h-5 w-5" />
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
          <Select
            id="rename-board-project"
            label="Project"
            value={boardProjectId}
            onChange={(event) => setBoardProjectId(event.target.value)}
          >
            <option value="">No project</option>
            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.name}
              </option>
            ))}
          </Select>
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
          <p className="text-xs text-muted">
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
          canManage={canManage}
          currentUserId={user?._id}
          onOptimisticSave={handleOptimisticSave}
          onOptimisticDelete={handleOptimisticDelete}
          onSaved={refreshBoardAndTasks}
          onClose={() => setTaskModal(null)}
        />
      )}

      <CreateBoardModal
        key={createOpen ? `create-${createProjectId}` : "create-closed"}
        open={createOpen}
        workspaceId={workspaceId}
        projects={projects}
        defaultProjectId={createProjectId}
        onClose={() => setCreateOpen(false)}
        onCreated={(boardId) =>
          navigate(`/app/workspaces/${workspaceId}/boards/${boardId}`)
        }
      />
    </div>
  );
};

export default BoardDetail;
