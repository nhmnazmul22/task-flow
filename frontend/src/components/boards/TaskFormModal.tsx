import { useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import { toast } from "@/components/ui/Toast";
import { taskSchema } from "@/lib/taskValidation";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { taskService } from "@/services/task.service";
import { columnStatusLabels, type BoardColumn } from "@/types/board";
import {
  priorityLabels,
  priorityVariants,
  TASK_PRIORITIES,
  type Task,
  type TaskPriority,
  type UpdateTaskPayload,
} from "@/types/task";
import { getMemberUser, type WorkspaceMember } from "@/types/workspace";

const formatDateTime = (value?: string): string => {
  if (!value) {
    return "Unknown";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

type TaskFormModalProps = {
  workspaceId: string;
  boardId: string;
  columns: BoardColumn[];
  members: WorkspaceMember[];
  task: Task | null;
  defaultColumnId: string;
  canManage: boolean;
  currentUserId?: string;
  onOptimisticSave?: (task: Task, changes: UpdateTaskPayload) => void;
  onOptimisticDelete?: (taskId: string) => void;
  onSaved: () => Promise<void> | void;
  onClose: () => void;
};

const TaskFormModal = ({
  workspaceId,
  boardId,
  columns,
  members,
  task,
  defaultColumnId,
  canManage,
  currentUserId,
  onOptimisticSave,
  onOptimisticDelete,
  onSaved,
  onClose,
}: TaskFormModalProps) => {
  const canEditDetails =
    canManage ||
    Boolean(task && task.assignee && task.assignee === currentUserId);
  const [form, setForm] = useState({
    title: task?.title ?? "",
    description: task?.description ?? "",
    columnId: task?.columnId ?? defaultColumnId,
    priority: (task?.priority ?? "medium") as TaskPriority,
    assignee: task?.assignee ?? "",
    dueDate: task?.dueDate ? task.dueDate.slice(0, 10) : "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const assignableMembers = members
    .map((member) => getMemberUser(member))
    .filter((member): member is NonNullable<typeof member> => Boolean(member));

  const assigneeName =
    assignableMembers.find((member) => member._id === form.assignee)?.fullName ??
    "Unassigned";
  const statusColumn = columns.find((column) => column._id === form.columnId);
  const createdByMember = members.find(
    (member) => getMemberUser(member)?._id === task?.createdBy,
  );
  const createdByUser = createdByMember ? getMemberUser(createdByMember) : null;
  const createdByName = createdByUser?.fullName ?? "Unknown";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = taskSchema.safeParse(form);
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }

    const payload = {
      title: result.data.title,
      description: result.data.description || undefined,
      columnId: result.data.columnId,
      priority: result.data.priority,
      assignee: result.data.assignee || undefined,
      dueDate: result.data.dueDate || undefined,
    };
    const updatePayload: UpdateTaskPayload = canEditDetails
      ? payload
      : { columnId: payload.columnId };

    if (task) {
      onOptimisticSave?.(task, updatePayload);
      onClose();
    } else {
      setSaving(true);
    }

    try {
      const response = task
        ? await taskService.update(workspaceId, boardId, task._id, updatePayload)
        : await taskService.create(workspaceId, boardId, payload);

      if (!response.success) {
        toast.error(response.message);
        await onSaved();
        return;
      }

      toast.success(task ? "Task updated" : "Task created");
      await onSaved();
      onClose();
    } catch (saveError) {
      await onSaved();
      toast.error(
        saveError instanceof Error
          ? saveError.message
          : "Task could not be saved",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!task) {
      return;
    }

    setDeleting(true);
    onOptimisticDelete?.(task._id);
    setDeleteOpen(false);
    onClose();

    try {
      await taskService.remove(workspaceId, boardId, task._id);
      toast.success("Task deleted");
      await onSaved();
    } catch (deleteError) {
      await onSaved();
      toast.error(
        deleteError instanceof Error
          ? deleteError.message
          : "Task could not be deleted",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Modal
        open
        title={task ? "Task details" : "New task"}
        placement={task ? "right" : "center"}
        onClose={onClose}
        footer={
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {task ? (
              <div className="text-[11px] leading-relaxed text-muted">
                <p>Created by {createdByName} on {formatDateTime(task.createdAt)}</p>
                <p>Last updated {formatDateTime(task.updatedAt)}</p>
              </div>
            ) : (
              <span />
            )}
            <div className="flex flex-wrap items-center justify-end gap-2">
              {task && canManage && (
                <Button
                  variant="ghost"
                  className="text-danger hover:bg-danger-tint hover:text-danger"
                  onClick={() => setDeleteOpen(true)}
                  disabled={saving || deleting}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              )}
              <Button variant="secondary" onClick={onClose} disabled={saving}>
                Cancel
              </Button>
              <Button
                variant="primary"
                type="submit"
                form="task-form"
                disabled={saving}
              >
                {saving ? "Saving..." : task ? "Save changes" : "Create task"}
              </Button>
            </div>
          </div>
        }
      >
        {task && !canEditDetails && (
          <p className="mb-4 rounded-lg border border-line bg-canvas/60 px-3 py-2 text-[12px] text-muted">
            You can move this card between columns. Only the assignee or a board
            manager can edit its details.
          </p>
        )}

        {task && (
          <div className="mb-5 grid grid-cols-2 gap-3 rounded-lg border border-line bg-canvas/60 p-3">
            <div>
              <p className="text-[10px] font-medium tracking-wide text-muted uppercase">
                Status
              </p>
              <p className="mt-1 text-[13px] font-medium text-ink">
                {statusColumn
                  ? columnStatusLabels[statusColumn.status]
                  : "Unknown"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-medium tracking-wide text-muted uppercase">
                Assignee
              </p>
              <p className="mt-1 truncate text-[13px] font-medium text-ink">
                {assigneeName}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-medium tracking-wide text-muted uppercase">
                Priority
              </p>
              <div className="mt-1">
                <Badge variant={priorityVariants[form.priority]}>
                  {priorityLabels[form.priority]}
                </Badge>
              </div>
            </div>
            <div>
              <p className="text-[10px] font-medium tracking-wide text-muted uppercase">
                Due date
              </p>
              <p className="mt-1 text-[13px] font-medium text-ink">
                {form.dueDate || "Not set"}
              </p>
            </div>
          </div>
        )}

        <form id="task-form" onSubmit={handleSubmit} noValidate>
          <Input
            id="task-title"
            label="Title"
            placeholder="Fix login redirect"
            value={form.title}
            onChange={(event) => {
              setForm((prev) => ({ ...prev, title: event.target.value }));
              setErrors((prev) => {
                const next = { ...prev };
                delete next.title;
                return next;
              });
            }}
            error={errors.title}
            disabled={!canEditDetails}
            required
          />
          <Textarea
            id="task-description"
            label="Description"
            rows={3}
            value={form.description}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, description: event.target.value }))
            }
            disabled={!canEditDetails}
          />
          <Select
            id="task-column"
            label="Column"
            value={form.columnId}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, columnId: event.target.value }))
            }
          >
            {columns.map((column) => (
              <option key={column._id} value={column._id}>
                {column.title === columnStatusLabels[column.status]
                  ? column.title
                  : `${column.title} (${columnStatusLabels[column.status]})`}
              </option>
            ))}
          </Select>
          <Select
            id="task-priority"
            label="Priority"
            value={form.priority}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                priority: event.target.value as TaskPriority,
              }))
            }
            disabled={!canEditDetails}
          >
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priorityLabels[priority]}
              </option>
            ))}
          </Select>
          <Select
            id="task-assignee"
            label="Assignee"
            value={form.assignee}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, assignee: event.target.value }))
            }
            disabled={!canEditDetails}
          >
            <option value="">Unassigned</option>
            {assignableMembers.map((member) => (
              <option key={member._id} value={member._id}>
                {member.fullName}
              </option>
            ))}
          </Select>
          <Input
            id="task-due-date"
            label="Due date"
            type="date"
            value={form.dueDate}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, dueDate: event.target.value }))
            }
            disabled={!canEditDetails}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete task"
        message={`Delete "${task?.title ?? "this task"}"? This cannot be undone.`}
        confirmLabel="Delete task"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteOpen(false)}
      />
    </>
  );
};

export default TaskFormModal;
