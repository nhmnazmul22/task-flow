import { useCallback, useEffect, useState } from "react";
import { getErrorMessage, getErrorStatus } from "@/lib/errors";
import { taskService } from "@/services/task.service";
import type { Task } from "@/types/task";

export const useBoardTasks = (
  workspaceId: string,
  boardId: string,
  enabled: boolean,
) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

  const fetchTasks = useCallback(async () => {
    const response = await taskService.list(workspaceId, boardId);
    if (!response.success) {
      throw new Error(response.message);
    }
    return response.data;
  }, [boardId, workspaceId]);

  const reload = useCallback(async () => {
    if (!enabled) {
      return;
    }

    setSettled(false);
    setError(null);
    setErrorStatus(null);
    try {
      setTasks(await fetchTasks());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      setErrorStatus(getErrorStatus(loadError));
    } finally {
      setSettled(true);
    }
  }, [enabled, fetchTasks]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    fetchTasks()
      .then((data) => {
        setTasks(data);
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
  }, [enabled, fetchTasks]);

  return {
    tasks: tasks.filter((task) => task.boardId === boardId),
    loading: enabled && !settled,
    error,
    errorStatus,
    reload,
  };
};
