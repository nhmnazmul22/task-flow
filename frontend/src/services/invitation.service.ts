import { apiRequest } from "@/lib/apiClient";
import type { ApiResponse } from "@/types/api";
import type {
  AcceptInvitationResult,
  Invitation,
  SendInvitationsPayload,
  SendInvitationsResult,
} from "@/types/invitation";

export const invitationService = {
  list(workspaceId: string) {
    return apiRequest<ApiResponse<Invitation[]>>(
      `/workspaces/${workspaceId}/invitations`,
    );
  },

  send(workspaceId: string, payload: SendInvitationsPayload) {
    return apiRequest<ApiResponse<SendInvitationsResult>>(
      `/workspaces/${workspaceId}/invitations`,
      {
        method: "POST",
        body: payload,
      },
    );
  },

  resend(workspaceId: string, invitationId: string) {
    return apiRequest<ApiResponse<Invitation>>(
      `/workspaces/${workspaceId}/invitations/${invitationId}/resend`,
      { method: "POST" },
    );
  },

  cancel(workspaceId: string, invitationId: string) {
    return apiRequest<ApiResponse<{ invitationId: string }>>(
      `/workspaces/${workspaceId}/invitations/${invitationId}`,
      { method: "DELETE" },
    );
  },

  accept(token: string) {
    return apiRequest<ApiResponse<AcceptInvitationResult>>(
      "/workspaces/invitations/accept",
      {
        method: "POST",
        body: { token },
      },
    );
  },
};
