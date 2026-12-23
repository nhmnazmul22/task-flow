import { useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { workspaceSchema } from "@/lib/workspaceValidation";
import { workspaceService } from "@/services/workspace.service";
import type { Workspace } from "@/types/workspace";

type CreateWorkspaceModalProps = {
  open: boolean;
  onClose: () => void;
  onCreated: (workspace: Workspace) => void;
};

const CreateWorkspaceModal = ({
  open,
  onClose,
  onCreated,
}: CreateWorkspaceModalProps) => {
  const [form, setForm] = useState({ name: "", slug: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => {
    if (submitting) {
      return;
    }
    setForm({ name: "", slug: "" });
    setErrors({});
    onClose();
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = workspaceSchema.safeParse(form);
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }

    setSubmitting(true);
    try {
      const response = await workspaceService.create({
        name: result.data.name,
        slug: result.data.slug || undefined,
      });

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success("Workspace created");
      setForm({ name: "", slug: "" });
      setErrors({});
      onCreated(response.data);
    } catch (createError) {
      toast.error(
        createError instanceof Error
          ? createError.message
          : "Workspace creation failed",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title="New workspace"
      onClose={handleClose}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="create-workspace-form"
            disabled={submitting}
          >
            {submitting ? "Creating..." : "Create workspace"}
          </Button>
        </>
      }
    >
      <form
        id="create-workspace-form"
        onSubmit={handleCreate}
        className="space-y-1"
        noValidate
      >
        <Input
          id="workspace-name"
          label="Name"
          placeholder="Product team"
          value={form.name}
          onChange={(event) => {
            setForm((prev) => ({ ...prev, name: event.target.value }));
            setErrors((prev) => {
              const next = { ...prev };
              delete next.name;
              return next;
            });
          }}
          error={errors.name}
          required
        />
        <Input
          id="workspace-slug"
          label="Slug (optional)"
          placeholder="product-team"
          value={form.slug}
          onChange={(event) => {
            setForm((prev) => ({ ...prev, slug: event.target.value }));
            setErrors((prev) => {
              const next = { ...prev };
              delete next.slug;
              return next;
            });
          }}
          error={errors.slug}
        />
        <p className="text-xs text-muted">
          Leave the slug empty to generate it from the name.
        </p>
      </form>
    </Modal>
  );
};

export default CreateWorkspaceModal;
