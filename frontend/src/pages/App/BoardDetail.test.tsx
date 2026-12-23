import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Route, Routes } from "react-router";
import BoardDetail from "@/pages/App/BoardDetail";
import { API_BASE } from "@/test/constants";
import { authenticate, jsonOk, renderRoutes } from "@/test/render";
import {
  board,
  columns,
  ownerMember,
  project,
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
    http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards`, () =>
      jsonOk([boardWithColumns]),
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

  it("drags a card to another column and saves its position", async () => {
    renderRoutes(
      <Routes>
        <Route
          path="/app/workspaces/:workspaceId/boards/:boardId"
          element={<BoardDetail />}
        />
      </Routes>,
      [`/app/workspaces/${WORKSPACE_ID}/boards/${board._id}`],
    );

    const card = await screen.findByRole("button", {
      name: /Fix login redirect/,
    });
    const emptyStage = (await screen.findAllByText("No cards in this stage"))[0];
    const targetColumn = emptyStage.parentElement as HTMLElement;

    fireEvent.dragStart(card);
    fireEvent.dragOver(targetColumn);
    fireEvent.drop(targetColumn);

    await waitFor(() => {
      expect(updateTaskSpy).toHaveBeenCalledWith({
        columnId: "column-todo",
        position: 0,
      });
    });
  });

  it("rolls back the optimistic move when the request fails", async () => {
    server.use(
      http.put(
        `${API_BASE}/workspaces/${WORKSPACE_ID}/boards/${board._id}/tasks/${task._id}`,
        () =>
          HttpResponse.json(
            { success: false, message: "Task could not be moved" },
            { status: 500 },
          ),
      ),
    );

    renderRoutes(
      <Routes>
        <Route
          path="/app/workspaces/:workspaceId/boards/:boardId"
          element={<BoardDetail />}
        />
      </Routes>,
      [`/app/workspaces/${WORKSPACE_ID}/boards/${board._id}`],
    );

    const card = await screen.findByRole("button", {
      name: /Fix login redirect/,
    });
    const targetColumn = (
      await screen.findAllByText("No cards in this stage")
    )[0].parentElement as HTMLElement;

    fireEvent.dragStart(card);
    fireEvent.dragOver(targetColumn);
    fireEvent.drop(targetColumn);

    expect(
      await screen.findByText("Task could not be moved"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Fix login redirect/ }),
    ).toBeInTheDocument();
  });
});

describe("BoardDetail project and board switchers", () => {
  const otherProject = {
    ...project,
    _id: "project-2",
    name: "Mobile app",
    slug: "mobile-app",
  };
  const websiteBoard = { ...boardWithColumns, projectId: project._id };
  const mobileBoard = {
    ...boardWithColumns,
    _id: "board-2",
    name: "Mobile board",
    projectId: otherProject._id,
  };
  const createdBoard = {
    ...boardWithColumns,
    _id: "board-3",
    name: "Launch board",
    projectId: project._id,
  };

  beforeEach(() => {
    localStorage.clear();
    server.use(
      http.get(`${API_BASE}/workspaces/members/${WORKSPACE_ID}`, () =>
        jsonOk([ownerMember]),
      ),
      http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/projects`, () =>
        jsonOk([project, otherProject]),
      ),
      http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards`, () =>
        jsonOk([websiteBoard, mobileBoard]),
      ),
      http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards/${board._id}`, () =>
        jsonOk(websiteBoard),
      ),
      http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards/board-2`, () =>
        jsonOk(mobileBoard),
      ),
      http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards/board-2/tasks`, () =>
        jsonOk([]),
      ),
      http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards/board-3`, () =>
        jsonOk(createdBoard),
      ),
      http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards/board-3/tasks`, () =>
        jsonOk([]),
      ),
      http.post(
        `${API_BASE}/workspaces/${WORKSPACE_ID}/boards`,
        () => jsonOk(createdBoard),
      ),
    );
  });

  const renderDetail = () =>
    renderRoutes(
      <Routes>
        <Route
          path="/app/workspaces/:workspaceId/boards/:boardId"
          element={<BoardDetail />}
        />
      </Routes>,
      [`/app/workspaces/${WORKSPACE_ID}/boards/${board._id}`],
    );

  it("shows one project selector with project options and a styled board scroller", async () => {
    const user = userEvent.setup();
    renderDetail();

    const projectSelect = await screen.findByRole("button", {
      name: "Select project",
    });
    expect(projectSelect).toHaveTextContent("Website redesign");
    expect(screen.queryByRole("button", { name: "Board" })).toBeNull();

    await user.click(projectSelect);
    const listbox = screen.getByRole("listbox");
    expect(within(listbox).getAllByRole("option")).toHaveLength(2);
    expect(within(listbox).queryByRole("option", { name: "Unassigned" })).toBeNull();

    const scroller = screen
      .getByRole("heading", { name: "Backlog" })
      .closest(".kanban-scroll");
    expect(scroller).toHaveClass("overflow-x-auto");
  });

  it("switches projects and remembers the selected project", async () => {
    const user = userEvent.setup();
    renderDetail();

    await user.click(
      await screen.findByRole("button", { name: "Select project" }),
    );
    await user.click(screen.getByRole("option", { name: "Mobile app" }));

    expect(
      await screen.findByRole("heading", { name: "Mobile board" }),
    ).toBeInTheDocument();
    expect(
      localStorage.getItem(`taskflow:selected-project:${WORKSPACE_ID}`),
    ).toBe(otherProject._id);
  });

  it("links the current unlinked board to the selected project", async () => {
    const user = userEvent.setup();
    const linkSpy = vi.fn();
    let currentBoard = boardWithColumns;
    server.use(
      http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards`, () =>
        jsonOk([currentBoard]),
      ),
      http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/boards/${board._id}`, () =>
        jsonOk(currentBoard),
      ),
      http.put(
        `${API_BASE}/workspaces/${WORKSPACE_ID}/boards/${board._id}`,
        async ({ request }) => {
          const body = (await request.json()) as { projectId: string };
          linkSpy(body);
          currentBoard = { ...boardWithColumns, projectId: body.projectId };
          return jsonOk(currentBoard);
        },
      ),
    );
    renderDetail();

    await user.click(
      await screen.findByRole("button", { name: "Select project" }),
    );
    await user.click(screen.getByRole("option", { name: "Website redesign" }));

    await waitFor(() => {
      expect(linkSpy).toHaveBeenCalledWith({ projectId: project._id });
    });
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Select project" }),
      ).toHaveTextContent("Website redesign");
    });
    expect(
      localStorage.getItem(`taskflow:selected-project:${WORKSPACE_ID}`),
    ).toBe(project._id);
  });

  it("shows a notice instead of opening a modal when the project has no board", async () => {
    const user = userEvent.setup();
    const emptyProject = {
      ...otherProject,
      _id: "project-3",
      name: "Docs",
      slug: "docs",
    };
    server.use(
      http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/projects`, () =>
        jsonOk([project, otherProject, emptyProject]),
      ),
    );
    renderDetail();

    await user.click(
      await screen.findByRole("button", { name: "Select project" }),
    );
    await user.click(screen.getByRole("option", { name: "Docs" }));

    expect(
      await screen.findByText("No board in Docs yet"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("creates a board from the project dropdown action", async () => {
    const user = userEvent.setup();
    renderDetail();

    await user.click(
      await screen.findByRole("button", { name: "Select project" }),
    );
    await user.click(screen.getByRole("button", { name: "Create new board" }));

    expect(screen.getByRole("dialog", { name: "New board" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Board name"), "Launch board");
    await user.click(screen.getByRole("button", { name: "Create board" }));

    expect(
      await screen.findByRole("heading", { name: "Launch board" }),
    ).toBeInTheDocument();
  });
});

describe("BoardDetail optimistic updates", () => {
  const renderDetail = () =>
    renderRoutes(
      <Routes>
        <Route
          path="/app/workspaces/:workspaceId/boards/:boardId"
          element={<BoardDetail />}
        />
      </Routes>,
      [`/app/workspaces/${WORKSPACE_ID}/boards/${board._id}`],
    );

  it("moves a dragged card immediately without a loading skeleton", async () => {
    let finishUpdate: () => void = () => {};
    const pendingUpdate = new Promise<void>((resolve) => {
      finishUpdate = resolve;
    });
    server.use(
      http.put(
        `${API_BASE}/workspaces/${WORKSPACE_ID}/boards/${board._id}/tasks/${task._id}`,
        async ({ request }) => {
          updateTaskSpy(await request.json());
          await pendingUpdate;
          return jsonOk({
            ...task,
            columnId: "column-todo",
            status: "task",
            position: 0,
          });
        },
      ),
    );

    renderDetail();
    const card = await screen.findByRole("button", {
      name: /Fix login redirect/,
    });
    const todoColumn = screen
      .getByRole("heading", { name: "To do" })
      .closest("section") as HTMLElement;
    const todoDropZone = todoColumn.querySelector("div.flex-1") as HTMLElement;

    fireEvent.dragStart(card);
    fireEvent.dragOver(todoDropZone);
    fireEvent.drop(todoDropZone);

    await waitFor(() => {
      expect(updateTaskSpy).toHaveBeenCalledTimes(1);
    });
    expect(
      within(todoColumn).getByRole("button", { name: /Fix login redirect/ }),
    ).toBeInTheDocument();
    expect(document.querySelector(".animate-pulse")).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Sprint board" }),
    ).toBeInTheDocument();

    finishUpdate();
    await waitFor(() => {
      expect(document.querySelector(".animate-pulse")).toBeNull();
    });
  });

  it("updates a card status immediately when saved from the task modal", async () => {
    const user = userEvent.setup();
    let finishUpdate: () => void = () => {};
    const pendingUpdate = new Promise<void>((resolve) => {
      finishUpdate = resolve;
    });
    server.use(
      http.get(`${API_BASE}/workspaces/members/${WORKSPACE_ID}`, () =>
        jsonOk([ownerMember]),
      ),
      http.put(
        `${API_BASE}/workspaces/${WORKSPACE_ID}/boards/${board._id}/tasks/${task._id}`,
        async ({ request }) => {
          updateTaskSpy(await request.json());
          await pendingUpdate;
          return jsonOk({
            ...task,
            columnId: "column-todo",
            status: "task",
            position: 0,
          });
        },
      ),
    );

    renderDetail();
    await user.click(
      await screen.findByRole("button", { name: /Fix login redirect/ }),
    );
    await user.selectOptions(await screen.findByLabelText("Column"), "column-todo");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(updateTaskSpy).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      within(
        screen.getByRole("heading", { name: "To do" }).closest("section") as HTMLElement,
      ).getByRole("button", { name: /Fix login redirect/ }),
    ).toBeInTheDocument();
    expect(document.querySelector(".animate-pulse")).toBeNull();

    finishUpdate();
    await waitFor(() => {
      expect(document.querySelector(".animate-pulse")).toBeNull();
    });
  });
});
