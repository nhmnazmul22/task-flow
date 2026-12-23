import { beforeEach, describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { http } from "msw";
import { Route, Routes } from "react-router";
import WorkspaceNav from "@/components/layout/WorkspaceNav";
import { API_BASE } from "@/test/constants";
import { authenticate, jsonOk, renderRoutes } from "@/test/render";
import { board, workspace, WORKSPACE_ID } from "@/test/fixtures";
import { server } from "@/test/server";

beforeEach(() => {
  authenticate();
  server.use(
    http.get(`${API_BASE}/workspaces`, () => jsonOk([workspace])),
    http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards`, () =>
      jsonOk([board]),
    ),
  );
});

const renderNav = () =>
  renderRoutes(
    <Routes>
      <Route
        path="/app/workspaces/:workspaceId/*"
        element={<WorkspaceNav />}
      />
    </Routes>,
    [`/app/workspaces/${WORKSPACE_ID}`],
  );

describe("WorkspaceNav", () => {
  it("shows the level-one workspace links with Board singular", async () => {
    renderNav();

    expect(await screen.findByRole("link", { name: "Overview" })).toHaveAttribute(
      "href",
      `/app/workspaces/${WORKSPACE_ID}`,
    );
    expect(screen.getByRole("link", { name: "Members" })).toHaveAttribute(
      "href",
      `/app/workspaces/${WORKSPACE_ID}/members`,
    );
    expect(screen.getByRole("link", { name: "Projects" })).toHaveAttribute(
      "href",
      `/app/workspaces/${WORKSPACE_ID}/projects`,
    );
    expect(screen.getByRole("link", { name: "Board" })).toHaveAttribute(
      "href",
      `/app/workspaces/${WORKSPACE_ID}/boards`,
    );
  });

  it("does not show a board submenu under Board", async () => {
    renderNav();

    expect(await screen.findByRole("link", { name: "Board" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Sprint board" })).toBeNull();
  });
});
