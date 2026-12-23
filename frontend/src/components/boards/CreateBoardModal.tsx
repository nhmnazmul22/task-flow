import { useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import { toast } from "@/components/ui/Toast";
import { boardSchema } from "@/lib/boardValidation";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { boardService } from "@/services/board.service";
import type { Project } from "@/types/project";

type CreateBoardModalProps = {
  open: boolean;
  workspaceId: string;
  projects: Project[];
  defaultProjectId?: string;
  onClose: () => void;
  onCreated: (boardId: string) => void;
};

const CreateBoardModal = ({
  open,
  workspaceId,
  projects,
  defaultProjectId = "",
  onClose,
  onCreated,
}: CreateBoardModalProps) => {
  const [name, setName] = useState("");
  const [projectId, setProjectId] = useState(defaultProjectId);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = boardSchema.safeParse({
      name,
      ...(projectId ? { projectId } : {}),
    });
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }

    setSaving(true);
    try {
      const response = await boardService.create(workspaceId, {
        name: result.data.name,
        ...(result.data.projectId
          ? { projectId: result.data.projectId }
          : {}),
      });
      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success("Board created");
      onCreated((response.data as { _id: string })._id);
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

  return (
    <Modal
      open={open}
      title="New board"
      onClose={onClose}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="create-board-form"
            disabled={saving}
          >
            {saving ? "Creating..." : "Create board"}
          </Button>
        </>
      }
    >
      <form id="create-board-form" onSubmit={handleSubmit} noValidate>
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
  );
};

export default CreateBoardModal;
