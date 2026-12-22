import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import WorkspaceLayout from "@/components/layout/WorkspaceLayout";
import { renderRoutes } from "@/test/render";
import { WORKSPACE_ID } from "@/test/fixtures";

const renderLayout = () =>
  renderRoutes(
    <Routes>
      <Route
        path="/app/workspaces/:workspaceId/*"
        element={<WorkspaceLayout />}
      >
        <Route index element={<p>Overview content</p>} />
        <Route path="members" element={<p>Members content</p>} />
      </Route>
    </Routes>,
    [`/app/workspaces/${WORKSPACE_ID}`],
  );

describe("WorkspaceLayout", () => {
  it("shows tabs for every workspace section", () => {
    renderLayout();

    const nav = screen.getByRole("navigation", { name: "Workspace navigation" });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Members" })).toHaveAttribute(
      "href",
      `/app/workspaces/${WORKSPACE_ID}/members`,
    );
    expect(screen.getByRole("link", { name: "Projects" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Boards" })).toBeInTheDocument();
    expect(screen.getByText("Overview content")).toBeInTheDocument();
  });
});
