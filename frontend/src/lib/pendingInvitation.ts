const PENDING_INVITATION_KEY = "taskflow.pendingInvitationToken";

export const setPendingInvitationToken = (token: string) => {
  localStorage.setItem(PENDING_INVITATION_KEY, token);
};

export const getPendingInvitationToken = (): string | null =>
  localStorage.getItem(PENDING_INVITATION_KEY);

export const clearPendingInvitationToken = () => {
  localStorage.removeItem(PENDING_INVITATION_KEY);
};
