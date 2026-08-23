import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import ResponseStatus from "@/config/status.js";
import {createNewWorkspace, findWorkspaceById} from "@/tests/factory/workspace.factory.js";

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