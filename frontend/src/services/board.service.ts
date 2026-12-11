import { apiRequest } from "@/lib/apiClient";
import type { ApiResponse } from "@/types/api";
import type {
  Board,
  BoardColumn,
  BoardColumnPayload,
  BoardPayload,
  BoardWithColumns,
} from "@/types/board";

export const boardService = {
  list(workspaceId: string) {
    return apiRequest<ApiResponse<Board[]>>(`/workspaces/${workspaceId}/boards`);
  },

  get(workspaceId: string, boardId: string) {
    return apiRequest<ApiResponse<BoardWithColumns>>(
      `/workspaces/${workspaceId}/boards/${boardId}`,
    );
  },

  create(workspaceId: string, payload: BoardPayload) {
    return apiRequest<ApiResponse<BoardWithColumns>>(
      `/workspaces/${workspaceId}/boards`,
      {
        method: "POST",
        body: payload,
      },
    );
  },

  update(workspaceId: string, boardId: string, payload: Partial<BoardPayload>) {
    return apiRequest<ApiResponse<Board>>(
      `/workspaces/${workspaceId}/boards/${boardId}`,
      {
        method: "PUT",
        body: payload,
      },
    );
  },

  remove(workspaceId: string, boardId: string) {
    return apiRequest<void>(`/workspaces/${workspaceId}/boards/${boardId}`, {
      method: "DELETE",
    });
  },
};

export const boardColumnService = {
  list(workspaceId: string, boardId: string) {
    return apiRequest<ApiResponse<BoardColumn[]>>(
      `/workspaces/${workspaceId}/boards/${boardId}/columns`,
    );
  },

  create(workspaceId: string, boardId: string, payload: BoardColumnPayload) {
    return apiRequest<ApiResponse<BoardColumn>>(
      `/workspaces/${workspaceId}/boards/${boardId}/columns`,
      {
        method: "POST",
        body: payload,
      },
    );
  },

  update(
    workspaceId: string,
    boardId: string,
    columnId: string,
    payload: Partial<BoardColumnPayload>,
  ) {
    return apiRequest<ApiResponse<BoardColumn>>(
      `/workspaces/${workspaceId}/boards/${boardId}/columns/${columnId}`,
      {
        method: "PUT",
        body: payload,
      },
    );
  },

  remove(workspaceId: string, boardId: string, columnId: string) {
    return apiRequest<void>(
      `/workspaces/${workspaceId}/boards/${boardId}/columns/${columnId}`,
      {
        method: "DELETE",
      },
    );
  },

  reorder(workspaceId: string, boardId: string, columnIds: string[]) {
    return apiRequest<ApiResponse<BoardColumn[]>>(
      `/workspaces/${workspaceId}/boards/${boardId}/columns/reorder`,
      {
        method: "PUT",
        body: { columnIds },
      },
    );
  },
};
