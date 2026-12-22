import fs from "node:fs/promises";
import path from "node:path";
import request from "supertest";
import app from "@/app.js";
import ResponseStatus from "@/config/status.js";
import {getAuth} from "@/tests/helpers/auth.js";
import UserModel from "@/models/users.model.js";

const uploadsDir = path.join(process.cwd(), "public", "uploads", "avatar");

describe("PUT /auth/profile", () => {
  it("updates the signed-in user's full name", async () => {
    const {authCookies, userInfo} = await getAuth();

    const response = await request(app)
      .put("/auth/profile")
      .set("Cookie", [authCookies])
      .send({fullName: "Updated Name"});

    expectResponse(response, ResponseStatus.SUCCESS);
    expect(response.body.data.fullName).toBe("Updated Name");

    const updated = await UserModel.findById(userInfo._id);
    expect(updated?.fullName).toBe("Updated Name");
  });

  it("uploads a new avatar and removes the previous image", async () => {
    const {authCookies, userInfo} = await getAuth();
    const oldAvatar = "/uploads/avatar/old-profile.png";
    const oldPath = path.join(process.cwd(), "public", oldAvatar);

    await fs.mkdir(uploadsDir, {recursive: true});
    await fs.writeFile(oldPath, "old-image");
    await UserModel.updateOne({_id: userInfo._id}, {avatarUrl: oldAvatar});

    const response = await request(app)
      .put("/auth/profile")
      .set("Cookie", [authCookies])
      .field("fullName", "Avatar User")
      .attach("avatar", Buffer.from("png-bytes"), {
        filename: "new-profile.png",
        contentType: "image/png",
      });

    expectResponse(response, ResponseStatus.SUCCESS);
    expect(response.body.data.fullName).toBe("Avatar User");
    expect(response.body.data.avatarUrl).toMatch(/^\/uploads\/avatar\//);
    expect(response.body.data.avatarUrl).not.toBe(oldAvatar);

    const newPath = path.join(
      process.cwd(),
      "public",
      response.body.data.avatarUrl,
    );
    await expect(fs.access(oldPath)).rejects.toThrow();
    await fs.unlink(newPath);
  });

  it("rejects unauthenticated updates", async () => {
    const response = await request(app)
      .put("/auth/profile")
      .send({fullName: "Anonymous"});

    expectResponse(response, ResponseStatus.UNAUTHORIZED);
  });
});
