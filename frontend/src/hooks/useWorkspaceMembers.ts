import { useCallback, useEffect, useState } from "react";
import { getErrorMessage, getErrorStatus } from "@/lib/errors";
import { invitationService } from "@/services/invitation.service";
import { workspaceMemberService } from "@/services/workspaceMember.service";
import type { Invitation } from "@/types/invitation";
import type { WorkspaceMember } from "@/types/workspace";

export const useWorkspaceMembers = (workspaceId: string) => {
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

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
    setErrorStatus(null);
    try {
      setMembers(await fetchMembers());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      setErrorStatus(getErrorStatus(loadError));
    } finally {
      setLoading(false);
    }
  }, [fetchMembers]);

  useEffect(() => {
    fetchMembers()
      .then((data) => {
        setMembers(data);
        setError(null);
        setErrorStatus(null);
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
        setErrorStatus(getErrorStatus(loadError));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [fetchMembers]);

  return { members, loading, error, errorStatus, reload };
};

export const useWorkspaceInvitations = (
  workspaceId: string,
  enabled: boolean,
) => {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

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
    setErrorStatus(null);
    try {
      setInvitations(await fetchInvitations());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      setErrorStatus(getErrorStatus(loadError));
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
        setErrorStatus(null);
      })
      .catch((loadError: unknown) => {
        setError(getErrorMessage(loadError));
        setErrorStatus(getErrorStatus(loadError));
      })
      .finally(() => {
        setSettled(true);
      });
  }, [enabled, fetchInvitations]);

  return {
    invitations,
    loading: enabled && !settled,
    error,
    errorStatus,
    reload,
  };
};
