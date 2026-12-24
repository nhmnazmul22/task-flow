import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { Route, Routes, useParams } from "react-router";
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
const websiteBoard = { ...board, name: "Website board", projectId: project._id };
const mobileBoard = {
  ...board,
  _id: "board-2",
  name: "Mobile board",
  projectId: otherProject._id,
};
const personalBoard = { ...board, _id: "board-3", name: "Personal board" };

let availableBoards = [websiteBoard, mobileBoard, personalBoard];

const BoardTarget = () => {
  const { boardId } = useParams();
  return <p data-testid="active-board">{boardId}</p>;
};

const renderBoards = (route = `/app/workspaces/${WORKSPACE_ID}/boards`) =>
  renderRoutes(
    <Routes>
      <Route
        path="/app/workspaces/:workspaceId/boards"
        element={<Boards />}
      />
      <Route
        path="/app/workspaces/:workspaceId/boards/:boardId"
        element={<BoardTarget />}
      />
    </Routes>,
    [route],
  );

beforeEach(() => {
  localStorage.clear();
  availableBoards = [websiteBoard, mobileBoard, personalBoard];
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
      jsonOk(availableBoards),
    ),
    http.post(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards`, async ({ request }) => {
      const body = (await request.json()) as { name: string };
      const created = { ...board, _id: "board-4", name: body.name };
      availableBoards = [...availableBoards, created];
      return jsonOk(created);
    }),
  );
});

describe("Boards", () => {
  it("redirects to the first board of the first project when no preference is stored", async () => {
    renderBoards();

    expect(await screen.findByTestId("active-board")).toHaveTextContent(
      websiteBoard._id,
    );
  });

  it("uses the stored project preference from localStorage", async () => {
    localStorage.setItem(
      `taskflow:selected-project:${WORKSPACE_ID}`,
      otherProject._id,
    );
    renderBoards();

    expect(await screen.findByTestId("active-board")).toHaveTextContent(
      mobileBoard._id,
    );
  });

  it("uses the stored project and board preferences from localStorage", async () => {
    const secondMobileBoard = { ...mobileBoard, _id: "board-5", name: "Mobile QA" };
    availableBoards = [websiteBoard, mobileBoard, secondMobileBoard];
    localStorage.setItem(
      `taskflow:selected-project:${WORKSPACE_ID}`,
      otherProject._id,
    );
    localStorage.setItem(
      `taskflow:selected-board:${WORKSPACE_ID}`,
      secondMobileBoard._id,
    );
    renderBoards();

    expect(await screen.findByTestId("active-board")).toHaveTextContent(
      secondMobileBoard._id,
    );
    expect(
      localStorage.getItem(`taskflow:selected-project:${WORKSPACE_ID}`),
    ).toBe(otherProject._id);
    expect(
      localStorage.getItem(`taskflow:selected-board:${WORKSPACE_ID}`),
    ).toBe(secondMobileBoard._id);
  });

  it("opens the project from the URL and remembers it", async () => {
    renderBoards(
      `/app/workspaces/${WORKSPACE_ID}/boards?project=${otherProject._id}`,
    );

    expect(await screen.findByTestId("active-board")).toHaveTextContent(
      mobileBoard._id,
    );
    expect(
      localStorage.getItem(`taskflow:selected-project:${WORKSPACE_ID}`),
    ).toBe(otherProject._id);
  });

  it("falls back to the first board when the stored project has none", async () => {
    localStorage.setItem(
      `taskflow:selected-project:${WORKSPACE_ID}`,
      "deleted-project",
    );
    renderBoards();

    expect(await screen.findByTestId("active-board")).toHaveTextContent(
      websiteBoard._id,
    );
  });

  it("lets owners create a board when the workspace has none", async () => {
    const user = userEvent.setup();
    availableBoards = [];
    renderBoards();

    await user.click(await screen.findByRole("button", { name: "Create board" }));
    await user.type(screen.getByLabelText("Board name"), "New board");
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Create board",
      }),
    );

    await waitFor(() => {
      expect(screen.getByTestId("active-board")).toHaveTextContent("board-4");
    });
  });
});
