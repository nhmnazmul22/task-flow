import { beforeEach, describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { Route, Routes } from "react-router";
import Boards from "@/pages/App/Boards";
import { API_BASE } from "@/test/constants";
import { authenticate, jsonOk, renderRoutes } from "@/test/render";
import {
  board,
  ownerMember,
  project,
  workspace,
  WORKSPACE_ID,
} from "@/test/fixtures";
import { server } from "@/test/server";

const otherProject = {
  ...project,
  _id: "project-2",
  name: "Mobile app",
  slug: "mobile-app",
};
const linkedBoard = { ...board, name: "Website board", projectId: project._id };
const otherBoard = { ...board, _id: "board-2", name: "Mobile board", projectId: otherProject._id };

beforeEach(() => {
  authenticate();
  server.use(
    http.get(`${API_BASE}/workspaces`, () => jsonOk([workspace])),
    http.get(`${API_BASE}/workspaces/members/${WORKSPACE_ID}`, () =>
      jsonOk([ownerMember]),
    ),
    http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/projects`, () =>
      jsonOk([project, otherProject]),
    ),
    http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards`, () =>
      jsonOk([linkedBoard, otherBoard]),
    ),
  );
});

const renderBoards = (route = `/app/workspaces/${WORKSPACE_ID}/boards`) =>
  renderRoutes(
    <Routes>
      <Route
        path="/app/workspaces/:workspaceId/boards"
        element={<Boards />}
      />
    </Routes>,
    [route],
  );

describe("Boards project tabs", () => {
  it("filters boards by project name and restores all boards", async () => {
    const user = userEvent.setup();
    renderBoards();

    expect(await screen.findByText("Website board")).toBeInTheDocument();
    expect(screen.getByText("Mobile board")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: project.name }),
    );

    expect(screen.getByText("Website board")).toBeInTheDocument();
    expect(screen.queryByText("Mobile board")).toBeNull();

    await user.click(screen.getByRole("button", { name: "All boards" }));

    expect(screen.getByText("Mobile board")).toBeInTheDocument();
  });

  it("honors a project query parameter from the sidebar", async () => {
    renderBoards(
      `/app/workspaces/${WORKSPACE_ID}/boards?project=${otherProject._id}`,
    );

    expect(await screen.findByText("Mobile board")).toBeInTheDocument();
    expect(screen.queryByText("Website board")).toBeNull();
  });
});
