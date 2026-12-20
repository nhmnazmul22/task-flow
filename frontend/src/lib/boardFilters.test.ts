import { describe, expect, it } from "vitest";
import {
  filterAndSortTasks,
  hasBoardFilters,
  readBoardFilters,
  writeBoardFilters,
} from "@/lib/boardFilters";
import type { Task } from "@/types/task";

const task = (overrides: Partial<Task>): Task => ({
  _id: overrides._id ?? "task",
  tenant: "tenant",
  workspaceId: "workspace",
  boardId: "board",
  columnId: "column",
  title: overrides.title ?? "Task",
  status: "backlog",
  priority: overrides.priority ?? "medium",
  assignee: overrides.assignee ?? null,
  dueDate: overrides.dueDate ?? null,
  createdBy: "user",
  position: overrides.position ?? 0,
});

describe("board filters", () => {
  it("round-trips filters through URL search params", () => {
    const filters = readBoardFilters(
      new URLSearchParams("q=login&assignee=user-1&priority=high&mine=1&sort=dueDate"),
    );

    expect(filters).toEqual({
      search: "login",
      assignee: "user-1",
      priority: "high",
      mine: true,
      sort: "dueDate",
    });
    expect(writeBoardFilters(filters).toString()).toBe(
      "q=login&assignee=user-1&priority=high&mine=1&sort=dueDate",
    );
    expect(hasBoardFilters(filters)).toBe(true);
  });

  it("filters by search, priority, and the current user", () => {
    const tasks = [
      task({ _id: "1", title: "Fix login", priority: "high", assignee: "me" }),
      task({ _id: "2", title: "Fix logout", priority: "low", assignee: "me" }),
      task({ _id: "3", title: "Fix login copy", priority: "high", assignee: "you" }),
    ];

    const result = filterAndSortTasks(
      tasks,
      {
        search: "login",
        assignee: "",
        priority: "high",
        mine: true,
        sort: "position",
      },
      "me",
    );

    expect(result.map((item) => item._id)).toEqual(["1"]);
  });

  it("sorts by priority and due date", () => {
    const tasks = [
      task({ _id: "1", priority: "low", position: 0 }),
      task({ _id: "2", priority: "urgent", position: 1 }),
      task({ _id: "3", dueDate: "2026-01-01", position: 2 }),
      task({ _id: "4", dueDate: "2026-01-02", position: 3 }),
    ];
    const base = {
      search: "",
      assignee: "",
      priority: "",
      mine: false,
      sort: "priority" as const,
    };

    expect(
      filterAndSortTasks(tasks, base).map((item) => item._id),
    ).toEqual(["2", "3", "4", "1"]);
    expect(
      filterAndSortTasks(tasks, { ...base, sort: "dueDate" }).map(
        (item) => item._id,
      ),
    ).toEqual(["3", "4", "1", "2"]);
  });
});
