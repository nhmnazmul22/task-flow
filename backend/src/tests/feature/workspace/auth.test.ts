import { getAuth } from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import mongoose from "mongoose";
import ResponseStatus from "@/config/status.js";

describe("Workspace authentication features testing", () => {
  const protectedRoutes: {
    method: "get" | "post" | "put" | "delete";
    url: string;
  }[] = [
    { method: "get", url: "/workspaces" },
    { method: "post", url: "/workspaces/create" },
    {
      method: "put",
      url: `/workspaces/update/${new mongoose.Types.ObjectId().toString()}`,
    },
    {
      method: "delete",
      url: `/workspaces/delete/${new mongoose.Types.ObjectId().toString()}`,
    },
  ];

  it.each(protectedRoutes)(
    "$method $url returns 401 without auth cookie",
    async ({ method, url }) => {
      const response = await request(app)
        [method](url)
        .set("content-type", "application/json")
        .send();

      expectResponse(response, ResponseStatus.UNAUTHORIZED);
      expect(response.body).toEqual(
        expect.objectContaining({ success: false, message: "Unauthorized" }),
      );
    },
  );

  it("returns 401 with tampered/invalid auth token", async () => {
    const response = await request(app)
      .get("/workspaces")
      .set("Cookie", ["authToken=invalid.token.value"])
      .send();

    expectResponse(response, ResponseStatus.UNAUTHORIZED);
    expect(response.body.message).toBe("Unauthorized");
  });
});
