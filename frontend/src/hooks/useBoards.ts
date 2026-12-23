import { useCallback, useEffect, useState } from "react";
import { getErrorMessage, getErrorStatus } from "@/lib/errors";
import { boardService } from "@/services/board.service";
import type { Board, BoardWithColumns } from "@/types/board";

export const useBoards = (workspaceId: string) => {
  const [boards, setBoards] = useState<Board[]>([]);
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

  const fetchBoards = useCallback(async () => {
    if (!workspaceId) {
      return [] as Board[];
    }
    const response = await boardService.list(workspaceId);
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
      setBoards(await fetchBoards());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      setErrorStatus(getErrorStatus(loadError));
    } finally {
      setSettled(true);
    }
  }, [fetchBoards, workspaceId]);

  useEffect(() => {
    if (!workspaceId) {
      return;
    }
    fetchBoards()
      .then((data) => {
        setBoards(data);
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
  }, [fetchBoards, workspaceId]);

  const empty = !workspaceId;
  return {
    boards: empty ? [] : boards,
    loading: !empty && !settled,
    error: empty ? null : error,
    errorStatus: empty ? null : errorStatus,
    reload,
  };
};

export const useBoard = (workspaceId: string, boardId: string) => {
  const [board, setBoard] = useState<BoardWithColumns | null>(null);
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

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
    setErrorStatus(null);
    try {
      setBoard(await fetchBoard());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      setErrorStatus(getErrorStatus(loadError));
    } finally {
      setSettled(true);
    }
  }, [fetchBoard]);

  useEffect(() => {
    fetchBoard()
      .then((data) => {
        setBoard(data);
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
  }, [fetchBoard]);

  return { board, loading: !settled, error, errorStatus, reload };
};
