import { useCallback, useEffect, useState } from "react";
import { taskService } from "@/services/task.service";
import type { Task } from "@/types/task";

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Something went wrong";

export const useBoardTasks = (
  workspaceId: string,
  boardId: string,
  enabled: boolean,
) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    try {
      setTasks(await fetchTasks());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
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
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
      })
      .finally(() => {
        setSettled(true);
      });
  }, [enabled, fetchTasks]);

  return {
    tasks: tasks.filter((task) => task.boardId === boardId),
    loading: enabled && !settled,
    error,
    reload,
  };
};
