import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import mongoose from "mongoose";
import ResponseStatus from "@/config/status.js";
import {createUser} from "@/tests/factory/auth.factory.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {
    createManyWorkspaceMembers,
    createNewWorkspaceMember,
    findWorkspaceMemberByQuery,
} from "@/tests/factory/workspaceMember.factory.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";

describe("Workspace member features testing", () => {
    describe("GET: /workspaces/members/:id", () => {
        it("admin can get all members of his workspace with proper populate", async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const workspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            await createManyWorkspaceMembers({
                tenant: userInfo.tenantId as string,
                workspaceId: workspace._id.toString(),
            }, 3);

            // Act
            const response = await request(app)
                .get(`/workspaces/members/${workspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.SUCCESS);
            expect(response.body).toEqual(
                expect.objectContaining({
                    success: true,
                    message: "Workspace members retrieved successfully",
                    data: expect.any(Array),
                }),
            );

            console.log(response.body)
            expect(response.body.data).toHaveLength(3);

            expect(response.body.data[0]).toEqual(
                expect.objectContaining({
                    _id: expect.any(String),
                    tenant: userInfo.tenantId?.toString(),
                    workspaceId: workspace._id.toString(),

                    userId: expect.objectContaining({
                        _id: expect.any(String),
                        fullName: expect.any(String),
                        email: expect.any(String),
                    }),

                    role: expect.any(String),
                    createdAt: expect.any(String),
                    updatedAt: expect.any(String),
                }),
            );
        });

        it("returns an empty list when the workspace has no members", async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const workspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            // Act
            const response = await request(app)
                .get(`/workspaces/members/${workspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.SUCCESS);
            expect(response.body.data).toEqual([]);
        });

        it("returns 404 when the workspace does not exist", async () => {
            // Arrange
            const {authCookies} = await getAuth();
            const nonExistingWorkspaceId = new mongoose.Types.ObjectId().toString();

            // Act
            const response = await request(app)
                .get(`/workspaces/members/${nonExistingWorkspaceId}`)
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.NOT_FOUND);
        });

        it("cannot list members of a workspace from another tenant", async () => {
            // Arrange
            const {authCookies} = await getAuth();
            const foreignWorkspace = await createNewWorkspace(); // belongs to another tenant

            await createManyWorkspaceMembers({
                tenantId: foreignWorkspace.tenant.toString(),
                workspaceId: foreignWorkspace._id.toString(),
            }, 2);

            // Act
            const response = await request(app)
                .get(`/workspaces/members/${foreignWorkspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.NOT_FOUND);
        });
    });

    describe("GET: /workspaces/member/:id/:memberId", () => {
        it("admin can get a single workspace member", async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const workspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            const memberUser = await createUser();
            const member = await createNewWorkspaceMember({
                tenantId: userInfo.tenantId as string,
                workspaceId: workspace._id.toString(),
                userId: memberUser._id.toString(),
                role: WorkspaceMemberRoleEnum.DEVELOPER,
            });

            // Act
            const response = await request(app)
                .get(
                    `/workspaces/member/${workspace._id.toString()}/${member._id.toString()}`,
                )
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.SUCCESS);
            expect(response.body).toHaveProperty(
                "message",
                "Workspace member retrieved successfully",
            );
            expect(response.body.data).toEqual(
                expect.objectContaining({
                    _id: member._id.toString(),
                    userId: memberUser._id.toString(),
                    role: WorkspaceMemberRoleEnum.DEVELOPER,
                }),
            );
        });

        it("returns 404 when the member does not exist in the workspace", async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const workspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            const foreignMember = await createNewWorkspaceMember(); // belongs to another workspace

            // Act
            const response = await request(app)
                .get(
                    `/workspaces/member/${workspace._id.toString()}/${foreignMember._id.toString()}`,
                )
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.NOT_FOUND);
        });
    });

    describe("POST: /workspaces/add-member", () => {
        it("admin can add a member to his workspace with a specific role", async () => {
            // Arrange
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

            // Act
            const response = await request(app)
                .post("/workspaces/add-member")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Assert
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
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const workspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });
            const memberUser = await createUser();

            const payload = {
                workspaceId: workspace._id.toString(),
                userId: memberUser._id.toString(),
            };

            // Act
            const response = await request(app)
                .post("/workspaces/add-member")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Assert
            expectResponse(response, ResponseStatus.CREATED);

            const member = await findWorkspaceMemberByQuery({
                workspaceId: payload.workspaceId,
                userId: payload.userId,
            });
            expect(member?.role).toBe(WorkspaceMemberRoleEnum.MEMBER);
        });

        it("rejects an invalid workspace member role", async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const workspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });
            const memberUser = await createUser();

            const payload = {
                workspaceId: workspace._id.toString(),
                userId: memberUser._id.toString(),
                role: "super_admin",
            };

            // Act
            const response = await request(app)
                .post("/workspaces/add-member")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Assert
            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body).toEqual(
                expect.objectContaining({
                    success: false,
                    message: "Validation error",
                    errors: expect.objectContaining({role: expect.any(Array)}),
                }),
            );
        });

        it("rejects when userId is missing", async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const workspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            const payload = {
                workspaceId: workspace._id.toString(),
            };

            // Act
            const response = await request(app)
                .post("/workspaces/add-member")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Assert
            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body.errors).toHaveProperty("userId");
        });

        it("rejects duplicate membership with 409", async () => {
            // Arrange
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

            await request(app)
                .post("/workspaces/add-member")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Act
            const response = await request(app)
                .post("/workspaces/add-member")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Assert
            expectResponse(response, ResponseStatus.CONFLICT);
            expect(response.body).toHaveProperty(
                "message",
                "User is already a member of this workspace",
            );
        });

        it("returns 404 when the workspace does not exist", async () => {
            // Arrange
            const {authCookies} = await getAuth();
            const memberUser = await createUser();

            const payload = {
                workspaceId: new mongoose.Types.ObjectId().toString(),
                userId: memberUser._id.toString(),
            };

            // Act
            const response = await request(app)
                .post("/workspaces/add-member")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Assert
            expectResponse(response, ResponseStatus.NOT_FOUND);
        });

        it("cannot add a member to a workspace from another tenant", async () => {
            // Arrange
            const {authCookies} = await getAuth();
            const foreignWorkspace = await createNewWorkspace(); // belongs to another tenant
            const memberUser = await createUser();

            const payload = {
                workspaceId: foreignWorkspace._id.toString(),
                userId: memberUser._id.toString(),
            };

            // Act
            const response = await request(app)
                .post("/workspaces/add-member")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Assert
            expectResponse(response, ResponseStatus.NOT_FOUND);

            const member = await findWorkspaceMemberByQuery({
                workspaceId: foreignWorkspace._id.toString(),
                userId: payload.userId,
            });
            expect(member).toBeNull();
        });
    });

    describe("PUT: /workspaces/update-member/:id/:memberId", () => {
        it("admin can update a workspace member role", async () => {
            // Arrange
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

            const payload = {role: WorkspaceMemberRoleEnum.PROJECT_MANAGER};

            // Act
            const response = await request(app)
                .put(
                    `/workspaces/update-member/${workspace._id.toString()}/${member._id.toString()}`,
                )
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Assert
            expectResponse(response, ResponseStatus.ACCEPTED);
            expect(response.body).toHaveProperty(
                "message",
                "Workspace member updated successfully",
            );
            expect(response.body.data.role).toBe(WorkspaceMemberRoleEnum.PROJECT_MANAGER);

            const updatedMember = await findWorkspaceMemberByQuery({
                _id: member._id.toString(),
                workspaceId: workspace._id.toString(),
            });
            expect(updatedMember?.role).toBe(WorkspaceMemberRoleEnum.PROJECT_MANAGER);
        });

        it("rejects an invalid role on update", async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const workspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            const member = await createNewWorkspaceMember({
                tenantId: userInfo.tenantId as string,
                workspaceId: workspace._id.toString(),
            });

            // Act
            const response = await request(app)
                .put(
                    `/workspaces/update-member/${workspace._id.toString()}/${member._id.toString()}`,
                )
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({role: "super_admin"});

            // Assert
            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body.errors).toHaveProperty("role");
        });

        it("returns 404 when the member does not exist", async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const workspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            const nonExistingMemberId = new mongoose.Types.ObjectId().toString();

            // Act
            const response = await request(app)
                .put(
                    `/workspaces/update-member/${workspace._id.toString()}/${nonExistingMemberId}`,
                )
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({role: WorkspaceMemberRoleEnum.ADMIN});

            // Assert
            expectResponse(response, ResponseStatus.NOT_FOUND);
        });

        it("returns 404 when the member belongs to another workspace", async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const workspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            const foreignMember = await createNewWorkspaceMember(); // belongs to another workspace

            // Act
            const response = await request(app)
                .put(
                    `/workspaces/update-member/${workspace._id.toString()}/${foreignMember._id.toString()}`,
                )
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({role: WorkspaceMemberRoleEnum.ADMIN});

            // Assert
            expectResponse(response, ResponseStatus.NOT_FOUND);
        });

        it("returns 400 Invalid ID when the workspace id is malformed", async () => {
            // Arrange
            const {authCookies} = await getAuth();
            const memberId = new mongoose.Types.ObjectId().toString();

            // Act
            const response = await request(app)
                .put(`/workspaces/update-member/not-a-valid-id/${memberId}`)
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({role: WorkspaceMemberRoleEnum.ADMIN});

            // Assert
            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body.message).toBe("Invalid ID");
        });
    });

    describe("DELETE: /workspaces/remove-member/:id/:memberId", () => {
        it("admin can remove a workspace member", async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const workspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            const member = await createNewWorkspaceMember({
                tenantId: userInfo.tenantId as string,
                workspaceId: workspace._id.toString(),
            });

            // Act
            const response = await request(app)
                .delete(
                    `/workspaces/remove-member/${workspace._id.toString()}/${member._id.toString()}`,
                )
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.NO_CONTENT);

            const removedMember = await findWorkspaceMemberByQuery({
                _id: member._id.toString(),
                workspaceId: workspace._id.toString(),
            });
            expect(removedMember).toBeNull();
        });

        it("returns 404 when the member does not exist", async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const workspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            const nonExistingMemberId = new mongoose.Types.ObjectId().toString();

            // Act
            const response = await request(app)
                .delete(
                    `/workspaces/remove-member/${workspace._id.toString()}/${nonExistingMemberId}`,
                )
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.NOT_FOUND);
        });

        it("returns 404 when the member belongs to another workspace", async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const workspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            const foreignMember = await createNewWorkspaceMember(); // belongs to another workspace

            // Act
            const response = await request(app)
                .delete(
                    `/workspaces/remove-member/${workspace._id.toString()}/${foreignMember._id.toString()}`,
                )
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.NOT_FOUND);

            const stillExists = await findWorkspaceMemberByQuery({
                _id: foreignMember._id.toString(),
            });
            expect(stillExists).not.toBeNull();
        });

        it("returns 400 Invalid ID when ids are malformed", async () => {
            // Arrange
            const {authCookies} = await getAuth();

            // Act
            const response = await request(app)
                .delete("/workspaces/remove-member/not-a-valid-id/another-bad-id")
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body.message).toBe("Invalid ID");
        });
    });

    describe("Authentication", () => {
        const protectedRoutes: { method: "get" | "post" | "put" | "delete", url: string }[] = [
            {method: "get", url: `/workspaces/members/${new mongoose.Types.ObjectId().toString()}`},
            {
                method: "get",
                url: `/workspaces/member/${new mongoose.Types.ObjectId().toString()}/${new mongoose.Types.ObjectId().toString()}`,
            },
            {method: "post", url: "/workspaces/add-member"},
            {
                method: "put",
                url: `/workspaces/update-member/${new mongoose.Types.ObjectId().toString()}/${new mongoose.Types.ObjectId().toString()}`,
            },
            {
                method: "delete",
                url: `/workspaces/remove-member/${new mongoose.Types.ObjectId().toString()}/${new mongoose.Types.ObjectId().toString()}`,
            },
        ];

        it.each(protectedRoutes)("$method $url returns 401 without auth cookie", async ({method, url}) => {
            // Act
            const response = await request(app)[method](url)
                .set("content-type", "application/json")
                .send();

            // Assert
            expectResponse(response, ResponseStatus.UNAUTHORIZED);
            expect(response.body).toEqual(
                expect.objectContaining({
                    success: false,
                    message: "Unauthorized",
                }),
            );
        });

        it("returns 401 with tampered/invalid auth token", async () => {
            // Act
            const response = await request(app)
                .get("/workspaces/members/not-a-valid-id")
                .set("Cookie", ["authToken=invalid.token.value"])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.UNAUTHORIZED);
            expect(response.body.message).toBe("Unauthorized");
        });
    });
})
