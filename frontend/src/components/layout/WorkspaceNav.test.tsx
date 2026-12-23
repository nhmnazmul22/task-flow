import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { http } from "msw";
import { Route, Routes } from "react-router";
import WorkspaceNav from "@/components/layout/WorkspaceNav";
import { API_BASE } from "@/test/constants";
import { authenticate, jsonOk, renderRoutes } from "@/test/render";
import {
  board,
  project,
  workspace,
  WORKSPACE_ID,
} from "@/test/fixtures";
import { server } from "@/test/server";

const linkedBoard = { ...board, name: "Website board", projectId: project._id };
const personalBoard = { ...board, _id: "board-2", name: "Personal board" };

beforeEach(() => {
  authenticate();
  server.use(
    http.get(`${API_BASE}/workspaces`, () => jsonOk([workspace])),
    http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/projects`, () =>
      jsonOk([project]),
    ),
    http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards`, () =>
      jsonOk([linkedBoard, personalBoard]),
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
  it("shows the workspace submenu and links to members, projects, and boards", async () => {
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
    expect(screen.getByRole("link", { name: "Boards" })).toHaveAttribute(
      "href",
      `/app/workspaces/${WORKSPACE_ID}/boards`,
    );
  });

  it("lists all boards directly without project or Unassigned group headings", async () => {
    renderNav();

    await waitFor(() => {
      expect(
        screen.getByRole("link", { name: "Website board" }),
      ).toHaveAttribute(
        "href",
        `/app/workspaces/${WORKSPACE_ID}/boards/${linkedBoard._id}`,
      );
    });
    expect(screen.getByRole("link", { name: "Personal board" })).toHaveAttribute(
      "href",
      `/app/workspaces/${WORKSPACE_ID}/boards/${personalBoard._id}`,
    );
    expect(screen.queryByText("Website redesign")).toBeNull();
    expect(screen.queryByText("Unassigned")).toBeNull();
  });
});
