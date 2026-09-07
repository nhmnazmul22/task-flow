import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import mongoose from "mongoose";
import ResponseStatus from "@/config/status.js";
import {createNewWorkspace, findWorkspaceById} from "@/tests/factory/workspace.factory.js";

describe("Workspace delete features testing", () => {
        it('owner can delete the workspaces', async () => {
            const {authCookies, userInfo} = await getAuth();
            const existingWorkspace = await createNewWorkspace({owner: userInfo._id.toString(), tenant: userInfo.tenantId as string});
            const response = await request(app)
                .delete(`/workspaces/delete/${existingWorkspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .set("content-type", "application/json");

            expectResponse(response, ResponseStatus.NO_CONTENT);
            const workspace = await findWorkspaceById(existingWorkspace._id.toString(), userInfo.tenantId as string);
            expect(workspace).toBe(null);
        });

        it("cannot delete a workspace from another tenant", async () => {
            const {authCookies} = await getAuth();
            const foreignWorkspace = await createNewWorkspace();
            const response = await request(app)
                .delete(`/workspaces/delete/${foreignWorkspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .send();

            expectResponse(response, ResponseStatus.NOT_FOUND);
            const stillExists = await findWorkspaceById(foreignWorkspace._id.toString(), foreignWorkspace.tenant.toString());
            expect(stillExists).not.toBeNull();
        });

        it("returns 404 when deleting a non-existing workspace", async () => {
            const {authCookies} = await getAuth();
            const response = await request(app)
                .delete(`/workspaces/delete/${new mongoose.Types.ObjectId().toString()}`)
                .set("Cookie", [authCookies])
                .send();

            expectResponse(response, ResponseStatus.NOT_FOUND);
        });

        it("returns 400 when workspace id is invalid", async () => {
            const {authCookies} = await getAuth();
            const response = await request(app)
                .delete("/workspaces/delete/not-a-valid-id")
                .set("Cookie", [authCookies])
                .send();

            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body.message).toBe("Invalid ID");
        });
});