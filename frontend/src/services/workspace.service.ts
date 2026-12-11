import { apiRequest } from "@/lib/apiClient";
import type { ApiResponse } from "@/types/api";
import type {
  UpdateWorkspacePayload,
  Workspace,
  WorkspacePayload,
} from "@/types/workspace";

export const workspaceService = {
  list() {
    return apiRequest<ApiResponse<Workspace[]>>("/workspaces");
  },

  create(payload: WorkspacePayload) {
    return apiRequest<ApiResponse<Workspace>>("/workspaces/create", {
      method: "POST",
      body: payload,
    });
  },

  update(id: string, payload: UpdateWorkspacePayload) {
    return apiRequest<ApiResponse<Workspace>>(`/workspaces/update/${id}`, {
      method: "PUT",
      body: payload,
    });
  },

  remove(id: string) {
    return apiRequest<void>(`/workspaces/delete/${id}`, {
      method: "DELETE",
    });
  },
};
