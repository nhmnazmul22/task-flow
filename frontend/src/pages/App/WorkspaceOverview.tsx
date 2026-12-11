import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  ArrowLeft,
  Building2,
  FolderKanban,
  KanbanSquare,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ErrorState from "@/components/ui/ErrorState";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { useWorkspace } from "@/hooks/useWorkspaces";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { workspaceSchema } from "@/lib/workspaceValidation";
import { workspaceService } from "@/services/workspace.service";
import {
  getWorkspaceOwnerLabel,
  isWorkspaceOwner,
} from "@/types/workspace";

const WorkspaceOverview = () => {
  const { workspaceId = "" } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { workspace, loading, error, errorStatus, reload } =
    useWorkspace(workspaceId);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [form, setForm] = useState({ name: "", slug: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const canManage = workspace ? isWorkspaceOwner(workspace, user?._id) : false;

  const openEdit = () => {
    if (!workspace) {
      return;
    }
    setForm({ name: workspace.name, slug: workspace.slug });
    setErrors({});
    setEditOpen(true);
  };

  const handleEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!workspace) {
      return;
    }

    const result = workspaceSchema.safeParse(form);
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }

    setSaving(true);
    try {
      const response = await workspaceService.update(workspace._id, {
        name: result.data.name,
        slug: result.data.slug || undefined,
      });

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success("Workspace updated");
      setEditOpen(false);
      await reload();
    } catch (updateError) {
      toast.error(
        updateError instanceof Error
          ? updateError.message
          : "Workspace update failed",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!workspace) {
      return;
    }

    setDeleting(true);
    try {
      await workspaceService.remove(workspace._id);
      toast.success("Workspace deleted");
      navigate("/app/workspaces", { replace: true });
    } catch (deleteError) {
      toast.error(
        deleteError instanceof Error
          ? deleteError.message
          : "Workspace delete failed",
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <div className="mx-auto max-w-4xl">
        <ErrorState
          message={error ?? "Workspace not found"}
          status={errorStatus}
          onRetry={reload}
          action={
            <Link
              to="/app/workspaces"
              className="inline-flex items-center gap-2 text-sm font-medium text-red-700 hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to workspaces
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          to="/app/workspaces"
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" />
          Workspaces
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Building2 className="w-6 h-6" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900">
                  {workspace.name}
                </h1>
                {canManage && <Badge variant="success">Owner</Badge>}
              </div>
              <p className="text-sm text-slate-500">/{workspace.slug}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={`/app/workspaces/${workspace._id}/members`}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50"
            >
              <Users className="w-4 h-4" />
              Members
            </Link>
            <Link
              to={`/app/workspaces/${workspace._id}/projects`}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50"
            >
              <FolderKanban className="w-4 h-4" />
              Projects
            </Link>
            <Link
              to={`/app/workspaces/${workspace._id}/boards`}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50"
            >
              <KanbanSquare className="w-4 h-4" />
              Boards
            </Link>
            {canManage && (
              <>
                <Button variant="secondary" onClick={openEdit}>
                  <span className="flex items-center gap-2">
                    <Pencil className="w-4 h-4" />
                    Edit
                  </span>
                </Button>
                <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                  <span className="flex items-center gap-2">
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </span>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">
          Workspace details
        </h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-400">
              Name
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-800">
              {workspace.name}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-400">
              Slug
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-800">
              {workspace.slug}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-400">
              Owner
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-800">
              {canManage ? "You" : getWorkspaceOwnerLabel(workspace.owner)}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-400">
              Created
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-800">
              {workspace.createdAt
                ? new Date(workspace.createdAt).toLocaleDateString()
                : "—"}
            </dd>
          </div>
        </dl>
      </section>

      <Modal
        open={editOpen}
        title="Edit workspace"
        onClose={() => setEditOpen(false)}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setEditOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="edit-workspace-form"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save changes"}
            </Button>
          </>
        }
      >
        <form
          id="edit-workspace-form"
          onSubmit={handleEdit}
          className="space-y-1"
          noValidate
        >
          <Input
            id="edit-workspace-name"
            label="Name"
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
            id="edit-workspace-slug"
            label="Slug"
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
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete workspace"
        message={`Delete "${workspace.name}"? This cannot be undone.`}
        confirmLabel="Delete workspace"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteOpen(false)}
      />
    </div>
  );
};

export default WorkspaceOverview;
