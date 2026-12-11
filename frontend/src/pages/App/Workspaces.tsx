import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowUpRight, Building2, Plus } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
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
  const { workspaces, loading, error, errorStatus, reload } = useWorkspaceList();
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
          <p className="text-xs text-muted">
            Leave the slug empty to generate it from the name.
          </p>
        </form>
      </Modal>
    </div>
  );
};

export default Workspaces;
