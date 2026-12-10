import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import mongoose from "mongoose";
import ResponseStatus from "@/config/status.js";
import {createUser} from "@/tests/factory/auth.factory.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {createNewWorkspaceMember, findWorkspaceMemberByQuery} from "@/tests/factory/workspaceMember.factory.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";
import TokenModel from "@/models/token.model.js";
import {TokenEnum} from "@/types/auth.js";
import {generateHashToken} from "@/utils/token.js";
import UserModel from "@/models/users.model.js";
import bcrypt from "bcryptjs";

async function createUserInTenantAndVerify(tenantId: string, overrides: {email?: string; fullName?: string; password?: string} = {}): Promise<{user: any; authCookie: string}> {
  const userData = {
    fullName: overrides.fullName || "Test User",
    email: overrides.email || `test-${Date.now()}@example.com`,
    password: overrides.password || "Password123!",
  };

  // Create user directly in the tenant (with hashed password)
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

describe("Workspace Member Management - Phase 2 Features", () => {
  describe("update-member-profile endpoint", () => {
    it("member can update own profile", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      // Create a member user
      const {authCookie: memberAuth, user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const payload = {
        bio: "Updated bio",
        avatarUrl: "https://example.com/avatar.png",
        phone: "+1234567890",
        timezone: "America/New_York",
      };
      const response = await request(app)
        .put(`/workspaces/member/profile/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [memberAuth])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.ACCEPTED);
      expect(response.body).toHaveProperty("message", "Member profile updated successfully");
      expect(response.body.data.profile.bio).toBe(payload.bio);
      expect(response.body.data.profile.avatarUrl).toBe(payload.avatarUrl);
      expect(response.body.data.profile.phone).toBe(payload.phone);
      expect(response.body.data.profile.timezone).toBe(payload.timezone);
    });

    it("owner can update member profile", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const {user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const payload = {
        bio: "Owner updated bio",
        avatarUrl: "",
        phone: "",
        timezone: "UTC",
      };
      const response = await request(app)
        .put(`/workspaces/member/profile/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.ACCEPTED);
      expect(response.body.data.profile.bio).toBe(payload.bio);
    });

    it("admin can update member profile", async () => {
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
      
      const {user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const payload = {
        bio: "Admin updated bio",
      };
      const response = await request(app)
        .put(`/workspaces/member/profile/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [adminAuth])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.ACCEPTED);
      expect(response.body.data.profile.bio).toBe(payload.bio);
    });

    it("regular member cannot update another member's profile (forbidden)", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const {authCookie: memberAuth, user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });
      
      const {user: targetUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const targetMember = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: targetUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const payload = {
        bio: "Unauthorized update",
      };
      const response = await request(app)
        .put(`/workspaces/member/profile/${workspace._id.toString()}/${targetMember._id.toString()}`)
        .set("Cookie", [memberAuth])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty("message", "You can only update your own profile");
    });

    it("project_manager cannot update member profile (forbidden)", async () => {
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
      
      const {user: targetUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const targetMember = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: targetUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const payload = {
        bio: "PM update attempt",
      };
      const response = await request(app)
        .put(`/workspaces/member/profile/${workspace._id.toString()}/${targetMember._id.toString()}`)
        .set("Cookie", [pmAuth])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty("message", "You can only update your own profile");
    });

    it("non-member cannot update profile (not found)", async () => {
      const {authCookies, userInfo} = await getAuth();
      const foreignWorkspace = await createNewWorkspace();
      const {user: targetUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const foreignMember = await createNewWorkspaceMember();

      const payload = {bio: "test"};
      const response = await request(app)
        .put(`/workspaces/member/profile/${foreignWorkspace._id.toString()}/${foreignMember._id.toString()}`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.NOT_FOUND);
    });

    it("rejects invalid avatar URL", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const {authCookie: memberAuth, user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const payload = {
        avatarUrl: "not-a-valid-url",
      };
      const response = await request(app)
        .put(`/workspaces/member/profile/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [memberAuth])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.BAD_REQUEST);
      expect(response.body.errors).toHaveProperty("avatarUrl");
    });

    it("rejects invalid phone format", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const {authCookie: memberAuth, user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const payload = {
        phone: "invalid-phone",
      };
      const response = await request(app)
        .put(`/workspaces/member/profile/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [memberAuth])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.BAD_REQUEST);
      expect(response.body.errors).toHaveProperty("phone");
    });

    it("rejects bio too long", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const {authCookie: memberAuth, user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const payload = {
        bio: "a".repeat(501),
      };
      const response = await request(app)
        .put(`/workspaces/member/profile/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [memberAuth])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.BAD_REQUEST);
      expect(response.body.errors).toHaveProperty("bio");
    });
  });

  describe("disable-member endpoint", () => {
    it("owner can disable a member", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const {user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const payload = {reason: "Policy violation"};
      const response = await request(app)
        .put(`/workspaces/member/disable/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.ACCEPTED);
      expect(response.body).toHaveProperty("message", "Workspace member disabled successfully");
      expect(response.body.data.isActive).toBe(false);
      expect(response.body.data.disabledAt).toBeDefined();
      expect(response.body.data.disabledBy).toBe(userInfo._id.toString());
      
      // Verify in DB
      const updatedMember = await findWorkspaceMemberByQuery({_id: member._id.toString()});
      expect(updatedMember?.isActive).toBe(false);
    });

    it("admin can disable a member", async () => {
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
      
      const {user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const payload = {reason: "Inactive"};
      const response = await request(app)
        .put(`/workspaces/member/disable/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [adminAuth])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.ACCEPTED);
      expect(response.body.data.isActive).toBe(false);
      expect(response.body.data.disabledBy).toBe(adminUser._id.toString());
    });

    it("regular member cannot disable another member (forbidden)", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const {authCookie: memberAuth, user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });
      
      const {user: targetUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const targetMember = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: targetUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const response = await request(app)
        .put(`/workspaces/member/disable/${workspace._id.toString()}/${targetMember._id.toString()}`)
        .set("Cookie", [memberAuth])
        .set("content-type", "application/json")
        .send({});

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty("message", "Only workspace owner or admin can perform this action");
    });

    it("owner cannot disable themselves (forbidden)", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const ownerMember = await findWorkspaceMemberByQuery({
        workspaceId: workspace._id.toString(),
        userId: userInfo._id.toString(),
      });

      const response = await request(app)
        .put(`/workspaces/member/disable/${workspace._id.toString()}/${ownerMember!._id.toString()}`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send({});

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty("message", "Owner cannot disable themselves");
    });

    it("cannot disable workspace owner (forbidden)", async () => {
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
      
      const ownerMember = await findWorkspaceMemberByQuery({
        workspaceId: workspace._id.toString(),
        userId: userInfo._id.toString(),
      });

      const response = await request(app)
        .put(`/workspaces/member/disable/${workspace._id.toString()}/${ownerMember!._id.toString()}`)
        .set("Cookie", [adminAuth])
        .set("content-type", "application/json")
        .send({});

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty("message", "Cannot disable workspace owner");
    });

    it("non-member cannot disable member (not found)", async () => {
      const {authCookies} = await getAuth();
      const foreignWorkspace = await createNewWorkspace();
      const foreignMember = await createNewWorkspaceMember();

      const response = await request(app)
        .put(`/workspaces/member/disable/${foreignWorkspace._id.toString()}/${foreignMember._id.toString()}`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send({});

      expectResponse(response, ResponseStatus.NOT_FOUND);
    });

    it("rejects reason too long", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const {user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const payload = {reason: "a".repeat(201)};
      const response = await request(app)
        .put(`/workspaces/member/disable/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send(payload);

      expectResponse(response, ResponseStatus.BAD_REQUEST);
      expect(response.body.errors).toHaveProperty("reason");
    });
  });

  describe("enable-member endpoint", () => {
    it("owner can enable a disabled member", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const {user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      // First disable
      await request(app)
        .put(`/workspaces/member/disable/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send({reason: "Test"});

      // Then enable
      const response = await request(app)
        .put(`/workspaces/member/enable/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [authCookies])
        .send();

      expectResponse(response, ResponseStatus.ACCEPTED);
      expect(response.body).toHaveProperty("message", "Workspace member enabled successfully");
      expect(response.body.data.isActive).toBe(true);
      expect(response.body.data.disabledAt).toBeNull();
      expect(response.body.data.disabledBy).toBeNull();
    });

    it("admin can enable a disabled member", async () => {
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
      
      const {user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      // Disable first
      await request(app)
        .put(`/workspaces/member/disable/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [adminAuth])
        .set("content-type", "application/json")
        .send({reason: "Test"});

      // Enable
      const response = await request(app)
        .put(`/workspaces/member/enable/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [adminAuth])
        .send();

      expectResponse(response, ResponseStatus.ACCEPTED);
      expect(response.body.data.isActive).toBe(true);
    });

    it("regular member cannot enable member (forbidden)", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const {authCookie: memberAuth, user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });
      
      const {user: targetUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const targetMember = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: targetUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      // Disable first as owner
      await request(app)
        .put(`/workspaces/member/disable/${workspace._id.toString()}/${targetMember._id.toString()}`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send({reason: "Test"});

      // Try to enable as member
      const response = await request(app)
        .put(`/workspaces/member/enable/${workspace._id.toString()}/${targetMember._id.toString()}`)
        .set("Cookie", [memberAuth])
        .send();

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty("message", "Only workspace owner or admin can perform this action");
    });

    it("cannot enable already active member (bad request)", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const {user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const response = await request(app)
        .put(`/workspaces/member/enable/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [authCookies])
        .send();

      expectResponse(response, ResponseStatus.BAD_REQUEST);
      expect(response.body).toHaveProperty("message", "Member is already active");
    });

    it("non-member cannot enable member (not found)", async () => {
      const {authCookies} = await getAuth();
      const foreignWorkspace = await createNewWorkspace();
      const foreignMember = await createNewWorkspaceMember();

      const response = await request(app)
        .put(`/workspaces/member/enable/${foreignWorkspace._id.toString()}/${foreignMember._id.toString()}`)
        .set("Cookie", [authCookies])
        .send();

      expectResponse(response, ResponseStatus.NOT_FOUND);
    });
  });

  describe("hard-delete-member endpoint", () => {
    it("owner can hard delete a member", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const {user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const response = await request(app)
        .delete(`/workspaces/member/delete/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [authCookies])
        .send();

      expectResponse(response, ResponseStatus.NO_CONTENT);
      
      // Verify deleted
      const deletedMember = await findWorkspaceMemberByQuery({_id: member._id.toString()});
      expect(deletedMember).toBeNull();
    });

    it("admin can hard delete a member", async () => {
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
      
      const {user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const response = await request(app)
        .delete(`/workspaces/member/delete/${workspace._id.toString()}/${member._id.toString()}`)
        .set("Cookie", [adminAuth])
        .send();

      expectResponse(response, ResponseStatus.NO_CONTENT);
      
      const deletedMember = await findWorkspaceMemberByQuery({_id: member._id.toString()});
      expect(deletedMember).toBeNull();
    });

    it("regular member cannot hard delete another member (forbidden)", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const {authCookie: memberAuth, user: memberUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: memberUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });
      
      const {user: targetUser} = await createUserInTenantAndVerify(userInfo.tenantId as string);
      const targetMember = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
        userId: targetUser._id.toString(),
        role: WorkspaceMemberRoleEnum.MEMBER,
      });

      const response = await request(app)
        .delete(`/workspaces/member/delete/${workspace._id.toString()}/${targetMember._id.toString()}`)
        .set("Cookie", [memberAuth])
        .send();

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty("message", "Only workspace owner or admin can perform this action");
    });

    it("owner cannot hard delete themselves (forbidden)", async () => {
      const {authCookies, userInfo} = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      
      const ownerMember = await findWorkspaceMemberByQuery({
        workspaceId: workspace._id.toString(),
        userId: userInfo._id.toString(),
      });

      const response = await request(app)
        .delete(`/workspaces/member/delete/${workspace._id.toString()}/${ownerMember!._id.toString()}`)
        .set("Cookie", [authCookies])
        .send();

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty("message", "Owner cannot delete themselves");
    });

    it("cannot hard delete workspace owner (forbidden)", async () => {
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
      
      const ownerMember = await findWorkspaceMemberByQuery({
        workspaceId: workspace._id.toString(),
        userId: userInfo._id.toString(),
      });

      const response = await request(app)
        .delete(`/workspaces/member/delete/${workspace._id.toString()}/${ownerMember!._id.toString()}`)
        .set("Cookie", [adminAuth])
        .send();

      expectResponse(response, ResponseStatus.FORBIDDEN);
      expect(response.body).toHaveProperty("message", "Cannot delete workspace owner");
    });

    it("non-member cannot hard delete member (not found)", async () => {
      const {authCookies} = await getAuth();
      const foreignWorkspace = await createNewWorkspace();
      const foreignMember = await createNewWorkspaceMember();

      const response = await request(app)
        .delete(`/workspaces/member/delete/${foreignWorkspace._id.toString()}/${foreignMember._id.toString()}`)
        .set("Cookie", [authCookies])
        .send();

      expectResponse(response, ResponseStatus.NOT_FOUND);
    });
  });
});