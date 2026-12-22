import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { Route, Routes } from "react-router";
import Members from "@/pages/App/Members";
import { API_BASE } from "@/test/constants";
import { authenticate, jsonOk, renderRoutes } from "@/test/render";
import {
  invitation,
  ownerMember,
  testUser,
  workspace,
  WORKSPACE_ID,
} from "@/test/fixtures";
import { server } from "@/test/server";

const resendSpy = vi.fn();
const cancelSpy = vi.fn();
let invitations = [invitation];

beforeEach(() => {
  resendSpy.mockReset();
  cancelSpy.mockReset();
  invitations = [invitation];
  authenticate();

  server.use(
    http.get(`${API_BASE}/workspaces`, () => jsonOk([workspace])),
    http.get(`${API_BASE}/workspaces/members/${WORKSPACE_ID}`, () =>
      jsonOk([ownerMember]),
    ),
    http.get(`${API_BASE}/workspaces/${WORKSPACE_ID}/invitations`, () =>
      jsonOk(invitations),
    ),
    http.post(
      `${API_BASE}/workspaces/${WORKSPACE_ID}/invitations/${invitation._id}/resend`,
      () => {
        resendSpy();
        return jsonOk(invitation, "Invitation resent successfully");
      },
    ),
    http.delete(
      `${API_BASE}/workspaces/${WORKSPACE_ID}/invitations/${invitation._id}`,
      () => {
        cancelSpy();
        invitations = [];
        return jsonOk(
          { invitationId: invitation._id },
          "Invitation cancelled successfully",
        );
      },
    ),
  );
});

const renderMembers = () =>
  renderRoutes(
    <Routes>
      <Route
        path="/app/workspaces/:workspaceId/members"
        element={<Members />}
      />
    </Routes>,
    [`/app/workspaces/${WORKSPACE_ID}/members`],
  );

describe("Members invitation management", () => {
  it("resends a pending invitation", async () => {
    const user = userEvent.setup();
    renderMembers();

    const resendButton = await screen.findByRole("button", {
      name: `Resend invitation to ${testUser.email}`,
    });
    await user.click(resendButton);

    expect(
      (await screen.findAllByText("Invitation resent")).length,
    ).toBeGreaterThan(0);
    await waitFor(() => {
      expect(resendSpy).toHaveBeenCalledTimes(1);
    });
  });

  it("allows resending an expired invitation", async () => {
    invitations = [
      { ...invitation, expiresAt: "2020-01-01T00:00:00.000Z" },
    ];
    const user = userEvent.setup();
    renderMembers();

    expect(await screen.findByText("expired")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", {
        name: `Resend invitation to ${testUser.email}`,
      }),
    );

    expect(
      (await screen.findAllByText("Invitation resent")).length,
    ).toBeGreaterThan(0);
    await waitFor(() => {
      expect(resendSpy).toHaveBeenCalledTimes(1);
    });
  });

  it("cancels a pending invitation after confirmation", async () => {
    const user = userEvent.setup();
    renderMembers();

    const cancelButton = await screen.findByRole("button", {
      name: `Cancel invitation to ${testUser.email}`,
    });
    await user.click(cancelButton);

    const confirm = await screen.findByRole("button", {
      name: "Cancel invitation",
    });
    await user.click(confirm);

    expect(
      (await screen.findAllByText("Invitation cancelled")).length,
    ).toBeGreaterThan(0);
    await waitFor(() => {
      expect(cancelSpy).toHaveBeenCalledTimes(1);
    });
    expect(
      screen.queryByRole("button", {
        name: `Resend invitation to ${testUser.email}`,
      }),
    ).toBeNull();
  });
});
