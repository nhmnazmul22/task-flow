import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import mongoose from "mongoose";
import ResponseStatus from "@/config/status.js";
import {createManyWorkspace, createNewWorkspace, findWorkspaceById} from "@/tests/factory/workspace.factory.js";

describe("Workspace features testing", () => {
    describe("GET: /workspaces", () => {
        it('admin can get all workspaces with proper populate', async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();
            await createManyWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            // Act
            const response = await request(app)
                .get("/workspaces")
                .set("Cookie", [authCookies])
                .send();

            expectResponse(response, ResponseStatus.SUCCESS);
            expect(response.body).toEqual(
                expect.objectContaining({
                    success: true,
                    message: "Workspaces retrieved successfully",
                    data: expect.any(Array),
                }),
            );

            expect(response.body.data).toHaveLength(5);

            expect(response.body.data[0]).toEqual(
                expect.objectContaining({
                    _id: expect.any(String),

                    tenant: expect.objectContaining({
                        _id: userInfo.tenantId?.toString(),
                        name: expect.any(String),
                    }),

                    name: expect.any(String),
                    slug: expect.any(String),

                    owner: expect.objectContaining({
                        _id: userInfo._id.toString(),
                        fullName: userInfo.fullName,
                        email: userInfo.email,
                    }),

                    createdAt: expect.any(String),
                    updatedAt: expect.any(String),
                }),
            );

        });

        it('only returns workspaces belonging to the authenticated tenant', async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            // workspaces of other tenants (should never leak)
            await createNewWorkspace();
            await createNewWorkspace();

            await createManyWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            }, 3);

            // Act
            const response = await request(app)
                .get("/workspaces")
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.SUCCESS);
            expect(response.body.data).toHaveLength(3);

            for (const workspace of response.body.data) {
                expect(workspace.tenant._id).toBe(userInfo.tenantId?.toString());
            }
        });

        it('returns an empty list when tenant has no workspaces', async () => {
            // Arrange
            const {authCookies} = await getAuth();
            await createNewWorkspace(); // exists, but in another tenant

            // Act
            const response = await request(app)
                .get("/workspaces")
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.SUCCESS);
            expect(response.body.data).toEqual([]);
        });
    })

    describe("POST: /workspaces/create", () => {
        it("Admin can create a workspace", async () => {
            // Arrange
            const {authCookies} = await getAuth();

            const payload = {
                name: "testing workspace",
            };

            // Act
            const response = await request(app)
                .post("/workspaces/create")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Assert
            expectResponse(response, ResponseStatus.CREATED);
            expect(response.body).toHaveProperty(
                "message",
                "Workspace created successfully",
            );
        });
        it('Workspace create initial Workspace Member first time', async () => {
            // Arrange
            const {authCookies} = await getAuth();
            const payload = {
                name: "testing workspace",
            };

            // Act
            const response = await request(app)
                .post("/workspaces/create")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Assert
            expectResponse(response, ResponseStatus.CREATED);
            expect(response.body).toHaveProperty(
                "message",
                "Workspace created successfully",
            );

            // DB data check
            const workspace = await findWorkspaceById(
                response.body.data._id,
                response.body.data.tenant,
            );
            expect(workspace).not.toBeNull();
            expect(workspace?.name).toBe(payload.name);
        });

        it("rejects creation when name is missing", async () => {
            // Arrange
            const {authCookies} = await getAuth();

            // Act
            const response = await request(app)
                .post("/workspaces/create")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({});

            // Assert
            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body).toEqual(
                expect.objectContaining({
                    success: false,
                    message: "Validation error",
                    errors: expect.objectContaining({name: expect.any(Array)}),
                }),
            );
        });

        it("rejects creation when name is blank (whitespace only)", async () => {
            // Arrange
            const {authCookies} = await getAuth();
            const payload = {name: "   "};

            // Act
            const response = await request(app)
                .post("/workspaces/create")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Assert
            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body.errors).toHaveProperty("name");
        });

        it("rejects creation with invalid slug format", async () => {
            // Arrange
            const {authCookies} = await getAuth();
            const payload = {name: "testing workspace", slug: "Invalid Slug!"};

            // Act
            const response = await request(app)
                .post("/workspaces/create")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Assert
            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body).toEqual(
                expect.objectContaining({
                    success: false,
                    message: "Validation error",
                    errors: expect.objectContaining({slug: expect.any(Array)}),
                }),
            );
        });

        it("creates workspace with provided valid slug and persists it", async () => {
            // Arrange
            const {authCookies} = await getAuth();
            const payload = {name: "Custom Workspace", slug: "custom-workspace"};

            // Act
            const response = await request(app)
                .post("/workspaces/create")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Assert
            expectResponse(response, ResponseStatus.CREATED);

            const workspace = await findWorkspaceById(
                response.body.data._id,
                response.body.data.tenant,
            );
            expect(workspace?.slug).toBe(payload.slug);
        });
    });

    describe("PUT: /workspaces/update/:id", () => {
        it("Admin can update a existing workspace", async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const existingWorkspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            const payload = {
                name: "updated workspace",
            };

            // Act
            const response = await request(app)
                .put(`/workspaces/update/${existingWorkspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            // Assert
            expectResponse(response, ResponseStatus.ACCEPTED);
            expect(response.body).toHaveProperty(
                "message",
                "Workspace updated successfully",
            );

            const workspace = await findWorkspaceById(
                response.body.data._id,
                userInfo.tenantId as string
            );

            expect(workspace?.name).toBe(payload.name);
        });

        it("cannot update a workspace from another tenant", async () => {
            // Arrange
            const {authCookies} = await getAuth();
            const foreignWorkspace = await createNewWorkspace(); // belongs to another tenant

            // Act
            const response = await request(app)
                .put(`/workspaces/update/${foreignWorkspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({name: "hijacked workspace"});

            // Assert
            expectResponse(response, ResponseStatus.NOT_FOUND);

            const untouched = await findWorkspaceById(
                foreignWorkspace._id.toString(),
                foreignWorkspace.tenant.toString(),
            );
            expect(untouched?.name).toBe(foreignWorkspace.name);
        });

        it("returns 404 when updating a non-existing workspace", async () => {
            // Arrange
            const {authCookies} = await getAuth();
            const nonExistingId = new mongoose.Types.ObjectId().toString();

            // Act
            const response = await request(app)
                .put(`/workspaces/update/${nonExistingId}`)
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({name: "updated workspace"});

            // Assert
            expectResponse(response, ResponseStatus.NOT_FOUND);
        });

        it("returns 400 when workspace id is invalid", async () => {
            // Arrange
            const {authCookies} = await getAuth();

            // Act
            const response = await request(app)
                .put("/workspaces/update/not-a-valid-id")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({name: "updated workspace"});

            // Assert
            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body.message).toBe("Invalid ID");
        });

        it("rejects update with invalid slug format", async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const existingWorkspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            // Act
            const response = await request(app)
                .put(`/workspaces/update/${existingWorkspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({slug: "Invalid Slug!"});

            // Assert
            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body.errors).toHaveProperty("slug");
        });
    });

    describe("DELETE: /workspaces/deleted/:id", () => {
        it('owner can delete the workspaces', async () => {
            // Arrange
            const {authCookies, userInfo} = await getAuth();

            const existingWorkspace = await createNewWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });


            // Act
            const response = await request(app)
                .delete(`/workspaces/delete/${existingWorkspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")

            // Assert
            expectResponse(response, ResponseStatus.NO_CONTENT);

            const workspace = await findWorkspaceById(
                existingWorkspace._id.toString(),
                userInfo.tenantId as string
            );

            expect(workspace).toBe(null);
        });

        it("cannot delete a workspace from another tenant", async () => {
            // Arrange
            const {authCookies} = await getAuth();
            const foreignWorkspace = await createNewWorkspace(); // belongs to another tenant

            // Act
            const response = await request(app)
                .delete(`/workspaces/delete/${foreignWorkspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.NOT_FOUND);

            const stillExists = await findWorkspaceById(
                foreignWorkspace._id.toString(),
                foreignWorkspace.tenant.toString(),
            );
            expect(stillExists).not.toBeNull();
        });

        it("returns 404 when deleting a non-existing workspace", async () => {
            // Arrange
            const {authCookies} = await getAuth();
            const nonExistingId = new mongoose.Types.ObjectId().toString();

            // Act
            const response = await request(app)
                .delete(`/workspaces/delete/${nonExistingId}`)
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.NOT_FOUND);
        });

        it("returns 400 when workspace id is invalid", async () => {
            // Arrange
            const {authCookies} = await getAuth();

            // Act
            const response = await request(app)
                .delete("/workspaces/delete/not-a-valid-id")
                .set("Cookie", [authCookies])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body.message).toBe("Invalid ID");
        });
    })

    describe("Authentication", () => {
        const protectedRoutes: {method: "get" | "post" | "put" | "delete", url: string}[] = [
            {method: "get", url: "/workspaces"},
            {method: "post", url: "/workspaces/create"},
            {
                method: "put",
                url: `/workspaces/update/${new mongoose.Types.ObjectId().toString()}`,
            },
            {
                method: "delete",
                url: `/workspaces/delete/${new mongoose.Types.ObjectId().toString()}`,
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
                .get("/workspaces")
                .set("Cookie", ["authToken=invalid.token.value"])
                .send();

            // Assert
            expectResponse(response, ResponseStatus.UNAUTHORIZED);
            expect(response.body.message).toBe("Unauthorized");
        });
    })
})