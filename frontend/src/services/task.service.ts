import { apiRequest } from "@/lib/apiClient";
import type { ApiResponse } from "@/types/api";
import type { Task, TaskPayload, UpdateTaskPayload } from "@/types/task";

export const taskService = {
  list(workspaceId: string, boardId: string, columnId?: string) {
    const query = columnId ? `?columnId=${columnId}` : "";
    return apiRequest<ApiResponse<Task[]>>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks${query}`,
    );
  },

  get(workspaceId: string, boardId: string, taskId: string) {
    return apiRequest<ApiResponse<Task>>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}`,
    );
  },

  create(workspaceId: string, boardId: string, payload: TaskPayload) {
    return apiRequest<ApiResponse<Task>>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks`,
      {
        method: "POST",
        body: payload,
      },
    );
  },

  update(
    workspaceId: string,
    boardId: string,
    taskId: string,
    payload: UpdateTaskPayload,
  ) {
    return apiRequest<ApiResponse<Task>>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}`,
      {
        method: "PUT",
        body: payload,
      },
    );
  },

  remove(workspaceId: string, boardId: string, taskId: string) {
    return apiRequest<void>(
      `/workspaces/${workspaceId}/boards/${boardId}/tasks/${taskId}`,
      {
        method: "DELETE",
      },
    );
  },
};
