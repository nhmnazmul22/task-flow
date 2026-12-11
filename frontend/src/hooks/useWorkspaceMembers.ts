import { useCallback, useEffect, useState } from "react";
import { invitationService } from "@/services/invitation.service";
import { workspaceMemberService } from "@/services/workspaceMember.service";
import type { Invitation } from "@/types/invitation";
import type { WorkspaceMember } from "@/types/workspace";

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Something went wrong";

export const useWorkspaceMembers = (workspaceId: string) => {
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMembers = useCallback(async () => {
    const response = await workspaceMemberService.list(workspaceId);
    if (!response.success) {
      throw new Error(response.message);
    }
    return response.data;
  }, [workspaceId]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setMembers(await fetchMembers());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [fetchMembers]);

  useEffect(() => {
    fetchMembers()
      .then((data) => {
        setMembers(data);
        setError(null);
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [fetchMembers]);

  return { members, loading, error, reload };
};

export const useWorkspaceInvitations = (
  workspaceId: string,
  enabled: boolean,
) => {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchInvitations = useCallback(async () => {
    const response = await invitationService.list(workspaceId);
    if (!response.success) {
      throw new Error(response.message);
    }
    return response.data;
  }, [workspaceId]);

  const reload = useCallback(async () => {
    if (!enabled) {
      return;
    }
    setSettled(false);
    setError(null);
    try {
      setInvitations(await fetchInvitations());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setSettled(true);
    }
  }, [enabled, fetchInvitations]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    fetchInvitations()
      .then((data) => {
        setInvitations(data);
        setError(null);
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
      })
      .finally(() => {
        setSettled(true);
      });
  }, [enabled, fetchInvitations]);

  return {
    invitations,
    loading: enabled && !settled,
    error,
    reload,
  };
};
