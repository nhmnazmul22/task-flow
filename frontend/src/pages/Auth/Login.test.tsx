import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { HttpResponse, http } from "msw";
import Login from "@/pages/Auth/Login";
import { setPendingInvitationToken } from "@/lib/pendingInvitation";
import { API_BASE } from "@/test/constants";
import { authenticate, jsonOk, renderRoutes } from "@/test/render";
import { testUser } from "@/test/fixtures";
import { server } from "@/test/server";

const routes = (
  <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/app" element={<div>app-home</div>} />
    <Route path="/invitations/accept" element={<div>accept-invite</div>} />
  </Routes>
);

const fillCredentials = async (
  user: ReturnType<typeof userEvent.setup>,
  email = "ada@example.com",
  password = "password123",
) => {
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
};

describe("Login", () => {
  it("reports client-side validation errors without calling the API", async () => {
    const user = userEvent.setup();
    renderRoutes(routes, ["/login"]);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByText("Enter a valid email address"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Password must be at least 8 characters"),
    ).toBeInTheDocument();
  });

  it("signs in and navigates to the app", async () => {
    authenticate();
    server.use(
      http.post(`${API_BASE}/auth/login`, () =>
        jsonOk({ token: "session-token" }, "Logged in"),
      ),
    );
    const user = userEvent.setup();
    renderRoutes(routes, ["/login"]);

    await fillCredentials(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("app-home")).toBeInTheDocument();
    expect(screen.getByText(`Welcome back, ${testUser.fullName}`)).toBeInTheDocument();
  });

  it("resumes a pending invitation after signing in", async () => {
    authenticate();
    server.use(
      http.post(`${API_BASE}/auth/login`, () =>
        jsonOk({ token: "session-token" }, "Logged in"),
      ),
    );
    setPendingInvitationToken("invite-token");
    const user = userEvent.setup();
    renderRoutes(routes, ["/login"]);

    await fillCredentials(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("accept-invite")).toBeInTheDocument();
  });

  it("offers to resend the verification email when the account is unverified", async () => {
    let resends = 0;
    server.use(
      http.post(`${API_BASE}/auth/login`, () =>
        HttpResponse.json(
          {
            success: false,
            message:
              "You account not verified. Please, verify your email address.",
          },
          { status: 403 },
        ),
      ),
      http.post(`${API_BASE}/auth/send-verification-email`, async ({ request }) => {
        const body = (await request.json()) as { email: string };
        expect(body.email).toBe("ada@example.com");
        resends += 1;
        return jsonOk({ emailId: "email-1" }, "Verification mail send successful");
      }),
    );
    const user = userEvent.setup();
    renderRoutes(routes, ["/login"]);

    await fillCredentials(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByRole("button", { name: "Resend verification email" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Resend verification email" }));

    expect(
      await screen.findByText("Verification email sent. Check your inbox."),
    ).toBeInTheDocument();
    expect(resends).toBe(1);
  });

  it("shows the server error and stays on the login page", async () => {
    server.use(
      http.post(`${API_BASE}/auth/login`, () =>
        HttpResponse.json(
          { success: false, message: "Invalid email or password" },
          { status: 401 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderRoutes(routes, ["/login"]);

    await fillCredentials(user);
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByText("Invalid email or password"),
    ).toBeInTheDocument();
    expect(screen.queryByText("app-home")).not.toBeInTheDocument();
  });
});
