import { beforeEach, describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { http } from "msw";
import { Outlet, Route, Routes } from "react-router";
import AppLayout from "@/components/layout/AppLayout";
import { API_BASE } from "@/test/constants";
import { authenticate, jsonOk, renderRoutes } from "@/test/render";
import {
  board,
  project,
  workspace,
  WORKSPACE_ID,
} from "@/test/fixtures";
import { server } from "@/test/server";

beforeEach(() => {
  authenticate();
  server.use(
    http.get(`${API_BASE}/auth/organizations`, () =>
      jsonOk([{ _id: "tenant-1", name: "Nazmul's Organization" }]),
    ),
    http.get(`${API_BASE}/workspaces`, () => jsonOk([workspace])),
    http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/projects`, () =>
      jsonOk([project]),
    ),
    http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards`, () =>
      jsonOk([{ ...board, projectId: project._id }]),
    ),
  );
});

describe("AppLayout workspace sidebar", () => {
  it("shows the workspace submenu when inside a workspace route", async () => {
    renderRoutes(
      <Routes>
        <Route path="/app" element={<AppLayout />}>
          <Route path="workspaces/:workspaceId" element={<Outlet />}>
            <Route index element={<p>Overview content</p>} />
          </Route>
        </Route>
      </Routes>,
      [`/app/workspaces/${WORKSPACE_ID}`],
    );

    expect(
      await screen.findByRole("link", { name: "Members" }),
    ).toHaveAttribute("href", `/app/workspaces/${WORKSPACE_ID}/members`);
    expect(screen.getByRole("link", { name: "Projects" })).toHaveAttribute(
      "href",
      `/app/workspaces/${WORKSPACE_ID}/projects`,
    );
    expect(screen.getByRole("link", { name: "Boards" })).toHaveAttribute(
      "href",
      `/app/workspaces/${WORKSPACE_ID}/boards`,
    );
  });

  it("shows workspace submenus on the dashboard without a workspace menu", async () => {
    renderRoutes(
      <Routes>
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<p>Dashboard content</p>} />
        </Route>
      </Routes>,
      ["/app"],
    );

    expect(await screen.findByText("Dashboard content")).toBeInTheDocument();
    expect(
      await screen.findByRole("link", { name: "Members" }),
    ).toHaveAttribute("href", `/app/workspaces/${WORKSPACE_ID}/members`);
    expect(screen.queryByRole("link", { name: "Workspaces" })).toBeNull();
    expect(screen.getByLabelText("Nazmul's Organization")).toHaveValue(
      WORKSPACE_ID,
    );
  });
});
