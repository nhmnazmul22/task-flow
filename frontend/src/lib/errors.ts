import { ApiError } from "@/types/api";

export const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Something went wrong";

export const getErrorStatus = (error: unknown): number | null =>
  error instanceof ApiError ? error.status : null;
