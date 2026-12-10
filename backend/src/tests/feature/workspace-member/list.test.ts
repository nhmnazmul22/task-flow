import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import mongoose from "mongoose";
import ResponseStatus from "@/config/status.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {createManyWorkspaceMembers} from "@/tests/factory/workspaceMember.factory.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";

describe("Workspace member list features testing", () => {
        it("admin can get all members of his workspace with proper populate", async () => {
            const {authCookies, userInfo} = await getAuth();
            const workspace = await createNewWorkspace({owner: userInfo._id.toString(), tenant: userInfo.tenantId as string});
            await createManyWorkspaceMembers({tenant: userInfo.tenantId as string, workspaceId: workspace._id.toString()}, 3);

            const response = await request(app)
                .get(`/workspaces/members/${workspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .send();

            expectResponse(response, ResponseStatus.SUCCESS);
            expect(response.body).toEqual(expect.objectContaining({success: true, message: "Workspace members retrieved successfully", data: expect.any(Array)}));
            // 3 created members + 1 owner = 4 total
            expect(response.body.data).toHaveLength(4);
            expect(response.body.data[0]).toEqual(expect.objectContaining({
                _id: expect.any(String),
                tenant: userInfo.tenantId?.toString(),
                workspaceId: workspace._id.toString(),
                userId: expect.objectContaining({_id: expect.any(String), fullName: expect.any(String), email: expect.any(String)}),
                role: expect.any(String),
                createdAt: expect.any(String),
                updatedAt: expect.any(String),
            }));
        });

        it("returns owner member when the workspace has no additional members", async () => {
            const {authCookies, userInfo} = await getAuth();
            const workspace = await createNewWorkspace({owner: userInfo._id.toString(), tenant: userInfo.tenantId as string});
            const response = await request(app)
                .get(`/workspaces/members/${workspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .send();

            expectResponse(response, ResponseStatus.SUCCESS);
            // Should have the owner member
            expect(response.body.data).toHaveLength(1);
            expect(response.body.data[0].role).toBe(WorkspaceMemberRoleEnum.OWNER);
        });

        it("returns 404 when the workspace does not exist", async () => {
            const {authCookies} = await getAuth();
            const response = await request(app)
                .get(`/workspaces/members/${new mongoose.Types.ObjectId().toString()}`)
                .set("Cookie", [authCookies])
                .send();

            expectResponse(response, ResponseStatus.NOT_FOUND);
        });

        it("cannot list members of a workspace from another tenant", async () => {
            const {authCookies} = await getAuth();
            const foreignWorkspace = await createNewWorkspace();
            await createManyWorkspaceMembers({tenantId: foreignWorkspace.tenant.toString(), workspaceId: foreignWorkspace._id.toString()}, 2);
            const response = await request(app)
                .get(`/workspaces/members/${foreignWorkspace._id.toString()}`)
                .set("Cookie", [authCookies])
                .send();

            expectResponse(response, ResponseStatus.NOT_FOUND);
        });
});