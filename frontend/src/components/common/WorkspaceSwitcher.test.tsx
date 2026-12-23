import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { Route, Routes, useParams } from "react-router";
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
let availableWorkspaces = [workspace, secondWorkspace];

const ActiveWorkspace = () => {
  const { workspaceId } = useParams();
  return <p data-testid="active-workspace">{workspaceId}</p>;
};

const renderSwitcher = () =>
  renderRoutes(
    <Routes>
      <Route
        path="/app/workspaces/:workspaceId/*"
        element={
          <>
            <WorkspaceSwitcher />
            <ActiveWorkspace />
          </>
        }
      />
    </Routes>,
    [`/app/workspaces/${WORKSPACE_ID}`],
  );

beforeEach(() => {
  availableWorkspaces = [workspace, secondWorkspace];
  authenticate();
  server.use(
    http.get(`${API_BASE}/auth/me`, () =>
      jsonOk({ ...testUser, tenantId: tenant }),
    ),
    http.get(`${API_BASE}/auth/organizations`, () =>
      jsonOk([{ _id: tenant, name: "Nazmul's Organization" }]),
    ),
    http.get(`${API_BASE}/workspaces`, () => jsonOk(availableWorkspaces)),
    http.post(`${API_BASE}/workspaces/create`, async ({ request }) => {
      const body = (await request.json()) as { name: string };
      const created = {
        ...workspace,
        _id: "workspace-3",
        name: body.name,
        slug: "new-team",
      };
      availableWorkspaces = [...availableWorkspaces, created];
      return jsonOk(created);
    }),
  );
});

describe("WorkspaceSwitcher", () => {
  it("shows the organization label and styled workspace options", async () => {
    const user = userEvent.setup();
    renderSwitcher();

    const trigger = await screen.findByRole("button", {
      name: "Nazmul's Organization",
    });
    expect(trigger).toHaveTextContent("Acme");

    await user.click(trigger);

    expect(screen.getByRole("option", { name: "Acme" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("option", { name: "Side project" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(
      screen.getByRole("button", { name: "Create new workspace" }),
    ).toBeInTheDocument();
  });

  it("navigates to the selected workspace", async () => {
    const user = userEvent.setup();
    renderSwitcher();

    await user.click(
      await screen.findByRole("button", { name: "Nazmul's Organization" }),
    );
    await user.click(screen.getByRole("option", { name: "Side project" }));

    await waitFor(() => {
      expect(screen.getByTestId("active-workspace")).toHaveTextContent(
        secondWorkspace._id,
      );
    });
  });

  it("creates a workspace from the dropdown action", async () => {
    const user = userEvent.setup();
    renderSwitcher();

    await user.click(
      await screen.findByRole("button", { name: "Nazmul's Organization" }),
    );
    await user.click(screen.getByRole("button", { name: "Create new workspace" }));

    expect(screen.getByRole("dialog", { name: "New workspace" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Name"), "New team");
    await user.click(screen.getByRole("button", { name: "Create workspace" }));

    await waitFor(() => {
      expect(screen.getByTestId("active-workspace")).toHaveTextContent(
        "workspace-3",
      );
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
