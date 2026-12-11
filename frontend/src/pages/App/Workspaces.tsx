import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Building2, Plus, RefreshCw } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { useWorkspaceList } from "@/hooks/useWorkspaces";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { workspaceSchema } from "@/lib/workspaceValidation";
import { workspaceService } from "@/services/workspace.service";
import { isWorkspaceOwner } from "@/types/workspace";

const Workspaces = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { workspaces, loading, error, reload } = useWorkspaceList();
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: "", slug: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const openCreate = () => {
    setForm({ name: "", slug: "" });
    setErrors({});
    setCreateOpen(true);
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
      setCreateOpen(false);
      navigate(`/app/workspaces/${response.data._id}`);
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
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Workspaces</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create a workspace to organize your team and projects.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <span className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            New workspace
          </span>
        </Button>
      </div>

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white"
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
        <div className="grid gap-4 sm:grid-cols-2">
          {workspaces.map((workspace) => (
            <Link
              key={workspace._id}
              to={`/app/workspaces/${workspace._id}`}
              className="group rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-300"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Building2 className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-semibold text-slate-900 group-hover:text-emerald-700">
                      {workspace.name}
                    </p>
                    <p className="text-xs text-slate-500">/{workspace.slug}</p>
                  </div>
                </div>
                {isWorkspaceOwner(workspace, user?._id) && (
                  <Badge variant="success">Owner</Badge>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        title="New workspace"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setCreateOpen(false)}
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
          <p className="text-xs text-slate-500">
            Leave the slug empty to generate it from the name.
          </p>
        </form>
      </Modal>
    </div>
  );
};

export default Workspaces;
