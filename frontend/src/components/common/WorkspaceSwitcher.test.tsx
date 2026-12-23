import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { Route, Routes } from "react-router";
import WorkspaceSwitcher from "@/components/common/WorkspaceSwitcher";
import { API_BASE } from "@/test/constants";
import { authenticate, jsonOk, renderRoutes } from "@/test/render";
import { testUser, workspace, WORKSPACE_ID } from "@/test/fixtures";
import { server } from "@/test/server";

const secondWorkspace = {
  ...workspace,
  _id: "workspace-2",
  name: "Side project",
  slug: "side-project",
};
const tenant = "tenant-1";

beforeEach(() => {
  authenticate();
  server.use(
    http.get(`${API_BASE}/auth/me`, () =>
      jsonOk({ ...testUser, tenantId: tenant }),
    ),
    http.get(`${API_BASE}/auth/organizations`, () =>
      jsonOk([{ _id: tenant, name: "Nazmul's Organization" }]),
    ),
    http.get(`${API_BASE}/workspaces`, () =>
      jsonOk([workspace, secondWorkspace]),
    ),
  );
});

describe("WorkspaceSwitcher", () => {
  it("shows the current organization name above workspace options", async () => {
    renderRoutes(
      <Routes>
        <Route
          path="/app/workspaces/:workspaceId/*"
          element={<WorkspaceSwitcher />}
        />
      </Routes>,
      [`/app/workspaces/${WORKSPACE_ID}`],
    );

    expect(await screen.findByLabelText("Nazmul's Organization")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Acme" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Side project" })).toBeInTheDocument();
  });

  it("navigates to the selected workspace", async () => {
    const user = userEvent.setup();
    renderRoutes(
      <Routes>
        <Route
          path="/app/workspaces/:workspaceId/*"
          element={<WorkspaceSwitcher />}
        />
      </Routes>,
      [`/app/workspaces/${WORKSPACE_ID}`],
    );

    const select = await screen.findByLabelText("Nazmul's Organization");
    await user.selectOptions(select, secondWorkspace._id);

    await waitFor(() => {
      expect(select).toHaveValue(secondWorkspace._id);
    });
  });
});
