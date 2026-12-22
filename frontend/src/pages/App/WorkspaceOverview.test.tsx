import { beforeEach, describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { http } from "msw";
import { Route, Routes } from "react-router";
import WorkspaceOverview from "@/pages/App/WorkspaceOverview";
import { API_BASE } from "@/test/constants";
import { authenticate, jsonOk, renderRoutes } from "@/test/render";
import {
  ownerMember,
  TEAMMATE_ID,
  workspace,
  WORKSPACE_ID,
} from "@/test/fixtures";
import { server } from "@/test/server";

const managedWorkspace = { ...workspace, owner: TEAMMATE_ID };
let currentRole = "admin";

beforeEach(() => {
  authenticate();
  server.use(
    http.get(`${API_BASE}/workspaces`, () => jsonOk([managedWorkspace])),
    http.get(`${API_BASE}/workspaces/members/${WORKSPACE_ID}`, () =>
      jsonOk([{ ...ownerMember, role: currentRole }]),
    ),
  );
});

const renderOverview = () =>
  renderRoutes(
    <Routes>
      <Route
        path="/app/workspaces/:workspaceId"
        element={<WorkspaceOverview />}
      />
    </Routes>,
    [`/app/workspaces/${WORKSPACE_ID}`],
  );

describe("WorkspaceOverview role gating", () => {
  it("shows edit and delete actions to workspace admins", async () => {
    currentRole = "admin";
    renderOverview();

    expect(await screen.findByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("hides edit and delete actions from regular members", async () => {
    currentRole = "member";
    renderOverview();

    expect(
      await screen.findByRole("heading", { name: workspace.name }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  });
});
