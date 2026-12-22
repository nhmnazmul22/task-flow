import request from "supertest";
import app from "@/app.js";
import ResponseStatus from "@/config/status.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {createNewWorkspaceMember} from "@/tests/factory/workspaceMember.factory.js";
import {getAuth} from "@/tests/helpers/auth.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";

const createWorkspaceWithRole = async (role: WorkspaceMemberRoleEnum) => {
    const requester = await getAuth();
    const owner = await getAuth();
    const workspace = await createNewWorkspace({
        owner: owner.userInfo._id.toString(),
        tenant: String(requester.userInfo.tenantId),
        slug: `workspace-${role}-${Date.now()}-${Math.random()}`,
    });

    await createNewWorkspaceMember({
        tenantId: String(requester.userInfo.tenantId),
        workspaceId: workspace._id.toString(),
        userId: requester.userInfo._id.toString(),
        role,
    });

    return {requester, workspace};
};

describe("Workspace update/delete role permissions", () => {
    it("allows a workspace admin to update and delete the workspace", async () => {
        const {requester, workspace} = await createWorkspaceWithRole(
            WorkspaceMemberRoleEnum.ADMIN,
        );

        const updateResponse = await request(app)
            .put(`/workspaces/update/${workspace._id}`)
            .set("Cookie", [requester.authCookies])
            .set("content-type", "application/json")
            .send({name: "Renamed by admin"});

        expectResponse(updateResponse, ResponseStatus.ACCEPTED);
        expect(updateResponse.body.data.name).toBe("Renamed by admin");

        const deleteResponse = await request(app)
            .delete(`/workspaces/delete/${workspace._id}`)
            .set("Cookie", [requester.authCookies]);

        expectResponse(deleteResponse, ResponseStatus.NO_CONTENT);
    });

    it.each([
        WorkspaceMemberRoleEnum.MEMBER,
        WorkspaceMemberRoleEnum.PROJECT_MANAGER,
    ])("forbids a %s from updating or deleting the workspace", async (role) => {
        const {requester, workspace} = await createWorkspaceWithRole(role);

        const updateResponse = await request(app)
            .put(`/workspaces/update/${workspace._id}`)
            .set("Cookie", [requester.authCookies])
            .set("content-type", "application/json")
            .send({name: "Unauthorized rename"});

        expectResponse(updateResponse, ResponseStatus.FORBIDDEN);

        const deleteResponse = await request(app)
            .delete(`/workspaces/delete/${workspace._id}`)
            .set("Cookie", [requester.authCookies]);

        expectResponse(deleteResponse, ResponseStatus.FORBIDDEN);
    });
});
