import { useState, type FormEvent } from "react";
import { RefreshCw, Trash2, UserPlus, Users } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import { toast } from "@/components/ui/Toast";
import { useProjectMembers } from "@/hooks/useProjects";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { projectService } from "@/services/project.service";
import {
  getProjectMemberUser,
  type Project,
  type ProjectMember,
  type ProjectMemberRole,
} from "@/types/project";
import { projectMemberSchema } from "@/lib/projectValidation";

type ProjectMembersModalProps = {
  workspaceId: string;
  project: Project;
  canManage: boolean;
  onClose: () => void;
};

const roleLabel: Record<ProjectMemberRole, string> = {
  owner: "Owner",
  project_manager: "Project manager",
  member: "Member",
};

const ProjectMembersModal = ({
  workspaceId,
  project,
  canManage,
  onClose,
}: ProjectMembersModalProps) => {
  const { members, loading, error, reload } = useProjectMembers(
    workspaceId,
    project._id,
  );
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState<ProjectMemberRole>("member");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = projectMemberSchema.safeParse({ userId, role });
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }

    setAdding(true);
    try {
      const response = await projectService.addMember(
        workspaceId,
        project._id,
        { userId: result.data.userId, role: result.data.role },
      );
      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success("Project member added");
      setUserId("");
      setErrors({});
      await reload();
    } catch (addError) {
      toast.error(
        addError instanceof Error
          ? addError.message
          : "Project member could not be added",
      );
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (member: ProjectMember) => {
    const memberUser = getProjectMemberUser(member);
    const memberUserId =
      typeof member.userId === "string" ? member.userId : memberUser?._id;
    if (!memberUserId) {
      return;
    }

    setBusyId(member._id);
    try {
      await projectService.removeMember(workspaceId, project._id, memberUserId);
      toast.success("Project member removed");
      await reload();
    } catch (removeError) {
      toast.error(
        removeError instanceof Error
          ? removeError.message
          : "Project member could not be removed",
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal open title={`${project.name} members`} onClose={onClose}>
      {loading && (
        <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
      )}

      {!loading && error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-600">{error}</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={reload}>
            <span className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Try again
            </span>
          </Button>
        </div>
      )}

      {!loading && !error && members.length === 0 && (
        <EmptyState
          icon={Users}
          title="No project members yet"
          description="Add teammates to this project by their user ID."
        />
      )}

      {!loading && !error && members.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {members.map((member) => {
            const memberUser = getProjectMemberUser(member);
            return (
              <li
                key={member._id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    {memberUser?.fullName ??
                      (typeof member.userId === "string"
                        ? member.userId
                        : "")}
                  </p>
                  <p className="text-xs text-slate-500">
                    {memberUser?.email ?? ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="info">{roleLabel[member.role]}</Badge>
                  {canManage && member.role !== "owner" && (
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={busyId === member._id}
                      onClick={() => handleRemove(member)}
                    >
                      <span className="flex items-center gap-1">
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </span>
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {canManage && (
        <form
          onSubmit={handleAdd}
          className="mt-5 rounded-lg border border-slate-200 p-4"
          noValidate
        >
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
            <UserPlus className="w-4 h-4" />
            Add member
          </p>
          <Input
            id="project-member-user-id"
            label="User ID"
            placeholder="MongoDB user id"
            value={userId}
            onChange={(event) => {
              setUserId(event.target.value);
              setErrors((prev) => {
                const next = { ...prev };
                delete next.userId;
                return next;
              });
            }}
            error={errors.userId}
            required
          />
          <Select
            id="project-member-role"
            label="Role"
            value={role}
            onChange={(event) =>
              setRole(event.target.value as ProjectMemberRole)
            }
          >
            <option value="member">Member</option>
            <option value="project_manager">Project manager</option>
          </Select>
          <Button type="submit" variant="primary" disabled={adding}>
            <span className="flex items-center gap-2">
              <UserPlus className="w-4 h-4" />
              {adding ? "Adding..." : "Add member"}
            </span>
          </Button>
        </form>
      )}
    </Modal>
  );
};

export default ProjectMembersModal;
