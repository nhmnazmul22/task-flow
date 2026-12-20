import { useCallback, useEffect, useState } from "react";
import { getErrorMessage, getErrorStatus } from "@/lib/errors";
import { dashboardService } from "@/services/dashboard.service";
import type { PersonalTasksSummary } from "@/types/dashboard";

const emptySummary: PersonalTasksSummary = {
  counts: {
    assigned: 0,
    dueToday: 0,
    overdue: 0,
    completedThisWeek: 0,
  },
  groups: { dueToday: [], overdue: [], upcoming: [] },
};

export const usePersonalTasks = () => {
  const [summary, setSummary] = useState<PersonalTasksSummary>(emptySummary);
  const [settled, setSettled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

  const fetchPersonalTasks = useCallback(async () => {
    const response = await dashboardService.personalTasks();
    if (!response.success) {
      throw new Error(response.message);
    }
    return response.data;
  }, []);

  const reload = useCallback(async () => {
    setSettled(false);
    setError(null);
    setErrorStatus(null);
    try {
      setSummary(await fetchPersonalTasks());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      setErrorStatus(getErrorStatus(loadError));
    } finally {
      setSettled(true);
    }
  }, [fetchPersonalTasks]);

  useEffect(() => {
    fetchPersonalTasks()
      .then((data) => {
        setSummary(data);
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
  }, [fetchPersonalTasks]);

  return { summary, loading: !settled, error, errorStatus, reload };
};
