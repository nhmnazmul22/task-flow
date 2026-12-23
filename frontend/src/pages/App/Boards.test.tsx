import { beforeEach, describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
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

const renderBoards = () =>
  renderRoutes(
    <Routes>
      <Route
        path="/app/workspaces/:workspaceId/boards"
        element={<Boards />}
      />
    </Routes>,
    [`/app/workspaces/${WORKSPACE_ID}/boards`],
  );

describe("Boards", () => {
  it("lists every board without project filter tabs", async () => {
    renderBoards();

    expect(await screen.findByText("Website board")).toBeInTheDocument();
    expect(screen.getByText("Mobile board")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "All boards" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Unassigned" }),
    ).toBeNull();
  });
});
