import { apiRequest } from "@/lib/apiClient";
import type { ApiResponse } from "@/types/api";
import type {
  MemberProfile,
  MemberRole,
  WorkspaceMember,
} from "@/types/workspace";

export type AddMemberPayload = {
  workspaceId: string;
  userId: string;
  role?: MemberRole;
};

export const workspaceMemberService = {
  list(workspaceId: string) {
    return apiRequest<ApiResponse<WorkspaceMember[]>>(
      `/workspaces/members/${workspaceId}`,
    );
  },

  get(workspaceId: string, memberId: string) {
    return apiRequest<ApiResponse<WorkspaceMember>>(
      `/workspaces/member/${workspaceId}/${memberId}`,
    );
  },

  add(payload: AddMemberPayload) {
    return apiRequest<ApiResponse<WorkspaceMember>>("/workspaces/add-member", {
      method: "POST",
      body: payload,
    });
  },

  updateRole(workspaceId: string, memberId: string, role: MemberRole) {
    return apiRequest<ApiResponse<WorkspaceMember>>(
      `/workspaces/update-member/${workspaceId}/${memberId}`,
      {
        method: "PUT",
        body: { role },
      },
    );
  },

  remove(workspaceId: string, memberId: string) {
    return apiRequest<void>(
      `/workspaces/remove-member/${workspaceId}/${memberId}`,
      {
        method: "DELETE",
      },
    );
  },

  updateProfile(
    workspaceId: string,
    memberId: string,
    payload: MemberProfile,
  ) {
    return apiRequest<ApiResponse<WorkspaceMember>>(
      `/workspaces/member/profile/${workspaceId}/${memberId}`,
      {
        method: "PUT",
        body: payload,
      },
    );
  },

  disable(workspaceId: string, memberId: string, reason?: string) {
    return apiRequest<ApiResponse<WorkspaceMember>>(
      `/workspaces/member/disable/${workspaceId}/${memberId}`,
      {
        method: "PUT",
        body: { reason },
      },
    );
  },

  enable(workspaceId: string, memberId: string) {
    return apiRequest<ApiResponse<WorkspaceMember>>(
      `/workspaces/member/enable/${workspaceId}/${memberId}`,
      {
        method: "PUT",
      },
    );
  },

  hardDelete(workspaceId: string, memberId: string) {
    return apiRequest<void>(
      `/workspaces/member/delete/${workspaceId}/${memberId}`,
      {
        method: "DELETE",
      },
    );
  },
};
