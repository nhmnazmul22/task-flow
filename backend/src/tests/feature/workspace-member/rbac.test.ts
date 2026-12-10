import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import mongoose from "mongoose";
import ResponseStatus from "@/config/status.js";
import {createUser, findUserByQuery} from "@/tests/factory/auth.factory.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {createNewWorkspaceMember, findWorkspaceMemberByQuery} from "@/tests/factory/workspaceMember.factory.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";
import TokenModel from "@/models/token.model.js";
import {TokenEnum} from "@/types/auth.js";
import {generateHashToken} from "@/utils/token.js";
import UserModel from "@/models/users.model.js";

async function createUserInTenantAndVerify(tenantId: string, overrides: {email?: string; fullName?: string; password?: string} = {}): Promise<{user: any; authCookie: string}> {
  const userData = {
    fullName: overrides.fullName || "Test User",
    email: overrides.email || `test-${Date.now()}@example.com`,
    password: overrides.password || "Password123!",
  };

  // Create user directly in the tenant (with hashed password)
  const bcrypt = await import("bcryptjs");
  const hashedPassword = await bcrypt.hash(userData.password, 10);
  
  const user = await UserModel.create({
    ...userData,
    password: hashedPassword,
    tenantId,
    isVerified: true,
    verifiedAt: new Date(),
  });

  // Login
  const loginResponse = await request(app)
    .post("/auth/login")
    .set("content-type", "application/json")
    .send({email: userData.email, password: userData.password});

  if (loginResponse.status !== 200) {
    throw new Error(`Login failed: ${loginResponse.status} - ${JSON.stringify(loginResponse.body)}`);
  }

  const cookies = loginResponse.headers["set-cookie"] as unknown as string[];
  const authCookie = cookies.find((c) => c.startsWith("authToken="));

  return {user, authCookie: authCookie?.split(";")[0] ?? ""};
}

