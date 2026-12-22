import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  ArrowUpRight,
  Building2,
  FolderKanban,
  KanbanSquare,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ErrorState from "@/components/ui/ErrorState";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { useWorkspaceMembers } from "@/hooks/useWorkspaceMembers";
import { useWorkspace } from "@/hooks/useWorkspaces";
import { canManageMembers, getRoleLabel } from "@/lib/roles";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { workspaceSchema } from "@/lib/workspaceValidation";
import { workspaceService } from "@/services/workspace.service";
import {
  getMemberUser,
  getWorkspaceOwnerLabel,
  isWorkspaceOwner,
} from "@/types/workspace";

const WorkspaceOverview = () => {
  const { workspaceId = "" } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { workspace, loading, error, errorStatus, reload } =
    useWorkspace(workspaceId);
  const { members } = useWorkspaceMembers(workspaceId);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [form, setForm] = useState({ name: "", slug: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isOwner = workspace ? isWorkspaceOwner(workspace, user?._id) : false;
  const currentMember = members.find(
    (member) => getMemberUser(member)?._id === user?._id,
  );
  const canManage = isOwner || canManageMembers(currentMember?.role);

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
      <div className="mx-auto max-w-5xl animate-rise">
        <div className="rounded-xl border border-line bg-surface px-5 py-5">
          <div className="h-3 w-24 animate-pulse rounded bg-line" />
          <div className="mt-3 h-7 w-56 animate-pulse rounded bg-line/70" />
          <div className="mt-3 h-3 w-72 max-w-full animate-pulse rounded bg-line/60" />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="h-32 animate-pulse rounded-xl border border-line bg-surface"
            />
          ))}
        </div>
        <div className="mt-6 h-40 animate-pulse rounded-xl border border-line bg-surface" />
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <div className="mx-auto max-w-5xl">
        <ErrorState
          message={error ?? "Workspace not found"}
          status={errorStatus}
          onRetry={reload}
          action={
            <Link
              to="/app/workspaces"
              className="inline-flex items-center gap-2 text-sm font-medium text-pine hover:underline"
            >
              Back to workspaces
            </Link>
          }
        />
      </div>
    );
  }

  const destinations = [
    {
      to: `/app/workspaces/${workspace._id}/members`,
      label: "Members",
      description: "People, roles, and invitations for this workspace.",
      icon: Users,
    },
    {
      to: `/app/workspaces/${workspace._id}/projects`,
      label: "Projects",
      description: "Group related boards under a shared outcome.",
      icon: FolderKanban,
    },
    {
      to: `/app/workspaces/${workspace._id}/boards`,
      label: "Boards",
      description: "Move tasks through backlog, delivery, and QA.",
      icon: KanbanSquare,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        breadcrumb={{ label: "Workspaces", to: "/app/workspaces" }}
        title={workspace.name}
        description={`Workspace /${workspace.slug}`}
        meta={
          canManage ? (
            <Badge variant="success">
              {isOwner ? "Owner" : getRoleLabel(currentMember?.role ?? "admin")}
            </Badge>
          ) : undefined
        }
        actions={
          canManage ? (
            <>
              <Button variant="secondary" onClick={openEdit}>
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
              <Button
                variant="ghost"
                className="text-danger hover:bg-danger-tint hover:text-danger"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {destinations.map((destination) => {
          const Icon = destination.icon;
          return (
            <Link
              key={destination.to}
              to={destination.to}
              className="group flex flex-col rounded-xl border border-line bg-surface p-4 transition-colors hover:border-pine/30 hover:bg-pine-tint/40"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-canvas text-pine">
                  <Icon className="h-4 w-4" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-muted transition-colors group-hover:text-pine" />
              </div>
              <p className="mt-4 text-sm font-semibold text-ink">
                {destination.label}
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">
                {destination.description}
              </p>
            </Link>
          );
        })}
      </div>

      <section className="mt-6 overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex items-center gap-2 border-b border-line px-5 py-4">
          <Building2 className="h-4 w-4 text-muted" />
          <h2 className="text-sm font-semibold text-ink">Workspace details</h2>
        </div>
        <dl className="grid gap-px bg-line sm:grid-cols-2">
          {[
            { label: "Name", value: workspace.name },
            { label: "Slug", value: `/${workspace.slug}` },
            {
              label: "Owner",
              value: isOwner ? "You" : getWorkspaceOwnerLabel(workspace.owner),
            },
            {
              label: "Created",
              value: workspace.createdAt
                ? new Date(workspace.createdAt).toLocaleDateString()
                : "Not recorded",
            },
          ].map((item) => (
            <div key={item.label} className="bg-surface px-5 py-4">
              <dt className="text-xs text-muted">{item.label}</dt>
              <dd className="mt-1 truncate text-sm font-medium text-ink">
                {item.value}
              </dd>
            </div>
          ))}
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
