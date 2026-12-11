import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeft,
  FolderKanban,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import ProjectMembersModal from "@/components/projects/ProjectMembersModal";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { useWorkspaceMembers } from "@/hooks/useWorkspaceMembers";
import { useWorkspace } from "@/hooks/useWorkspaces";
import { useProjects } from "@/hooks/useProjects";
import { projectSchema } from "@/lib/projectValidation";
import { canManageProjectMembers, canManageProjects } from "@/lib/roles";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { projectService } from "@/services/project.service";
import { getMemberUser } from "@/types/workspace";
import type { Project } from "@/types/project";

const Projects = () => {
  const { workspaceId = "" } = useParams();
  const { user } = useAuth();
  const { workspace } = useWorkspace(workspaceId);
  const { members } = useWorkspaceMembers(workspaceId);
  const { projects, loading, error, reload } = useProjects(workspaceId);

  const currentMember = members.find(
    (member) => getMemberUser(member)?._id === user?._id,
  );
  const canManage = canManageProjects(currentMember?.role);
  const canManageMembersForProject = canManageProjectMembers(
    currentMember?.role,
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState({ name: "", slug: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [membersProject, setMembersProject] = useState<Project | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", slug: "" });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (project: Project) => {
    setEditing(project);
    setForm({ name: project.name, slug: project.slug });
    setErrors({});
    setFormOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = projectSchema.safeParse(form);
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }

    setSaving(true);
    try {
      const response = editing
        ? await projectService.update(workspaceId, editing._id, result.data)
        : await projectService.create(workspaceId, result.data);

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success(editing ? "Project updated" : "Project created");
      setFormOpen(false);
      await reload();
    } catch (saveError) {
      toast.error(
        saveError instanceof Error
          ? saveError.message
          : "Project could not be saved",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    setDeleting(true);
    try {
      await projectService.remove(workspaceId, deleteTarget._id);
      toast.success("Project deleted");
      setDeleteTarget(null);
      await reload();
    } catch (deleteError) {
      toast.error(
        deleteError instanceof Error
          ? deleteError.message
          : "Project could not be deleted",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link
          to={`/app/workspaces/${workspaceId}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" />
          {workspace?.name ?? "Workspace"}
        </Link>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
            <p className="mt-1 text-sm text-slate-500">
              Group boards and work under a project.
            </p>
          </div>
          {canManage && (
            <Button variant="primary" onClick={openCreate}>
              <span className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                New project
              </span>
            </Button>
          )}
        </div>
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

      {!loading && !error && projects.length === 0 && (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create a project to organize boards and tasks for this workspace."
          action={
            canManage ? (
              <Button variant="primary" onClick={openCreate}>
                Create project
              </Button>
            ) : undefined
          }
        />
      )}

      {!loading && !error && projects.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((project) => (
            <div
              key={project._id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                    <FolderKanban className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-semibold text-slate-900">
                      {project.name}
                    </p>
                    <p className="text-xs text-slate-500">/{project.slug}</p>
                  </div>
                </div>
                {project.isActive === false && (
                  <Badge variant="neutral">Inactive</Badge>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setMembersProject(project)}
                >
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    Members
                  </span>
                </Button>
                {canManage && (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEdit(project)}
                    >
                      <span className="flex items-center gap-1">
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </span>
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeleteTarget(project)}
                    >
                      <span className="flex items-center gap-1">
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </span>
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        title={editing ? "Edit project" : "New project"}
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setFormOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="project-form"
              disabled={saving}
            >
              {saving ? "Saving..." : editing ? "Save changes" : "Create project"}
            </Button>
          </>
        }
      >
        <form id="project-form" onSubmit={handleSubmit} noValidate>
          <Input
            id="project-name"
            label="Name"
            placeholder="Website redesign"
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
            id="project-slug"
            label="Slug"
            placeholder="website-redesign"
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
            required
          />
          <p className="text-xs text-slate-500">
            Use lowercase letters, numbers, and hyphens.
          </p>
        </form>
      </Modal>

      {membersProject && (
        <ProjectMembersModal
          key={membersProject._id}
          workspaceId={workspaceId}
          project={membersProject}
          canManage={canManageMembersForProject}
          onClose={() => setMembersProject(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete project"
        message={`Delete "${deleteTarget?.name ?? "this project"}"? This cannot be undone.`}
        confirmLabel="Delete project"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default Projects;
