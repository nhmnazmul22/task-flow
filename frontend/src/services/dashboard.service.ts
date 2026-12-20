import { apiRequest } from "@/lib/apiClient";
import type { ApiResponse } from "@/types/api";
import type { PersonalTasksSummary } from "@/types/dashboard";

export const dashboardService = {
  personalTasks() {
    return apiRequest<ApiResponse<PersonalTasksSummary>>("/dashboard/tasks");
  },
};
