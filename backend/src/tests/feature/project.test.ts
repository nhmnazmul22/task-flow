import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import ResponseStatus from "@/config/status.js";
import {createUser} from "@/tests/factory/auth.factory.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {tenantContext} from "@/lib/asyncStore.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";

let authCookies: string;
let userInfo: any;
let workspace: any;
let projectId: string;

const updateRequesterRole = async (role: WorkspaceMemberRoleEnum) => {
    await tenantContext.run(
        {tenantId: userInfo.tenantId as string, userId: userInfo._id.toString()},
        async () => {
            const repo = await import("@/repositories/workspace-member.repo.js");
            const member = await repo.findWorkspaceMemberByQuery({
                workspaceId: workspace._id.toString(),
                userId: userInfo._id.toString(),
            });

            if (!member) {
                throw new Error("Requester membership not found");
            }

            await repo.updateWorkspaceMember(member._id.toString(), {role});
        },
    );
};

beforeAll(async () => {
    const authResult = await getAuth();
    authCookies = authResult.authCookies;
    userInfo = authResult.userInfo;

    workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
        slug: "wkspace-" + Date.now(),
    });

    const projectResponse = await request(app)
        .post(`/workspaces/${workspace._id}/projects/create`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send({name: "Testing Project", slug: "project-" + Date.now()});

    projectId = projectResponse.body.data._id;
});

describe("Project create features testing", () => {
    it("owner can create a project against a workspace", async () => {
        const response = await request(app)
            .post(`/workspaces/${workspace._id}/projects/create`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({name: "Testing Project", slug: "project-" + Date.now()});

        expectResponse(response, ResponseStatus.CREATED);
    });

    it("admin can create a project against a workspace", async () => {
        await updateRequesterRole(WorkspaceMemberRoleEnum.ADMIN);

        const response = await request(app)
            .post(`/workspaces/${workspace._id}/projects/create`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({name: "Testing Project", slug: "project-admin-" + Date.now()});

        expectResponse(response, ResponseStatus.CREATED);
    });

    it("rejects creation when name is missing", async () => {
        const response = await request(app)
            .post(`/workspaces/${workspace._id}/projects/create`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({});

        expectResponse(response, ResponseStatus.BAD_REQUEST);
    });

    it("rejects creation with invalid slug format", async () => {
        const response = await request(app)
            .post(`/workspaces/${workspace._id}/projects/create`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({name: "Testing Project", slug: "Invalid Slug!"});

        expectResponse(response, ResponseStatus.BAD_REQUEST);
    });
});

describe("Project member management testing", () => {
    it("owner can add a project member", async () => {
        const newUser = await createUser();

        const response = await request(app)
            .post(`/workspaces/${workspace._id}/projects/${projectId}/members`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({userId: newUser._id, role: "member"});

        expectResponse(response, ResponseStatus.CREATED);
    });

    it("project manager can add a project member", async () => {
        await updateRequesterRole(WorkspaceMemberRoleEnum.PROJECT_MANAGER);

        const projectManager = await createUser();

        const response = await request(app)
            .post(`/workspaces/${workspace._id}/projects/${projectId}/members`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({userId: projectManager._id, role: "member"});

        expectResponse(response, ResponseStatus.CREATED);
    });

    it("rejects adding member when user is already a member", async () => {
        const newUser = await createUser();

        await request(app)
            .post(`/workspaces/${workspace._id}/projects/${projectId}/members`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({userId: newUser._id, role: "member"});

        const response = await request(app)
            .post(`/workspaces/${workspace._id}/projects/${projectId}/members`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({userId: newUser._id, role: "member"});

        expectResponse(response, ResponseStatus.CONFLICT);
    });

    it("owner can remove a project member", async () => {
        const newUser = await createUser();

        await request(app)
            .post(`/workspaces/${workspace._id}/projects/${projectId}/members`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({userId: newUser._id, role: "member"});

        const response = await request(app)
            .delete(`/workspaces/${workspace._id}/projects/${projectId}/members/${newUser._id}`)
            .set("Cookie", [authCookies])
            .send();

        expectResponse(response, ResponseStatus.NO_CONTENT);
    });

    it("rejects owner from removing themselves", async () => {
        const response = await request(app)
            .delete(`/workspaces/${workspace._id}/projects/${projectId}/members/${userInfo._id}`)
            .set("Cookie", [authCookies])
            .send();

        expectResponse(response, ResponseStatus.FORBIDDEN);
    });
});