import { useCallback, useEffect, useState } from "react";
import { projectService } from "@/services/project.service";
import type { Project, ProjectMember } from "@/types/project";

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Something went wrong";

export const useProjects = (workspaceId: string) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    const response = await projectService.list(workspaceId);
    if (!response.success) {
      throw new Error(response.message);
    }
    return response.data;
  }, [workspaceId]);

  const reload = useCallback(async () => {
    setSettled(false);
    setError(null);
    try {
      setProjects(await fetchProjects());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setSettled(true);
    }
  }, [fetchProjects]);

  useEffect(() => {
    fetchProjects()
      .then((data) => {
        setProjects(data);
        setError(null);
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
      })
      .finally(() => {
        setSettled(true);
      });
  }, [fetchProjects]);

  return { projects, loading: !settled, error, reload };
};

export const useProjectMembers = (
  workspaceId: string,
  projectId: string | null,
) => {
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMembers = useCallback(async () => {
    if (!projectId) {
      return [] as ProjectMember[];
    }

    const response = await projectService.listMembers(workspaceId, projectId);
    if (!response.success) {
      throw new Error(response.message);
    }
    return response.data;
  }, [projectId, workspaceId]);

  const reload = useCallback(async () => {
    if (!projectId) {
      return;
    }

    setSettled(false);
    setError(null);
    try {
      setMembers(await fetchMembers());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setSettled(true);
    }
  }, [fetchMembers, projectId]);

  useEffect(() => {
    if (!projectId) {
      return;
    }

    fetchMembers()
      .then((data) => {
        setMembers(data);
        setError(null);
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
      })
      .finally(() => {
        setSettled(true);
      });
  }, [fetchMembers, projectId]);

  return {
    members,
    loading: Boolean(projectId) && !settled,
    error,
    reload,
  };
};
