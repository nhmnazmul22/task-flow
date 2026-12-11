import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { HttpResponse, http } from "msw";
import Workspaces from "@/pages/App/Workspaces";
import { API_BASE } from "@/test/constants";
import { workspace } from "@/test/fixtures";
import { authenticate, jsonOk, renderRoutes } from "@/test/render";
import { server } from "@/test/server";
import type { Workspace } from "@/types/workspace";

const routes = (
  <Routes>
    <Route path="/app/workspaces" element={<Workspaces />} />
    <Route
      path="/app/workspaces/:workspaceId"
      element={<div>workspace-overview</div>}
    />
  </Routes>
);

const listWorkspaces = (items: Workspace[]) =>
  server.use(
    http.get(`${API_BASE}/workspaces`, () => jsonOk(items, "Workspaces fetched")),
  );

describe("Workspaces", () => {
  it("lists the workspaces the user belongs to", async () => {
    authenticate();
    listWorkspaces([workspace]);

    renderRoutes(routes, ["/app/workspaces"]);

    expect(await screen.findByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("/acme")).toBeInTheDocument();
  });

  it("shows an empty state when there are no workspaces", async () => {
    authenticate();
    listWorkspaces([]);

    renderRoutes(routes, ["/app/workspaces"]);

    expect(await screen.findByText("No workspaces yet")).toBeInTheDocument();
  });

  it("shows an access message when the list is forbidden", async () => {
    authenticate();
    server.use(
      http.get(`${API_BASE}/workspaces`, () =>
        HttpResponse.json(
          { success: false, message: "Forbidden" },
          { status: 403 },
        ),
      ),
    );

    renderRoutes(routes, ["/app/workspaces"]);

    expect(
      await screen.findByText("You do not have access"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
  });

  it("creates a workspace and opens it", async () => {
    authenticate();
    listWorkspaces([]);
    server.use(
      http.post(`${API_BASE}/workspaces/create`, () =>
        jsonOk(workspace, "Workspace created"),
      ),
    );
    const user = userEvent.setup();
    renderRoutes(routes, ["/app/workspaces"]);

    await screen.findByText("No workspaces yet");
    await user.click(screen.getByRole("button", { name: "New workspace" }));

    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Name"), "Acme");
    await user.click(
      within(dialog).getByRole("button", { name: "Create workspace" }),
    );

    await waitFor(() => {
      expect(screen.getByText("workspace-overview")).toBeInTheDocument();
    });
  });
});
