import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import OrganizationSwitcher from "@/components/common/OrganizationSwitcher";
import { API_BASE } from "@/test/constants";
import { jsonOk, renderPage } from "@/test/render";
import { testUser } from "@/test/fixtures";
import { server } from "@/test/server";

const personalTenant = "tenant-personal";
const sharedTenant = "tenant-shared";
const switchSpy = vi.fn();

beforeEach(() => {
  switchSpy.mockReset();
  server.use(
    http.get(`${API_BASE}/auth/me`, () =>
      jsonOk({ ...testUser, tenantId: personalTenant }),
    ),
    http.get(`${API_BASE}/auth/organizations`, () =>
      jsonOk([
        { _id: personalTenant, name: "Ada's Organization" },
        { _id: sharedTenant, name: "Acme Organization" },
      ]),
    ),
    http.post(`${API_BASE}/auth/switch-organization`, async ({ request }) => {
      switchSpy(await request.json());
      return jsonOk({ tenantId: sharedTenant });
    }),
  );
});

describe("OrganizationSwitcher", () => {
  it("lists available organizations and switches the session", async () => {
    const user = userEvent.setup();
    renderPage(<OrganizationSwitcher />);

    const select = await screen.findByRole("combobox", {
      name: "Select organization",
    });
    expect(
      await screen.findByLabelText("Ada's Organization"),
    ).toBeInTheDocument();
    expect(await screen.findByRole("option", { name: "Acme Organization" })).toBeInTheDocument();
    expect(select).toHaveValue(personalTenant);

    await user.selectOptions(select, sharedTenant);

    await waitFor(() => {
      expect(switchSpy).toHaveBeenCalledWith({ tenantId: sharedTenant });
    });
  });
});
