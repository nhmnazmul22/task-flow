import { useCallback, useEffect, useState } from "react";
import { getErrorMessage, getErrorStatus } from "@/lib/errors";
import { projectService } from "@/services/project.service";
import type { Project, ProjectMember } from "@/types/project";

export const useProjects = (workspaceId: string) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

  const fetchProjects = useCallback(async () => {
    if (!workspaceId) {
      return [] as Project[];
    }
    const response = await projectService.list(workspaceId);
    if (!response.success) {
      throw new Error(response.message);
    }
    return response.data;
  }, [workspaceId]);

  const reload = useCallback(async () => {
    if (!workspaceId) {
      return;
    }
    setSettled(false);
    setError(null);
    setErrorStatus(null);
    try {
      setProjects(await fetchProjects());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      setErrorStatus(getErrorStatus(loadError));
    } finally {
      setSettled(true);
    }
  }, [fetchProjects, workspaceId]);

  useEffect(() => {
    if (!workspaceId) {
      return;
    }
    fetchProjects()
      .then((data) => {
        setProjects(data);
        setError(null);
        setErrorStatus(null);
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
        setErrorStatus(getErrorStatus(loadError));
      })
      .finally(() => {
        setSettled(true);
      });
  }, [fetchProjects, workspaceId]);

  const empty = !workspaceId;
  return {
    projects: empty ? [] : projects,
    loading: !empty && !settled,
    error: empty ? null : error,
    errorStatus: empty ? null : errorStatus,
    reload,
  };
};

export const useProjectMembers = (
  workspaceId: string,
  projectId: string | null,
) => {
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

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
    setErrorStatus(null);
    try {
      setMembers(await fetchMembers());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      setErrorStatus(getErrorStatus(loadError));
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
        setErrorStatus(null);
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
        setErrorStatus(getErrorStatus(loadError));
      })
      .finally(() => {
        setSettled(true);
      });
  }, [fetchMembers, projectId]);

  return {
    members,
    loading: Boolean(projectId) && !settled,
    error,
    errorStatus,
    reload,
  };
};
