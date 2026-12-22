import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { Route, Routes } from "react-router";
import BoardDetail from "@/pages/App/BoardDetail";
import { API_BASE } from "@/test/constants";
import { authenticate, jsonOk, renderRoutes } from "@/test/render";
import {
  board,
  columns,
  task,
  teammateUser,
  testUser,
  WORKSPACE_ID,
} from "@/test/fixtures";
import { server } from "@/test/server";

const developerMember = {
  _id: "member-dev",
  workspaceId: WORKSPACE_ID,
  userId: {
    _id: testUser._id,
    fullName: testUser.fullName,
    email: testUser.email,
  },
  role: "developer",
  isActive: true,
};

const boardWithColumns = { ...board, columns };

const updateTaskSpy = vi.fn();

beforeEach(() => {
  updateTaskSpy.mockReset();
  authenticate();

  server.use(
    http.get(`${API_BASE}/workspaces`, () => jsonOk([])),
    http.get(`${API_BASE}/workspaces/members/${WORKSPACE_ID}`, () =>
      jsonOk([developerMember]),
    ),
    http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/projects`, () =>
      jsonOk([]),
    ),
    http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards/${board._id}`, () =>
      jsonOk(boardWithColumns),
    ),
    http.get(
      `${API_BASE}/workspaces/${WORKSPACE_ID}/boards/${board._id}/tasks`,
      () => jsonOk([{ ...task, assignee: teammateUser._id }]),
    ),
    http.put(
      `${API_BASE}/workspaces/${WORKSPACE_ID}/boards/${board._id}/tasks/${task._id}`,
      async ({ request }) => {
        updateTaskSpy(await request.json());
        return jsonOk({ ...task, columnId: "column-todo" });
      },
    ),
  );
});

describe("BoardDetail for regular members", () => {
  it("loads task cards and allows moving an unassigned card between columns", async () => {
    const user = userEvent.setup();
    renderRoutes(
      <Routes>
        <Route
          path="/app/workspaces/:workspaceId/boards/:boardId"
          element={<BoardDetail />}
        />
      </Routes>,
      [`/app/workspaces/${WORKSPACE_ID}/boards/${board._id}`],
    );

    expect(
      await screen.findByRole("heading", { name: "Sprint board" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: /Fix login redirect/ }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Fix login redirect/ }));

    expect(await screen.findByLabelText("Title")).toBeDisabled();
    expect(screen.getByLabelText("Column")).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();

    await user.selectOptions(screen.getByLabelText("Column"), "column-todo");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(updateTaskSpy).toHaveBeenCalledWith({ columnId: "column-todo" });
    });
  });
});
