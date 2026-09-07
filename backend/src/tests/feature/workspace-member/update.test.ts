import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import mongoose from "mongoose";
import ResponseStatus from "@/config/status.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {createNewWorkspaceMember, findWorkspaceMemberByQuery} from "@/tests/factory/workspaceMember.factory.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";

describe("Workspace member update features testing", () => {
        it("admin can update a workspace member role", async () => {
            const {authCookies, userInfo} = await getAuth();
            const workspace = await createNewWorkspace({owner: userInfo._id.toString(), tenant: userInfo.tenantId as string});
            const member = await createNewWorkspaceMember({tenantId: userInfo.tenantId as string, workspaceId: workspace._id.toString(), role: WorkspaceMemberRoleEnum.DEVELOPER});
            const response = await request(app).put(`/workspaces/update-member/${workspace._id.toString()}/${member._id.toString()}`).set("Cookie", [authCookies]).set("content-type", "application/json").send({role: WorkspaceMemberRoleEnum.PROJECT_MANAGER});

            expectResponse(response, ResponseStatus.ACCEPTED);
            expect(response.body).toHaveProperty("message", "Workspace member updated successfully");
            expect(response.body.data.role).toBe(WorkspaceMemberRoleEnum.PROJECT_MANAGER);
            const updatedMember = await findWorkspaceMemberByQuery({_id: member._id.toString(), workspaceId: workspace._id.toString()});
            expect(updatedMember?.role).toBe(WorkspaceMemberRoleEnum.PROJECT_MANAGER);
        });

        it("rejects an invalid role on update", async () => {
            const {authCookies, userInfo} = await getAuth();
            const workspace = await createNewWorkspace({owner: userInfo._id.toString(), tenant: userInfo.tenantId as string});
            const member = await createNewWorkspaceMember({tenantId: userInfo.tenantId as string, workspaceId: workspace._id.toString()});
            const response = await request(app).put(`/workspaces/update-member/${workspace._id.toString()}/${member._id.toString()}`).set("Cookie", [authCookies]).set("content-type", "application/json").send({role: "super_admin"});

            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body.errors).toHaveProperty("role");
        });

        it("returns 404 when the member does not exist", async () => {
            const {authCookies, userInfo} = await getAuth();
            const workspace = await createNewWorkspace({owner: userInfo._id.toString(), tenant: userInfo.tenantId as string});
            const response = await request(app).put(`/workspaces/update-member/${workspace._id.toString()}/${new mongoose.Types.ObjectId().toString()}`).set("Cookie", [authCookies]).set("content-type", "application/json").send({role: WorkspaceMemberRoleEnum.ADMIN});

            expectResponse(response, ResponseStatus.NOT_FOUND);
        });

        it("returns 404 when the member belongs to another workspace", async () => {
            const {authCookies, userInfo} = await getAuth();
            const workspace = await createNewWorkspace({owner: userInfo._id.toString(), tenant: userInfo.tenantId as string});
            const foreignMember = await createNewWorkspaceMember();
            const response = await request(app).put(`/workspaces/update-member/${workspace._id.toString()}/${foreignMember._id.toString()}`).set("Cookie", [authCookies]).set("content-type", "application/json").send({role: WorkspaceMemberRoleEnum.ADMIN});

            expectResponse(response, ResponseStatus.NOT_FOUND);
        });

        it("returns 400 Invalid ID when the workspace id is malformed", async () => {
            const {authCookies} = await getAuth();
            const response = await request(app).put(`/workspaces/update-member/not-a-valid-id/${new mongoose.Types.ObjectId().toString()}`).set("Cookie", [authCookies]).set("content-type", "application/json").send({role: WorkspaceMemberRoleEnum.ADMIN});

            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body.message).toBe("Invalid ID");
        });
});