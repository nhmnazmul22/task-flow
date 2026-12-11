import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import type { ReactElement } from "react";
import { HttpResponse, http } from "msw";
import { Toaster } from "@/components/ui/Toast";
import { AuthProvider } from "@/providers/AuthProvider";
import { API_BASE } from "@/test/constants";
import { testUser } from "@/test/fixtures";
import { server } from "@/test/server";
import type { ApiResponse } from "@/types/api";
import type { User } from "@/types/auth";

export const authenticate = (user: User = testUser) => {
  server.use(
    http.get(`${API_BASE}/auth/me`, () =>
      HttpResponse.json<ApiResponse<User>>({
        success: true,
        message: "User fetched",
        data: user,
      }),
    ),
  );
};

type RenderPageOptions = {
  route?: string;
  path?: string;
};

export const renderPage = (
  element: ReactElement,
  { route = "/", path = "*" }: RenderPageOptions = {},
) => {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          {path === "*" ? (
            <Route path="*" element={element} />
          ) : (
            <>
              <Route path={path} element={element} />
              <Route path="*" element={<div data-testid="route-fallback" />} />
            </>
          )}
        </Routes>
      </MemoryRouter>
      <Toaster />
    </AuthProvider>,
  );
};

export const renderRoutes = (
  routes: ReactElement,
  initialEntries: string[] = ["/"],
) => {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={initialEntries}>{routes}</MemoryRouter>
      <Toaster />
    </AuthProvider>,
  );
};

export const jsonOk = <T,>(data: T, message = "OK") =>
  HttpResponse.json<ApiResponse<T>>({ success: true, message, data });

export const jsonError = (message: string, status = 400, errors?: unknown) =>
  HttpResponse.json(
    { success: false, message, errors },
    { status },
  );
