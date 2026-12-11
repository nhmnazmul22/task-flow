import { describe, expect, it, vi } from "vitest";
import { HttpResponse, http } from "msw";
import { apiRequest, UNAUTHORIZED_EVENT } from "@/lib/apiClient";
import { ApiError } from "@/types/api";
import { API_BASE } from "@/test/constants";
import { server } from "@/test/server";

describe("apiRequest", () => {
  it("returns parsed JSON on success", async () => {
    server.use(
      http.get(`${API_BASE}/health`, () =>
        HttpResponse.json({ success: true, message: "OK", data: { status: "up" } }),
      ),
    );

    const result = await apiRequest<{ data: { status: string } }>("/health");

    expect(result.data.status).toBe("up");
  });

  it("returns undefined for empty 204 responses", async () => {
    server.use(
      http.delete(`${API_BASE}/resource`, () => new HttpResponse(null, { status: 204 })),
    );

    await expect(apiRequest("/resource", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("throws ApiError with server details", async () => {
    server.use(
      http.get(`${API_BASE}/broken`, () =>
        HttpResponse.json(
          {
            success: false,
            message: "Validation failed",
            errors: { email: ["Email is required"] },
          },
          { status: 422 },
        ),
      ),
    );

    await expect(apiRequest("/broken")).rejects.toMatchObject({
      name: "ApiError",
      status: 422,
      message: "Validation failed",
      errors: { email: ["Email is required"] },
    });
  });

  it("emits an unauthorized event for protected endpoints", async () => {
    const listener = vi.fn();
    window.addEventListener(UNAUTHORIZED_EVENT, listener);
    server.use(
      http.get(`${API_BASE}/workspaces`, () =>
        HttpResponse.json({ success: false, message: "Unauthorized" }, { status: 401 }),
      ),
    );

    await expect(apiRequest("/workspaces")).rejects.toBeInstanceOf(ApiError);
    expect(listener).toHaveBeenCalledTimes(1);

    window.removeEventListener(UNAUTHORIZED_EVENT, listener);
  });

  it("does not emit an unauthorized event for auth endpoints", async () => {
    const listener = vi.fn();
    window.addEventListener(UNAUTHORIZED_EVENT, listener);
    server.use(
      http.post(`${API_BASE}/auth/login`, () =>
        HttpResponse.json(
          { success: false, message: "Invalid credentials" },
          { status: 401 },
        ),
      ),
    );

    await expect(
      apiRequest("/auth/login", { method: "POST", body: {} }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(listener).not.toHaveBeenCalled();

    window.removeEventListener(UNAUTHORIZED_EVENT, listener);
  });
});
