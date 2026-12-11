import { HttpResponse, http } from "msw";
import { API_BASE } from "@/test/constants";

export const defaultHandlers = [
  http.get(`${API_BASE}/auth/me`, () =>
    HttpResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    ),
  ),
];
