import { useCallback, useEffect, useState } from "react";
import { getErrorMessage, getErrorStatus } from "@/lib/errors";
import { workspaceService } from "@/services/workspace.service";
import type { Workspace } from "@/types/workspace";

export const useWorkspaceList = () => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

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
    setErrorStatus(null);
    try {
      const data = await fetchWorkspaces();
      setWorkspaces(data);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      setErrorStatus(getErrorStatus(loadError));
    } finally {
      setLoading(false);
    }
  }, [fetchWorkspaces]);

  useEffect(() => {
    fetchWorkspaces()
      .then((data) => {
        setWorkspaces(data);
        setError(null);
        setErrorStatus(null);
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
        setErrorStatus(getErrorStatus(loadError));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [fetchWorkspaces]);

  return { workspaces, loading, error, errorStatus, reload };
};

export const useWorkspace = (workspaceId: string) => {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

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
    setErrorStatus(null);
    try {
      const data = await fetchWorkspace();
      setWorkspace(data);
      if (!data) {
        setError("Workspace not found");
      }
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      setErrorStatus(getErrorStatus(loadError));
    } finally {
      setLoading(false);
    }
  }, [fetchWorkspace]);

  useEffect(() => {
    fetchWorkspace()
      .then((data) => {
        setWorkspace(data);
        setError(data ? null : "Workspace not found");
        setErrorStatus(null);
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
        setErrorStatus(getErrorStatus(loadError));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [fetchWorkspace]);

  return { workspace, loading, error, errorStatus, reload };
};
