import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { KanbanSquare, Plus } from "lucide-react";
import CreateBoardModal from "@/components/boards/CreateBoardModal";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import { useAuth } from "@/hooks/useAuth";
import { useBoards } from "@/hooks/useBoards";
import { useProjects } from "@/hooks/useProjects";
import { useWorkspaceMembers } from "@/hooks/useWorkspaceMembers";
import {
  readSelectedProjectId,
  writeSelectedProjectId,
} from "@/lib/boardProjectStorage";
import { canManageBoards } from "@/lib/roles";
import { getMemberUser } from "@/types/workspace";

const Boards = () => {
  const { workspaceId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { members } = useWorkspaceMembers(workspaceId);
  const { boards, loading, error, errorStatus, reload } = useBoards(workspaceId);
  const { projects } = useProjects(workspaceId);

  const [createOpen, setCreateOpen] = useState(false);

  const currentMember = members.find(
    (member) => getMemberUser(member)?._id === user?._id,
  );
  const canManage = canManageBoards(currentMember?.role);
  const projectParam = searchParams.get("project");

  useEffect(() => {
    if (loading || error || boards.length === 0) {
      return;
    }

    const storedProject = readSelectedProjectId(workspaceId);
    const preferredProject = projectParam ?? storedProject;
    const validProject = projects.some(
      (project) => project._id === preferredProject,
    )
      ? preferredProject
      : (projects[0]?._id ?? "");

    if (projectParam) {
      writeSelectedProjectId(workspaceId, validProject);
    }

    const target =
      boards.find((board) => board.projectId === validProject) ?? boards[0];

    if (target) {
      navigate(`/app/workspaces/${workspaceId}/boards/${target._id}`, {
        replace: true,
      });
    }
  }, [
    boards,
    error,
    loading,
    navigate,
    projectParam,
    projects,
    workspaceId,
  ]);

  return (
    <div className="mx-auto max-w-5xl">
      {!loading && error && (
        <ErrorState message={error} status={errorStatus} onRetry={reload} />
      )}

      {!loading && !error && boards.length === 0 && (
        <EmptyState
          icon={KanbanSquare}
          title="No boards yet"
          description="Create a board to start moving work through the pipeline."
          action={
            canManage ? (
              <Button variant="primary" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                Create board
              </Button>
            ) : undefined
          }
        />
      )}

      <CreateBoardModal
        key={createOpen ? "create-open" : "create-closed"}
        open={createOpen}
        workspaceId={workspaceId}
        projects={projects}
        onClose={() => setCreateOpen(false)}
        onCreated={(boardId) =>
          navigate(`/app/workspaces/${workspaceId}/boards/${boardId}`, {
            replace: true,
          })
        }
      />
    </div>
  );
};

export default Boards;
