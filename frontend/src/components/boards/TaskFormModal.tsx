import { useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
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
  TASK_PRIORITIES,
  type Task,
  type TaskPriority,
} from "@/types/task";
import { getMemberUser, type WorkspaceMember } from "@/types/workspace";

type TaskFormModalProps = {
  workspaceId: string;
  boardId: string;
  columns: BoardColumn[];
  members: WorkspaceMember[];
  task: Task | null;
  defaultColumnId: string;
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
  onSaved,
  onClose,
}: TaskFormModalProps) => {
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

    setSaving(true);
    try {
      const response = task
        ? await taskService.update(workspaceId, boardId, task._id, payload)
        : await taskService.create(workspaceId, boardId, payload);

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success(task ? "Task updated" : "Task created");
      await onSaved();
      onClose();
    } catch (saveError) {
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
    try {
      await taskService.remove(workspaceId, boardId, task._id);
      toast.success("Task deleted");
      setDeleteOpen(false);
      await onSaved();
      onClose();
    } catch (deleteError) {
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
        title={task ? "Edit task" : "New task"}
        onClose={onClose}
        footer={
          <>
            {task && (
              <div className="mr-auto">
                <Button
                  variant="danger"
                  onClick={() => setDeleteOpen(true)}
                  disabled={saving || deleting}
                >
                  <span className="flex items-center gap-2">
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </span>
                </Button>
              </div>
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
          </>
        }
      >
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
                {column.title} ({columnStatusLabels[column.status]})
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
