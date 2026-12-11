import { describe, expect, it } from "vitest";
import { loginSchema, resetPasswordSchema } from "@/lib/authValidation";
import { boardColumnSchema, boardSchema } from "@/lib/boardValidation";
import { projectSchema } from "@/lib/projectValidation";
import { taskSchema } from "@/lib/taskValidation";
import { workspaceSchema } from "@/lib/workspaceValidation";

describe("auth validation", () => {
  it("requires a valid email and an eight character password", () => {
    const result = loginSchema.safeParse({ email: "nope", password: "short" });

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }

    const fields = result.error.flatten().fieldErrors;
    expect(fields.email?.[0]).toBe("Enter a valid email address");
    expect(fields.password?.[0]).toBe("Password must be at least 8 characters");
  });

  it("rejects mismatched password confirmation", () => {
    const result = resetPasswordSchema.safeParse({
      newPassword: "password123",
      confirmNewPassword: "password456",
    });

    expect(result.success).toBe(false);
  });
});

describe("workspace and project validation", () => {
  it("requires a workspace name", () => {
    const result = workspaceSchema.safeParse({ name: "", slug: "" });

    expect(result.success).toBe(false);
  });

  it("accepts a valid slug and rejects invalid casing", () => {
    expect(
      workspaceSchema.safeParse({ name: "Product team", slug: "product-team" })
        .success,
    ).toBe(true);
    expect(
      workspaceSchema.safeParse({ name: "Product team", slug: "Product Team" })
        .success,
    ).toBe(false);
  });

  it("requires a project slug", () => {
    const result = projectSchema.safeParse({
      name: "Website redesign",
      slug: "",
    });

    expect(result.success).toBe(false);
  });
});

describe("board and task validation", () => {
  it("requires a board name", () => {
    expect(boardSchema.safeParse({ name: "  " }).success).toBe(false);
  });

  it("limits column status to the supported workflow statuses", () => {
    expect(
      boardColumnSchema.safeParse({ title: "Review", status: "QA" }).success,
    ).toBe(true);
    expect(
      boardColumnSchema.safeParse({ title: "Review", status: "unknown" }).success,
    ).toBe(false);
  });

  it("requires a task title and column", () => {
    const result = taskSchema.safeParse({
      title: "",
      columnId: "",
      priority: "medium",
      description: "",
      assignee: "",
      dueDate: "",
    });

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }

    const fields = result.error.flatten().fieldErrors;
    expect(fields.title?.[0]).toBe("Task title is required");
    expect(fields.columnId?.[0]).toBe("Column is required");
  });
});
