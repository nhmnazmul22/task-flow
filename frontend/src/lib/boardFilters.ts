import { TASK_PRIORITIES, type Task, type TaskPriority } from "@/types/task";

export type BoardSort = "position" | "priority" | "dueDate";

export type BoardFilters = {
  search: string;
  assignee: string;
  priority: string;
  mine: boolean;
  sort: BoardSort;
};

const sortValues: BoardSort[] = ["position", "priority", "dueDate"];
const priorityOrder: Record<TaskPriority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const readBoardFilters = (params: URLSearchParams): BoardFilters => {
  const sort = params.get("sort");

  return {
    search: params.get("q") ?? "",
    assignee: params.get("assignee") ?? "",
    priority: params.get("priority") ?? "",
    mine: params.get("mine") === "1",
    sort: sortValues.includes(sort as BoardSort) ? (sort as BoardSort) : "position",
  };
};

export const writeBoardFilters = (
  filters: BoardFilters,
): URLSearchParams => {
  const params = new URLSearchParams();

  if (filters.search.trim()) {
    params.set("q", filters.search.trim());
  }
  if (filters.assignee) {
    params.set("assignee", filters.assignee);
  }
  if (filters.priority) {
    params.set("priority", filters.priority);
  }
  if (filters.mine) {
    params.set("mine", "1");
  }
  if (filters.sort !== "position") {
    params.set("sort", filters.sort);
  }

  return params;
};

export const hasBoardFilters = (filters: BoardFilters): boolean =>
  Boolean(
    filters.search.trim() ||
      filters.assignee ||
      filters.priority ||
      filters.mine ||
      filters.sort !== "position",
  );

export const filterAndSortTasks = (
  tasks: Task[],
  filters: BoardFilters,
  currentUserId?: string,
): Task[] => {
  const search = filters.search.trim().toLowerCase();
  const priority = TASK_PRIORITIES.find((item) => item === filters.priority);

  const visible = tasks.filter((task) => {
    if (search && !task.title.toLowerCase().includes(search)) {
      return false;
    }
    if (filters.assignee && task.assignee !== filters.assignee) {
      return false;
    }
    if (priority && task.priority !== priority) {
      return false;
    }
    if (filters.mine && task.assignee !== currentUserId) {
      return false;
    }

    return true;
  });

  if (filters.sort === "position") {
    return visible.sort((a, b) => a.position - b.position);
  }

  if (filters.sort === "priority") {
    return visible.sort(
      (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority],
    );
  }

  return visible.sort((a, b) => {
    if (!a.dueDate && !b.dueDate) {
      return a.position - b.position;
    }
    if (!a.dueDate) {
      return 1;
    }
    if (!b.dueDate) {
      return -1;
    }

    return (
      new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime() ||
      a.position - b.position
    );
  });
};
