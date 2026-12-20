import { apiRequest } from "@/lib/apiClient";
import type { ApiResponse } from "@/types/api";
import type {
  Project,
  ProjectMember,
  ProjectMemberRole,
  ProjectPayload,
  ProjectProgress,
  UpdateProjectPayload,
} from "@/types/project";

export const projectService = {
  list(workspaceId: string) {
    return apiRequest<ApiResponse<Project[]>>(
      `/workspaces/${workspaceId}/projects`,
    );
  },

  create(workspaceId: string, payload: ProjectPayload) {
    return apiRequest<ApiResponse<Project>>(
      `/workspaces/${workspaceId}/projects/create`,
      {
        method: "POST",
        body: payload,
      },
    );
  },

  update(workspaceId: string, projectId: string, payload: UpdateProjectPayload) {
    return apiRequest<ApiResponse<Project>>(
      `/workspaces/${workspaceId}/projects/${projectId}`,
      {
        method: "PUT",
        body: payload,
      },
    );
  },

  remove(workspaceId: string, projectId: string) {
    return apiRequest<void>(
      `/workspaces/${workspaceId}/projects/${projectId}`,
      {
        method: "DELETE",
      },
    );
  },

  progress(workspaceId: string, projectId: string) {
    return apiRequest<ApiResponse<ProjectProgress>>(
      `/workspaces/${workspaceId}/projects/${projectId}/progress`,
    );
  },

  listMembers(workspaceId: string, projectId: string) {
    return apiRequest<ApiResponse<ProjectMember[]>>(
      `/workspaces/${workspaceId}/projects/${projectId}/members`,
    );
  },

  addMember(
    workspaceId: string,
    projectId: string,
    payload: { userId: string; role?: ProjectMemberRole },
  ) {
    return apiRequest<ApiResponse<ProjectMember>>(
      `/workspaces/${workspaceId}/projects/${projectId}/members`,
      {
        method: "POST",
        body: payload,
      },
    );
  },

  removeMember(workspaceId: string, projectId: string, userId: string) {
    return apiRequest<void>(
      `/workspaces/${workspaceId}/projects/${projectId}/members/${userId}`,
      {
        method: "DELETE",
      },
    );
  },
};