describe("Workspace RBAC (Role-Based Access Control) features testing", () => {
  describe("add-member endpoint", () => {
    it("owner can add a member to workspace", async () => {
      const {authCookies, userInfo} = await getAuth();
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
    });

    it("admin can add a member to workspace", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      const {authCookie: adminAuth, user: adminUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: adminUser._id.toString(),
        role: WorkspaceMemberRoleEnum.ADMIN,
      });

      const memberUser = await createUser();
      const payload = {
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.DEVELOPER,
      };
      const response = await request(app)
        .post("/workspaces/add-member")
        .set("Cookie", [adminAuth])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.CREATED);
      const member = await findWorkspaceMemberByQuery({
        workspaceId: payload.workspaceId,
        userId: payload.userId,
      });
      expect(member).not.toBeNull();
      expect(member?.role).toBe(WorkspaceMemberRoleEnum.DEVELOPER);
    });

    it("regular member cannot add a member (forbidden)", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      const {authCookie: memberAuth, user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const newMemberUser = await createUser();
      const payload = {
        workspaceId: workspace._id.toString(),
        userId: newMemberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.DEVELOPER,
      };
      const response = await request(app)
        .post("/workspaces/add-member")
        .set("Cookie", [memberAuth])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty(
        "message",
        "Only workspace owner or admin can perform this action",
      );
    });

    it("project_manager cannot add a member (forbidden)", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      const {authCookie: pmAuth, user: pmUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: pmUser._id.toString(),
        role: WorkspaceMemberRoleEnum.PROJECT_MANAGER,
      });

      const newMemberUser = await createUser();
      const payload = {
        workspaceId: workspace._id.toString(),
        userId: newMemberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.DEVELOPER,
      };
      const response = await request(app)
        .post("/workspaces/add-member")
        .set("Cookie", [pmAuth])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty(
        "message",
        "Only workspace owner or admin can perform this action",
      );
    });

    it("quality_assurance cannot add a member (forbidden)", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      const {authCookie: qaAuth, user: qaUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: qaUser._id.toString(),
        role: WorkspaceMemberRoleEnum.QUALITY_ASSURANCE,
      });

      const newMemberUser = await createUser();
      const payload = {
        workspaceId: workspace._id.toString(),
        userId: newMemberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.DEVELOPER,
      };
      const response = await request(app)
        .post("/workspaces/add-member")
        .set("Cookie", [qaAuth])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty(
        "message",
        "Only workspace owner or admin can perform this action",
      );
    });

    it("developer cannot add a member (forbidden)", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      const {authCookie: devAuth, user: devUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: devUser._id.toString(),
        role: WorkspaceMemberRoleEnum.DEVELOPER,
      });

      const newMemberUser = await createUser();
      const payload = {
        workspaceId: workspace._id.toString(),
        userId: newMemberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.DEVELOPER,
      };
      const response = await request(app)
        .post("/workspaces/add-member")
        .set("Cookie", [devAuth])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty(
        "message",
        "Only workspace owner or admin can perform this action",
      );
    });

    it("non-member cannot add a member (not found)", async () => {
      const {authCookies} = await getAuth();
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
      expect(response.body).toHaveProperty(
        "message",
        "Workspace not found",
      );
    });
  });

  describe("update-member endpoint", () => {
    it("owner can update a workspace member role", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        role: WorkspaceMemberRoleEnum.DEVELOPER,
      });
      const response = await request(app)
        .put(`/workspaces/update-member/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send({role: WorkspaceMemberRoleEnum.PROJECT_MANAGER});

      expectResponse(response, ResponseStatus.ACCEPTED);
      expect(response.body).toHaveProperty(
        "message",
        "Workspace member updated successfully",
      );
      expect(response.body.data.role).toBe(WorkspaceMemberRoleEnum.PROJECT_MANAGER);
    });

    it("admin can update a workspace member role", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      const {authCookie: adminAuth, user: adminUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: adminUser._id.toString(),
        role: WorkspaceMemberRoleEnum.ADMIN,
      });
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        role: WorkspaceMemberRoleEnum.DEVELOPER,
      });
      const response = await request(app)
        .put(`/workspaces/update-member/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [adminAuth])
        .set("content-type", "application/json")
        .send({role: WorkspaceMemberRoleEnum.PROJECT_MANAGER});

      expectResponse(response, ResponseStatus.ACCEPTED);
      expect(response.body.data.role).toBe(WorkspaceMemberRoleEnum.PROJECT_MANAGER);
    });

    it("regular member cannot update a workspace member role (forbidden)", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      const {authCookie: memberAuth, user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });
      const targetMember = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        role: WorkspaceMemberRoleEnum.DEVELOPER,
      });
      const response = await request(app)
        .put(`/workspaces/update-member/${workspace._id.toString()}/${targetMember._id.toString()}`)
        .set("Cookie", [memberAuth])
        .set("content-type", "application/json")
        .send({role: WorkspaceMemberRoleEnum.PROJECT_MANAGER});

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty(
        "message",
        "Only workspace owner or admin can perform this action",
      );
    });

    it("non-member cannot update a workspace member (not found)", async () => {
      const {authCookies} = await getAuth();
      const foreignWorkspace = await createNewWorkspace();
      const foreignMember = await createNewWorkspaceMember();
      const response = await request(app)
        .put(`/workspaces/update-member/${foreignWorkspace._id.toString()}/${foreignMember._id.toString()}`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send({role: WorkspaceMemberRoleEnum.ADMIN});

      expectResponse(response, ResponseStatus.NOT_FOUND);
      expect(response.body).toHaveProperty(
        "message",
        "Workspace not found",
      );
    });
  });

  describe("remove-member endpoint", () => {
    it("owner can remove a workspace member", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
      });
      const response = await request(app)
        .delete(
          `/workspaces/remove-member/${workspace._id.toString()}/${member._id.toString()}`,
        )
        .set("Cookie", [authCookies])
        .send();

      expectResponse(response, ResponseStatus.NO_CONTENT);
      const removedMember = await findWorkspaceMemberByQuery({
        _id: member._id.toString(),
        workspaceId: workspace._id.toString(),
      });
      expect(removedMember).toBeNull();
    });

    it("admin can remove a workspace member", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      const {authCookie: adminAuth, user: adminUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: adminUser._id.toString(),
        role: WorkspaceMemberRoleEnum.ADMIN,
      });
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
      });
      const response = await request(app)
        .delete(
          `/workspaces/remove-member/${workspace._id.toString()}/${member._id.toString()}`,
        )
        .set("Cookie", [adminAuth])
        .send();

      expectResponse(response, ResponseStatus.NO_CONTENT);
      const removedMember = await findWorkspaceMemberByQuery({
        _id: member._id.toString(),
        workspaceId: workspace._id.toString(),
      });
      expect(removedMember).toBeNull();
    });

    it("regular member cannot remove a workspace member (forbidden)", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      const {authCookie: memberAuth, user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });
      const targetMember = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
      });
      const response = await request(app)
        .delete(
          `/workspaces/remove-member/${workspace._id.toString()}/${targetMember._id.toString()}`,
        )
        .set("Cookie", [memberAuth])
        .send();

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty(
        "message",
        "Only workspace owner or admin can perform this action",
      );
    });

    it("non-member cannot remove a workspace member (not found)", async () => {
      const {authCookies} = await getAuth();
      const foreignWorkspace = await createNewWorkspace();
      const foreignMember = await createNewWorkspaceMember();
      const response = await request(app)
        .delete(
          `/workspaces/remove-member/${foreignWorkspace._id.toString()}/${foreignMember._id.toString()}`,
        )
        .set("Cookie", [authCookies])
        .send();

      expectResponse(response, ResponseStatus.NOT_FOUND);
      expect(response.body).toHaveProperty(
        "message",
        "Workspace not found",
      );
    });
  });
});