import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import mongoose from "mongoose";
import ResponseStatus from "@/config/status.js";
import {createNewWorkspace, findWorkspaceById} from "@/tests/factory/workspace.factory.js";

describe("Workspace update features testing", () => {
        it("Admin can update a existing workspace", async () => {
            const {authCookies, userInfo} = await getAuth();
            const existingWorkspace = await createNewWorkspace({owner: userInfo._id.toString(), tenant: userInfo.tenantId as string});
            const payload = {name: "updated workspace"};
            const response = await request(app)
                .put(`/workspaces/update/${existingWorkspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            expectResponse(response, ResponseStatus.ACCEPTED);
            expect(response.body).toHaveProperty("message", "Workspace updated successfully");
            const workspace = await findWorkspaceById(response.body.data._id, userInfo.tenantId as string);
            expect(workspace?.name).toBe(payload.name);
        });

        it("cannot update a workspace from another tenant", async () => {
            const {authCookies} = await getAuth();
            const foreignWorkspace = await createNewWorkspace();
            const response = await request(app)
                .put(`/workspaces/update/${foreignWorkspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({name: "hijacked workspace"});

            expectResponse(response, ResponseStatus.NOT_FOUND);
            const untouched = await findWorkspaceById(foreignWorkspace._id.toString(), foreignWorkspace.tenant.toString());
            expect(untouched?.name).toBe(foreignWorkspace.name);
        });

        it("returns 404 when updating a non-existing workspace", async () => {
            const {authCookies} = await getAuth();
            const response = await request(app)
                .put(`/workspaces/update/${new mongoose.Types.ObjectId().toString()}`)
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({name: "updated workspace"});

            expectResponse(response, ResponseStatus.NOT_FOUND);
        });

        it("returns 400 when workspace id is invalid", async () => {
            const {authCookies} = await getAuth();
            const response = await request(app)
                .put("/workspaces/update/not-a-valid-id")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({name: "updated workspace"});

            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body.message).toBe("Invalid ID");
        });

        it("rejects update with invalid slug format", async () => {
            const {authCookies, userInfo} = await getAuth();
            const existingWorkspace = await createNewWorkspace({owner: userInfo._id.toString(), tenant: userInfo.tenantId as string});
            const response = await request(app)
                .put(`/workspaces/update/${existingWorkspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({slug: "Invalid Slug!"});

            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body.errors).toHaveProperty("slug");
        });
});