import { ApiError, type ApiFailure } from "@/types/api";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

const isFormData = (value: unknown): value is FormData =>
  typeof FormData !== "undefined" && value instanceof FormData;

export const UNAUTHORIZED_EVENT = "taskflow:unauthorized";

const isAuthPath = (path: string) => path.startsWith("/auth/");

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { body, headers, ...rest } = options;
  const requestHeaders = new Headers(headers);

  let requestBody: BodyInit | undefined;
  if (body !== undefined) {
    if (isFormData(body)) {
      requestBody = body;
    } else {
      requestHeaders.set("Content-Type", "application/json");
      requestBody = JSON.stringify(body);
    }
  }

  const response = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    ...rest,
    headers: requestHeaders,
    body: requestBody,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let data: unknown = null;

  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      data = { success: false, message: text };
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !isAuthPath(path)) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }

    const failure = (data ?? {
      success: false,
      message: "Request failed",
    }) as Partial<ApiFailure>;

    throw new ApiError(
      failure.message ?? "Request failed",
      response.status,
      failure.errors,
    );
  }

  return data as T;
}
