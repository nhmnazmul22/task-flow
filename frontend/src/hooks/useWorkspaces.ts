import { useCallback, useEffect, useState } from "react";
import { workspaceService } from "@/services/workspace.service";
import type { Workspace } from "@/types/workspace";

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Something went wrong";

export const useWorkspaceList = () => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWorkspaces = useCallback(async () => {
    const response = await workspaceService.list();
    if (!response.success) {
      throw new Error(response.message);
    }
    return response.data;
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchWorkspaces();
      setWorkspaces(data);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [fetchWorkspaces]);

  useEffect(() => {
    fetchWorkspaces()
      .then((data) => {
        setWorkspaces(data);
        setError(null);
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [fetchWorkspaces]);

  return { workspaces, loading, error, reload };
};

export const useWorkspace = (workspaceId: string) => {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWorkspace = useCallback(async () => {
    const response = await workspaceService.list();
    if (!response.success) {
      throw new Error(response.message);
    }
    return response.data.find((item) => item._id === workspaceId) ?? null;
  }, [workspaceId]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchWorkspace();
      setWorkspace(data);
      if (!data) {
        setError("Workspace not found");
      }
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [fetchWorkspace]);

  useEffect(() => {
    fetchWorkspace()
      .then((data) => {
        setWorkspace(data);
        setError(data ? null : "Workspace not found");
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [fetchWorkspace]);

  return { workspace, loading, error, reload };
};
