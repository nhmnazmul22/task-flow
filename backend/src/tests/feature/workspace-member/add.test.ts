import { getAuth } from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import mongoose from "mongoose";
import ResponseStatus from "@/config/status.js";
import { createUser } from "@/tests/factory/auth.factory.js";
import { createNewWorkspace } from "@/tests/factory/workspace.factory.js";
import {
  createNewWorkspaceMember,
  findWorkspaceMemberByQuery,
} from "@/tests/factory/workspaceMember.factory.js";
import { WorkspaceMemberRoleEnum } from "@/types/workspace.js";

describe("Workspace member add features testing", () => {
  it("admin can add a member to his workspace with a specific role", async () => {
    const { authCookies, userInfo } = await getAuth();
    const workspace = await createNewWorkspace({
      owner: userInfo._id.toString(),
      tenant: userInfo.tenantId as string,
    });
    const memberUser = await createUser();
    const payload = {
      workspaceId: workspace._id.toString(),
      userId: memberUser._id.toString(),
      role: WorkspaceMemberRoleEnum.DEVELOPER,
    };
    const response = await request(app)
      .post("/workspaces/add-member")
      .set("Cookie", [authCookies])
      .set("content-type", "application/json")
      .send(payload);

    expectResponse(response, ResponseStatus.CREATED);
    expect(response.body).toHaveProperty(
      "message",
      "Workspace member added successfully",
    );
    const member = await findWorkspaceMemberByQuery({
      workspaceId: payload.workspaceId,
      userId: payload.userId,
    });
    expect(member).not.toBeNull();
    expect(member?.role).toBe(WorkspaceMemberRoleEnum.DEVELOPER);
    expect(member?.tenant?.toString()).toBe(userInfo.tenantId?.toString());
  });

  it("defaults role to member when role is not provided", async () => {
    const { authCookies, userInfo } = await getAuth();
    const workspace = await createNewWorkspace({
      owner: userInfo._id.toString(),
      tenant: userInfo.tenantId as string,
    });
    const memberUser = await createUser();
    const payload = {
      workspaceId: workspace._id.toString(),
      userId: memberUser._id.toString(),
    };
    const response = await request(app)
      .post("/workspaces/add-member")
      .set("Cookie", [authCookies])
      .set("content-type", "application/json")
      .send(payload);

    expectResponse(response, ResponseStatus.CREATED);
    const member = await findWorkspaceMemberByQuery({
      workspaceId: payload.workspaceId,
      userId: payload.userId,
    });
    expect(member?.role).toBe(WorkspaceMemberRoleEnum.MEMBER);
  });

  it("rejects an invalid workspace member role", async () => {
    const { authCookies, userInfo } = await getAuth();
    const workspace = await createNewWorkspace({
      owner: userInfo._id.toString(),
      tenant: userInfo.tenantId as string,
    });
    const memberUser = await createUser();
    const response = await request(app)
      .post("/workspaces/add-member")
      .set("Cookie", [authCookies])
      .set("content-type", "application/json")
      .send({
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: "super_admin",
      });

    expectResponse(response, ResponseStatus.BAD_REQUEST);
    expect(response.body).toEqual(
      expect.objectContaining({
        success: false,
        message: "Validation error",
        errors: expect.objectContaining({ role: expect.any(Array) }),
      }),
    );
  });

  it("rejects when userId is missing", async () => {
    const { authCookies, userInfo } = await getAuth();
    const workspace = await createNewWorkspace({
      owner: userInfo._id.toString(),
      tenant: userInfo.tenantId as string,
    });
    const response = await request(app)
      .post("/workspaces/add-member")
      .set("Cookie", [authCookies])
      .set("content-type", "application/json")
      .send({ workspaceId: workspace._id.toString() });

    expectResponse(response, ResponseStatus.BAD_REQUEST);
    expect(response.body.errors).toHaveProperty("userId");
  });

  it("rejects duplicate membership with 409", async () => {
    const { authCookies, userInfo } = await getAuth();
    const workspace = await createNewWorkspace({
      owner: userInfo._id.toString(),
      tenant: userInfo.tenantId as string,
    });
    const memberUser = await createUser();
    const payload = {
      workspaceId: workspace._id.toString(),
      userId: memberUser._id.toString(),
      role: WorkspaceMemberRoleEnum.DEVELOPER,
    };
    await request(app)
      .post("/workspaces/add-member")
      .set("Cookie", [authCookies])
      .set("content-type", "application/json")
      .send(payload);
    const response = await request(app)
      .post("/workspaces/add-member")
      .set("Cookie", [authCookies])
      .set("content-type", "application/json")
      .send(payload);

    expectResponse(response, ResponseStatus.CONFLICT);
    expect(response.body).toHaveProperty(
      "message",
      "User is already a member of this workspace",
    );
  });

  it("returns 404 when the workspace does not exist", async () => {
    const { authCookies } = await getAuth();
    const memberUser = await createUser();
    const response = await request(app)
      .post("/workspaces/add-member")
      .set("Cookie", [authCookies])
      .set("content-type", "application/json")
      .send({
        workspaceId: new mongoose.Types.ObjectId().toString(),
        userId: memberUser._id.toString(),
      });

    expectResponse(response, ResponseStatus.NOT_FOUND);
  });

  it("cannot add a member to a workspace from another tenant", async () => {
    const { authCookies } = await getAuth();
    const foreignWorkspace = await createNewWorkspace();
    const memberUser = await createUser();
    const payload = {
      workspaceId: foreignWorkspace._id.toString(),
      userId: memberUser._id.toString(),
    };
    const response = await request(app)
      .post("/workspaces/add-member")
      .set("Cookie", [authCookies])
      .set("content-type", "application/json")
      .send(payload);

    expectResponse(response, ResponseStatus.NOT_FOUND);
    const member = await findWorkspaceMemberByQuery({
      workspaceId: foreignWorkspace._id.toString(),
      userId: payload.userId,
    });
    expect(member).toBeNull();
  });
});
