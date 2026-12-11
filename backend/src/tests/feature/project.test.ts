import {getAuth} from "@/tests/helpers/auth.js";
import {tenantContext} from "@/lib/asyncStore.js";
import request from "supertest";
import app from "@/app.js";
import ResponseStatus from "@/config/status.js";
import {createUser} from "@/tests/factory/auth.factory.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";

let authCookies: string;
let userInfo: any;

beforeAll(async () => {
    const authResult = await getAuth();
    authCookies = authResult.authCookies;
    userInfo = authResult.userInfo;
});

describe("Project create features testing", () => {
    it("owner can create a project against a workspace", async () => {
        const workspace = await createNewWorkspace({
            owner: userInfo._id.toString(),
            tenant: userInfo.tenantId as string,
            slug: "wkspace-" + Date.now(),
        });

        const response = await request(app)
            .post(`/workspaces/${workspace._id}/projects/create`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({name: "Testing Project", slug: "project-" + Date.now()});

        expectResponse(response, ResponseStatus.CREATED);
        expect(response.body).toHaveProperty("message", "Project created successfully");
    });

    it("admin can create a project against a workspace", async () => {
        const workspace = await createNewWorkspace({
            owner: userInfo._id.toString(),
            tenant: userInfo.tenantId as string,
            slug: "wkspace2-" + Date.now(),
        });

        const response = await request(app)
            .post(`/workspaces/${workspace._id}/projects/create`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({name: "Testing Project", slug: "project-admin-" + Date.now()});

        expectResponse(response, ResponseStatus.CREATED);
        expect(response.body).toHaveProperty("message", "Project created successfully");
    });

    it("rejects creation when name is missing", async () => {
        const workspace = await createNewWorkspace({
            owner: userInfo._id.toString(),
            tenant: userInfo.tenantId as string,
            slug: "wkspace3-" + Date.now(),
        });

        const response = await request(app)
            .post(`/workspaces/${workspace._id}/projects/create`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({});

        expectResponse(response, ResponseStatus.BAD_REQUEST);
        expect(response.body).toEqual(expect.objectContaining({
            success: false,
            message: "Validation error",
        }));
    });

    it("rejects creation with invalid slug format", async () => {
        const workspace = await createNewWorkspace({
            owner: userInfo._id.toString(),
            tenant: userInfo.tenantId as string,
            slug: "wkspace4-" + Date.now(),
        });

        const response = await request(app)
            .post(`/workspaces/${workspace._id}/projects/create`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({name: "Testing Project", slug: "Invalid Slug!"});

        expectResponse(response, ResponseStatus.BAD_REQUEST);
        expect(response.body).toEqual(expect.objectContaining({
            success: false,
            message: "Validation error",
            errors: expect.objectContaining({slug: expect.any(Array)}),
        }));
    });
});

describe("Project member management testing", () => {
    let workspace: any;
    let projectId: string;

    beforeAll(async () => {
        workspace = await createNewWorkspace({
            owner: userInfo._id.toString(),
            tenant: userInfo.tenantId as string,
            slug: "wkspace5-" + Date.now(),
        });

        const projectResponse = await request(app)
            .post(`/workspaces/${workspace._id}/projects/create`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({name: "Testing Project", slug: "project-" + Date.now()});

        projectId = projectResponse.body.data._id;
    });

    it("owner can add a project member", async () => {
        const newUser = await createUser();

        const response = await request(app)
            .post(`/workspaces/${workspace._id}/projects/${projectId}/members`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({userId: newUser._id, role: "member"});

        expectResponse(response, ResponseStatus.CREATED);
        expect(response.body).toHaveProperty("message", "Project member added successfully");
    });

    it("project manager can add a project member", async () => {
        await tenantContext.run(
            {tenantId: userInfo.tenantId as string, userId: userInfo._id.toString()},
            async () => {
                await (await import("@/repositories/workspace-member.repo.js")).createWorkspaceMember({
                    tenant: userInfo.tenantId as string,
                    workspaceId: workspace._id.toString(),
                    userId: userInfo._id.toString(),
                    role: "project_manager",
                });
            }
        );

        const projectManager = await createUser();

        const response = await request(app)
            .post(`/workspaces/${workspace._id}/projects/${projectId}/members`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({userId: projectManager._id, role: "member"});

        expectResponse(response, ResponseStatus.CREATED);
        expect(response.body).toHaveProperty("message", "Project member added successfully");
    });

    it("rejects adding member when user is already a member", async () => {
        const newUser = await createUser();

        // Add user as project member first
        await request(app)
            .post(`/workspaces/${workspace._id}/projects/${projectId}/members`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({userId: newUser._id, role: "member"});

        // Try to add the same user again
        const response = await request(app)
            .post(`/workspaces/${workspace._id}/projects/${projectId}/members`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({userId: newUser._id, role: "member"});

        expectResponse(response, ResponseStatus.CONFLICT);
    });

    it("owner can remove a project member", async () => {
        const newUser = await createUser();

        // Add user as project member first
        await request(app)
            .post(`/workspaces/${workspace._id}/projects/${projectId}/members`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({userId: newUser._id, role: "member"});

        // Owner removes the member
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
        expect(response.body).toHaveProperty("message", "Owner cannot remove themselves");
    });
});