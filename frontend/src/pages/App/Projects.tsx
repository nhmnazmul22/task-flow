import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import {
  FolderKanban,
  KanbanSquare,
  Pencil,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import ProjectMembersModal from "@/components/projects/ProjectMembersModal";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { useBoards } from "@/hooks/useBoards";
import { useWorkspaceMembers } from "@/hooks/useWorkspaceMembers";
import { useWorkspace } from "@/hooks/useWorkspaces";
import { useProjects } from "@/hooks/useProjects";
import { projectSchema } from "@/lib/projectValidation";
import { canManageProjectMembers, canManageProjects } from "@/lib/roles";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { projectService } from "@/services/project.service";
import { getMemberUser } from "@/types/workspace";
import type { Project, ProjectProgress } from "@/types/project";

const Projects = () => {
  const { workspaceId = "" } = useParams();
  const { user } = useAuth();
  const { workspace } = useWorkspace(workspaceId);
  const { members } = useWorkspaceMembers(workspaceId);
  const { projects, loading, error, errorStatus, reload } = useProjects(workspaceId);
  const { boards } = useBoards(workspaceId);
  const [progress, setProgress] = useState<Record<string, ProjectProgress>>({});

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

  useEffect(() => {
    if (projects.length === 0) {
      return;
    }

    let active = true;
    Promise.all(
      projects.map(async (project) => {
        const response = await projectService.progress(workspaceId, project._id);
        return response.success
          ? ([project._id, response.data] as const)
          : null;
      }),
    ).then((entries) => {
      if (!active) {
        return;
      }
      setProgress(
        Object.fromEntries(
          entries.filter((entry): entry is readonly [string, ProjectProgress] =>
            Boolean(entry),
          ),
        ),
      );
    });

    return () => {
      active = false;
    };
  }, [projects, workspaceId]);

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
    <div className="mx-auto max-w-5xl">
      <PageHeader
        breadcrumb={{
          label: workspace?.name ?? "Workspace",
          to: `/app/workspaces/${workspaceId}`,
        }}
        title="Projects"
        description="Group boards and work under a shared outcome."
        actions={
          canManage ? (
            <Button variant="primary" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              New project
            </Button>
          ) : undefined
        }
      />

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-line bg-surface p-4"
            >
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 animate-pulse rounded-md bg-line" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-32 animate-pulse rounded bg-line" />
                  <div className="h-3 w-20 animate-pulse rounded bg-line/70" />
                </div>
              </div>
              <div className="mt-10 flex gap-2 border-t border-line pt-3">
                <div className="h-6 w-20 animate-pulse rounded bg-line/70" />
                <div className="h-6 w-16 animate-pulse rounded bg-line/70" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <ErrorState message={error} status={errorStatus} onRetry={reload} />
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
            <article
              key={project._id}
              className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface"
            >
              <div className="flex items-start justify-between gap-3 px-4 pt-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-pine">
                    <FolderKanban className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {project.name}
                    </p>
                    <p className="truncate text-xs text-muted">
                      /{project.slug}
                    </p>
                  </div>
                </div>
                {project.isActive === false && (
                  <Badge variant="neutral">Inactive</Badge>
                )}
              </div>

              <div className="border-t border-line px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[12px] font-medium text-ink-soft">
                    Linked boards
                  </p>
                  <div className="flex items-center gap-3">
                    <Link
                      to={`/app/workspaces/${workspaceId}/boards?project=${project._id}`}
                      className="text-[11px] font-medium text-pine hover:underline"
                    >
                      View boards
                    </Link>
                    <p className="tabular text-[11px] text-muted">
                      {progress[project._id]?.completedTasks ?? 0}/
                      {progress[project._id]?.totalTasks ?? 0} tasks done
                    </p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {boards
                    .filter((board) => board.projectId === project._id)
                    .map((board) => (
                      <Link
                        key={board._id}
                        to={`/app/workspaces/${workspaceId}/boards/${board._id}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-line bg-canvas px-2 py-1 text-[12px] text-ink-soft transition-colors hover:border-pine/35 hover:text-pine"
                      >
                        <KanbanSquare className="h-3.5 w-3.5" />
                        {board.name}
                      </Link>
                    ))}
                  {boards.every((board) => board.projectId !== project._id) && (
                    <p className="text-[12px] text-muted">
                      No boards linked yet.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-1 border-t border-line px-3 py-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setMembersProject(project)}
                >
                  <Users className="h-3.5 w-3.5" />
                  Members
                </Button>
                {canManage && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEdit(project)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto text-danger hover:bg-danger-tint hover:text-danger"
                      onClick={() => setDeleteTarget(project)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </>
                )}
              </div>
            </article>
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
          <p className="text-xs text-muted">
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
