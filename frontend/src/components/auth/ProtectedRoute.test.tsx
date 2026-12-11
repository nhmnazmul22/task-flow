import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { HttpResponse, http } from "msw";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { apiRequest } from "@/lib/apiClient";
import { API_BASE } from "@/test/constants";
import { authenticate, renderRoutes } from "@/test/render";
import { server } from "@/test/server";

const routes = (
  <Routes>
    <Route path="/login" element={<div>login-page</div>} />
    <Route element={<ProtectedRoute />}>
      <Route path="/app" element={<div>app-home</div>} />
    </Route>
  </Routes>
);

describe("ProtectedRoute", () => {
  it("shows the loading state while the session is resolved", () => {
    server.use(
      http.get(`${API_BASE}/auth/me`, () => new Promise(() => {})),
    );

    renderRoutes(routes, ["/app"]);

    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("redirects anonymous visitors to the login page", async () => {
    renderRoutes(routes, ["/app"]);

    expect(await screen.findByText("login-page")).toBeInTheDocument();
    expect(screen.queryByText("app-home")).not.toBeInTheDocument();
  });

  it("renders the protected page for a signed-in user", async () => {
    authenticate();

    renderRoutes(routes, ["/app"]);

    expect(await screen.findByText("app-home")).toBeInTheDocument();
  });

  it("sends the user back to login when the session expires", async () => {
    authenticate();

    renderRoutes(routes, ["/app"]);
    expect(await screen.findByText("app-home")).toBeInTheDocument();

    server.use(
      http.get(`${API_BASE}/workspaces`, () =>
        HttpResponse.json(
          { success: false, message: "Unauthorized" },
          { status: 401 },
        ),
      ),
    );

    await expect(apiRequest("/workspaces")).rejects.toBeDefined();

    await waitFor(() => {
      expect(screen.getByText("login-page")).toBeInTheDocument();
    });
  });
});
