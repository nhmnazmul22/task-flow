import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import Settings from "@/pages/App/Settings";
import { API_BASE } from "@/test/constants";
import { jsonOk, renderPage } from "@/test/render";
import { testUser } from "@/test/fixtures";
import { server } from "@/test/server";

const updatedUser = { ...testUser, fullName: "Ada Byron" };
const updateProfileSpy = vi.fn();

beforeEach(() => {
  updateProfileSpy.mockReset();
  server.use(
    http.get(`${API_BASE}/auth/me`, () => jsonOk(updatedUser, "User fetched")),
    http.put(`${API_BASE}/auth/profile`, async ({ request }) => {
      updateProfileSpy(request.headers.get("content-type"));
      return jsonOk(updatedUser, "Profile updated successfully");
    }),
  );
});

describe("Settings profile editing", () => {
  it("updates the full name and refreshes the session user", async () => {
    const user = userEvent.setup();
    renderPage(<Settings />);

    const nameInput = await screen.findByLabelText("Full name");
    await user.clear(nameInput);
    await user.type(nameInput, "Ada Byron");
    await user.click(screen.getByRole("button", { name: "Save profile" }));

    expect(await screen.findByText("Profile updated")).toBeInTheDocument();
    expect(screen.getByText("Ada Byron")).toBeInTheDocument();
    await waitFor(() => {
      expect(updateProfileSpy).toHaveBeenCalledWith(
        expect.stringContaining("multipart/form-data"),
      );
    });
  });
});
