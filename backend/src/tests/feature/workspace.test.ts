import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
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

        })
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
        })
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

        })
    })
})