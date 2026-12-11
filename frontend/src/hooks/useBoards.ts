import { useCallback, useEffect, useState } from "react";
import { boardService } from "@/services/board.service";
import type { Board, BoardWithColumns } from "@/types/board";

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Something went wrong";

export const useBoards = (workspaceId: string) => {
  const [boards, setBoards] = useState<Board[]>([]);
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBoards = useCallback(async () => {
    const response = await boardService.list(workspaceId);
    if (!response.success) {
      throw new Error(response.message);
    }
    return response.data;
  }, [workspaceId]);

  const reload = useCallback(async () => {
    setSettled(false);
    setError(null);
    try {
      setBoards(await fetchBoards());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setSettled(true);
    }
  }, [fetchBoards]);

  useEffect(() => {
    fetchBoards()
      .then((data) => {
        setBoards(data);
        setError(null);
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
      })
      .finally(() => {
        setSettled(true);
      });
  }, [fetchBoards]);

  return { boards, loading: !settled, error, reload };
};

export const useBoard = (workspaceId: string, boardId: string) => {
  const [board, setBoard] = useState<BoardWithColumns | null>(null);
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBoard = useCallback(async () => {
    const response = await boardService.get(workspaceId, boardId);
    if (!response.success) {
      throw new Error(response.message);
    }
    return response.data;
  }, [boardId, workspaceId]);

  const reload = useCallback(async () => {
    setSettled(false);
    setError(null);
    try {
      setBoard(await fetchBoard());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setSettled(true);
    }
  }, [fetchBoard]);

  useEffect(() => {
    fetchBoard()
      .then((data) => {
        setBoard(data);
        setError(null);
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
      })
      .finally(() => {
        setSettled(true);
      });
  }, [fetchBoard]);

  return { board, loading: !settled, error, reload };
};
