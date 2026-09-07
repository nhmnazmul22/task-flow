import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import ResponseStatus from "@/config/status.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {createNewWorkspaceMember} from "@/tests/factory/workspaceMember.factory.js";
import {createUser} from "@/tests/factory/auth.factory.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";

describe("Workspace member get features testing", () => {
        it("admin can get a single workspace member", async () => {
            const {authCookies, userInfo} = await getAuth();
            const workspace = await createNewWorkspace({owner: userInfo._id.toString(), tenant: userInfo.tenantId as string});
            const memberUser = await createUser();
            const member = await createNewWorkspaceMember({tenantId: userInfo.tenantId as string, workspaceId: workspace._id.toString(), userId: memberUser._id.toString(), role: WorkspaceMemberRoleEnum.DEVELOPER});
            const response = await request(app)
                .get(`/workspaces/member/${workspace._id.toString()}/${member._id.toString()}`)
                .set("Cookie", [authCookies])
                .send();

            expectResponse(response, ResponseStatus.SUCCESS);
            expect(response.body).toHaveProperty("message", "Workspace member retrieved successfully");
            expect(response.body.data).toEqual(expect.objectContaining({_id: member._id.toString(), userId: memberUser._id.toString(), role: WorkspaceMemberRoleEnum.DEVELOPER}));
        });

        it("returns 404 when the member does not exist in the workspace", async () => {
            const {authCookies, userInfo} = await getAuth();
            const workspace = await createNewWorkspace({owner: userInfo._id.toString(), tenant: userInfo.tenantId as string});
            const foreignMember = await createNewWorkspaceMember();
            const response = await request(app)
                .get(`/workspaces/member/${workspace._id.toString()}/${foreignMember._id.toString()}`)
                .set("Cookie", [authCookies])
                .send();

            expectResponse(response, ResponseStatus.NOT_FOUND);
        });
});